import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { tools } from './lib/tool_def'
import { SYSTEM } from './lib/systemPrompt'
import { OpenRouter } from '@openrouter/sdk';
import { createPR, createSandbox, deleteSandbox, fetchIssue, list, read, run, write } from './lib/tool'


const app = express()
app.use(express.json())
app.use(cors())
dotenv.config()

const client = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

app.get('/', (_req, res)=>{
    res.status(200).json('Health OK')
})

const errorMessage = (error: any): string => {
    if (!error?.statusCode) return error?.message ?? String(error)
    try {
        const { message, metadata } = JSON.parse(error.body).error
        const detail = metadata?.raw && (typeof metadata.raw === 'string' ? metadata.raw : JSON.stringify(metadata.raw))
        return `OpenRouter ${error.statusCode}: ${message}${detail ? ` - ${detail}` : ''}`
    } catch { return `OpenRouter ${error.statusCode}: ${error.body || error.message}` }
}

app.post('/run', async(req, res)=>{
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const { repo, prompt, githubToken } : any = req.body ?? {}
    if (!repo || !prompt || !githubToken) return res.status(400).json({ error: 'repo, prompt and githubToken required' })
    const input: any[] = [{ role: 'system', content: SYSTEM }, { role: 'user', content: `Repo: ${repo}\n\n${prompt}` }]
    let sandboxId = ''
    try {
        const sandbox = await createSandbox()
        if (sandbox.error) throw new Error(`Could not create the sandbox: ${sandbox.error}`)
        sandboxId = sandbox.sandboxId

        let pr: any
        for (let step = 0; step < 60; step++) {
            const stream = await client.responses.send({
                responsesRequest: { model: 'deepseek/deepseek-v4.1-flash', input, tools, stream: true },
            })

            let response: any
            let text = ''
            for await (const event of stream) {
                if (event.type === 'response.output_text.delta') { text += event.delta; res.write(event.delta) }
                if (event.type === 'response.completed') response = event.response
                if (event.type === 'response.failed') throw new Error(`Model failed: ${event.response.error?.message ?? 'no reason given'}`)
                if (event.type === 'response.incomplete') throw new Error(`Model stopped early: ${event.response.incompleteDetails?.reason ?? 'no reason given'}`)
                if (event.type === 'error') throw new Error(`Model error: ${event.message}`)
            }

            if (!response) throw new Error('The model connection ended before the response was complete')

            input.push(...response.output)
            const calls = response.output.filter((item: any) => item.type === 'function_call') as any[]
            if (calls.length === 0) throw new Error(text || 'The agent finished without opening a pull request')

            res.write('\n')
            for (const fc of calls) {
                let args: any
                try { args = JSON.parse(fc.arguments) }
                catch (error) {
                    res.write(`${fc.name} (invalid arguments, retrying)\n`)
                    fc.arguments = '{}'
                    input.push({ type: 'function_call_output', callId: fc.callId, output: JSON.stringify({ error: `Arguments were not valid JSON: ${(error as Error).message}. Call the tool again with valid JSON.` }) })
                    continue
                }
                const detail = args.command ?? (args.repo ? `${args.repo}#${args.issue_number}` : args.path ?? args.title)
                // One JSON line before and after each call, so the worker can show them live
                res.write(`\n[TOOL] ${JSON.stringify({ name: fc.name, detail: detail ?? '' })}\n`)
                const result =
                    fc.name === 'list_files' ? await list(sandboxId, args.path) :
                    fc.name === 'read_file'  ? await read(sandboxId, args.path) :
                    fc.name === 'write_file' ? await write(sandboxId, args.path, args.content) :
                    fc.name === 'run_command' ? await run(sandboxId, args.command) :
                    fc.name === 'fetchIssue'  ? await fetchIssue(args.repo, args.issue_number) :
                    fc.name === 'createPR' ? await createPR(sandboxId, repo, githubToken, `Forge-${Date.now()}`, args.title, args.body) :
                    { error: 'Unknown tool' }
                const ok = !result.error && !result.exitCode
                const output = result.error ?? (fc.name === 'run_command' ? `${result.stdout}${result.stderr}`.trim().slice(-2000) : fc.name === 'fetchIssue' ? result.title : result.prLink ?? '')
                res.write(`[RESULT] ${JSON.stringify({ ok, output })}\n`)
                input.push({ type: 'function_call_output', callId: fc.callId, output: JSON.stringify(result) })
                if (fc.name === 'createPR' && result.prLink) { pr = { ...result, summary: args.body }; break }
            }
            if (pr) break
        }
        if (!pr) throw new Error('Step limit reached before the task was finished')
        res.write(`\n[DONE] ${JSON.stringify(pr)}`)
    } catch (error) {
        console.error(error)
        const message = errorMessage(error)
        if (!res.headersSent) return res.status(500).json({ error: message })
        res.write(`\n[ERROR] ${message}`)
    } finally {
        if (sandboxId) await deleteSandbox(sandboxId)
    }
    res.end()
})

app.listen(process.env.AGENT_PORT, ()=>{
    console.log(`Agent is running at ${process.env.AGENT_PORT}`);
})