import axios from 'axios'
import { Worker } from 'bullmq'
import { prisma } from './prisma/db.ts'
import { decrypt } from './lib/crypto.ts'
import { checkTask } from './lib/checkTask.ts'

// Saves the agent's tool calls while it works. A failed save only loses the display, so the task goes on.
const saveToolCalls = (taskId: number)=>{
    let current: number | undefined
    return async (line: string)=>{
        try {
            if (line.startsWith('[TOOL] ')){
                const { name, detail } = JSON.parse(line.slice(7))
                current = undefined
                current = (await prisma.ToolCall.create({ taskId, name, detail: clean(detail) })).id
            }else if (line.startsWith('[RESULT] ') && current){
                const { ok, output } = JSON.parse(line.slice(9))
                await prisma.ToolCall.where({ id: current }).updateFirst({ ok, output: clean(output), finishedAt: new Date() })
            }
        }catch(error){ console.error('Could not save a tool call:', (error as Error).message) }
    }
}
// Postgres can't store null characters, which some commands print
const clean = (text: string)=> text.replaceAll('\0', '')

// Returns the pull request, or throws with the reason the run failed
const runAgent = async (taskId: number, repo: string, prompt: string, githubToken: string)=>{
    const response = await axios.post(`${process.env.AGENT_URL}/run`, { repo, prompt, githubToken }, {
        responseType: 'stream',
        validateStatus: ()=> true,
        signal: AbortSignal.timeout(60 * 60 * 1000),
    })

    const saveLine = saveToolCalls(taskId)
    let data = ''
    let lineStart = 0
    response.data.setEncoding('utf8')
    for await (const chunk of response.data){
        data += chunk
        for (let end; (end = data.indexOf('\n', lineStart)) !== -1; lineStart = end + 1) await saveLine(data.slice(lineStart, end))
    }

    const lastLine = data.slice(data.lastIndexOf('\n') + 1)
    if (lastLine.startsWith('[DONE] ')){
        const pr = JSON.parse(lastLine.slice(7)) as { prLink: string, branch: string, summary: string }
        if (pr.prLink.startsWith('https://github.com/')) return pr
    }
    const error = data.lastIndexOf('\n[ERROR] ')
    if (error !== -1) throw new Error(data.slice(error + 9))
    if (data.startsWith('{"error"')) throw new Error(JSON.parse(data).error)
    throw new Error('The agent stopped before finishing')
}

const runTask = async (taskId: number)=>{
    // Skips tasks that were deleted or already handled
    const task = await prisma.Task.where({ id: taskId, status: 'QUEUED' }).updateFirst({ status: 'RUNNING' })
    if (!task) return
    try {
        const user = await prisma.User.where({ id: task.userId }).select('githubToken').first()
        if (!user?.githubToken) throw new Error('GitHub is not connected')

        // Small talk or a message with something missing gets a reply, not an agent run
        const check = await checkTask(taskId, task.prompt, task.repo)
        if (!check.ready){
            await prisma.Task.where({ id: taskId }).updateFirst({ status: 'NEEDS_INPUT', summary: check.reply })
            console.log(`Task ${taskId} needs input`)
            return
        }
        const repo = task.repo ?? check.repo
        if (!repo) throw new Error('The task has no repo')

        const { prLink, branch, summary } = await runAgent(taskId, repo, check.prompt, decrypt(user.githubToken))
        await prisma.Task.where({ id: taskId }).updateFirst({ status: 'COMPLETED', prLink, branch, summary })
        console.log(`Task ${taskId} completed: ${prLink}`)
    }catch(error){
        // Log only the message: the full axios error contains the GitHub token
        const message = (error as Error).message
        console.error(`Task ${taskId} failed: ${message}`)
        await prisma.Task.where({ id: taskId }).updateFirst({ status: 'FAILED', summary: message })
    }
}

// Tasks still RUNNING at startup were cut off by a crash. Safe only while there is one worker.
await prisma.Task.where({ status: 'RUNNING' }).updateAll({ status: 'FAILED', summary: 'The worker stopped before the task finished' })

const worker = new Worker<{ taskId: number }>('tasks', (job)=> runTask(job.data.taskId), {
    connection: { url: process.env.REDIS_URL!, maxRetriesPerRequest: null },
    concurrency: 2,
    maxStalledCount: 0,
})
worker.on('ready', ()=> console.log('Worker is waiting for tasks'))
worker.on('failed', (job, error)=> console.error(`Job ${job?.id} failed:`, error.message))
worker.on('error', (error)=> console.error('Worker error:', error.message || error))
