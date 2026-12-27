import type { Request, Response } from 'express'
import { prisma } from '../prisma/db.ts'
import { createTask, taskId } from '../lib/zod.ts'
import { enqueueTask } from '../lib/queue.ts'

const serverError = (res: Response, error: unknown)=>{
    console.error(error)
    res.status(500).json({message : "Something went wrong"})
}


const titleFrom = (prompt: string)=>{
    const line = prompt.split('\n')[0]!.trim()
    return line.length > 60 ? `${line.slice(0, 57).trimEnd()}...` : line
}

export const createTaskController = async (req: Request, res: Response)=>{
    try {
        const input = createTask.safeParse(req.body)
        if (!input.success){ res.status(400).json({message : input.error.issues[0]?.message ?? "Invalid input"}); return }
        const { prompt, repo } = input.data

        const user = await prisma.User.where({ id: req.userId! }).select('id', 'githubToken').first()
        if (!user?.githubToken){ res.status(403).json({code : "GITHUB_NOT_CONNECTED", message : "Connect your GitHub account first"}); return }

        const task = await prisma.Task.create({ title: titleFrom(prompt), prompt, repo, status: "QUEUED", userId: user.id })
        try { await enqueueTask(task.id) }
        catch(error){
            console.error(error)
            await prisma.Task.where({ id: task.id }).updateFirst({ status: "FAILED", summary: "Could not add the task to the queue" })
            res.status(503).json({message : "Could not start the task, please try again"}); return
        }
        res.status(201).json({ task })
    }catch(error){ serverError(res, error) }
}

export const getTasksController = async (req: Request, res: Response)=>{
    try {
        const tasks = await prisma.Task
            .where({ userId: req.userId! })
            .select('id', 'title', 'status')
            .orderBy((task)=> task.id.desc())
            .all()
        res.status(200).json({ tasks })
    }catch(error){ serverError(res, error) }
}

export const getTaskController = async (req: Request, res: Response)=>{
    try {
        const id = taskId.safeParse(req.params.id)
        if (!id.success){ res.status(400).json({message : "Invalid task id"}); return }
        const task = await prisma.Task.where({ id: id.data, userId: req.userId! }).first()
        if (!task){ res.status(404).json({message : "Task not found"}); return }
        const messages = await prisma.Message.where({ taskId: task.id }).select('id', 'role', 'content', 'createdAt').orderBy((message)=> message.id.asc()).all()
        const toolCalls = await prisma.ToolCall.where({ taskId: task.id }).select('id', 'name', 'detail', 'output', 'ok', 'createdAt', 'finishedAt').orderBy((call)=> call.id.asc()).all()
        res.status(200).json({ task: { ...task, messages, toolCalls } })
    }catch(error){ serverError(res, error) }
}

export const deleteTaskController = async (req: Request, res: Response)=>{
    try {
        const id = taskId.safeParse(req.params.id)
        if (!id.success){ res.status(400).json({message : "Invalid task id"}); return }
        const task = await prisma.Task.where({ id: id.data, userId: req.userId! }).deleteFirst()
        if (!task){ res.status(404).json({message : "Task not found"}); return }
        res.status(200).json({message : "Task deleted"})
    }catch(error){ serverError(res, error) }
}

// Only a task that is waiting for the user accepts messages, so nothing can be sent once the agent has started
export const sendMessageController = async (req: Request, res: Response)=>{
    try {
        const id = taskId.safeParse(req.params.id)
        if (!id.success){ res.status(400).json({message : "Invalid task id"}); return }
        const content = createTask.shape.prompt.safeParse(req.body?.content)
        if (!content.success){ res.status(400).json({message : "Message must be 1 to 10000 characters"}); return }

        const task = await prisma.Task.where({ id: id.data, userId: req.userId!, status: "NEEDS_INPUT" }).updateFirst({ status: "QUEUED", summary: null })
        if (!task){ res.status(409).json({message : "This task is not accepting messages"}); return }
        try {
            await prisma.Message.create({ taskId: task.id, role: "USER", content: content.data })
            await enqueueTask(task.id)
        }catch(error){
            console.error(error)
            await prisma.Task.where({ id: task.id }).updateFirst({ status: "NEEDS_INPUT" })
            res.status(503).json({message : "Could not send the message, please try again"}); return
        }
        res.status(201).json({message : "Message sent"})
    }catch(error){ serverError(res, error) }
}
