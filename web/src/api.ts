import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL as string

// withCredentials sends the login cookie
export const api = axios.create({ baseURL: API_URL, withCredentials: true })

export const errorText = (error: any): string =>
    error.response?.data?.message ?? 'Can’t reach Forge. Check your connection and try again.'

export type User = { id: number, name: string | null, email: string, githubConnected: boolean }

export type Status = 'QUEUED' | 'RUNNING' | 'NEEDS_INPUT' | 'COMPLETED' | 'FAILED'

export type ToolCall = { id: number, name: string, detail: string, output: string | null, ok: boolean | null, createdAt: string, finishedAt: string | null }

export type Task = {
    id: number
    title: string
    prompt: string
    repo: string | null
    summary: string | null
    branch: string | null
    prLink: string | null
    status: Status
    messages: { id: number, role: 'USER' | 'ASSISTANT', content: string }[]
    toolCalls: ToolCall[]
}
