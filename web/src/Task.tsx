import { useEffect, useState, type FormEvent } from 'react'
import { ArrowUp, ArrowUpRight, GitBranch, GitPullRequest, LoaderCircle, Trash2 } from 'lucide-react'
import Markdown from 'react-markdown'
import { Link, useNavigate } from 'react-router-dom'
import Activity from './Activity'
import { api, errorText, type Status, type Task } from './api'
import { TaskSkeleton } from './Skeleton'

const badges: Record<Status, [string, string]> = {
    QUEUED: ['Waiting', 'border-primary/30 bg-primary/10 text-primary'],
    RUNNING: ['Working', 'border-primary/30 bg-primary/10 text-primary'],
    NEEDS_INPUT: ['Needs your reply', 'border-primary/30 bg-primary/10 text-primary'],
    COMPLETED: ['Done', 'border-accent/30 bg-accent/10 text-accent'],
    FAILED: ['Stopped', 'border-line bg-card text-muted'],
}

export default function TaskPage({ id, onStatus }: { id: string, onStatus: (status: Status) => void }) {
    const navigate = useNavigate()
    const [task, setTask] = useState<Task>()
    const [reply, setReply] = useState('')
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    const [deleting, setDeleting] = useState(false)

    const working = task?.status === 'QUEUED' || task?.status === 'RUNNING'

    const load = async () => {
        try { setTask((await api.get(`/tasks/${id}`)).data.task); setError('') }
        catch (error) { setError(errorText(error)) }
    }
    useEffect(() => { load() }, [])
    useEffect(() => { if (task) onStatus(task.status) }, [task?.status])
    // Check for news every 2 seconds while Forge is working
    useEffect(() => {
        if (!working) return
        const timer = setInterval(load, 2000)
        return () => clearInterval(timer)
    }, [working])

    const send = async (event: FormEvent) => {
        event.preventDefault()
        setBusy(true); setError('')
        try { await api.post(`/tasks/${id}/messages`, { content: reply }); setReply(''); await load() }
        catch (error) { setError(errorText(error)) }
        setBusy(false)
    }
    const remove = async () => {
        if (!confirm(working ? 'Delete this task? Forge may still finish it and open a pull request.' : 'Delete this task?')) return
        setDeleting(true)
        try { await api.delete(`/tasks/${id}`); navigate('/dashboard') }
        catch (error) { setError(errorText(error)); setDeleting(false) }
    }

    if (!task) return error ? (
        <div className="mx-auto max-w-3xl px-5 py-12 text-muted">
            <p role="alert">{error}</p><Link to="/dashboard" className="button mt-4">New task</Link>
        </div>
    ) : <TaskSkeleton />

    // The first message is saved a moment after the task is created
    const messages = task.messages.length ? task.messages : [{ id: 0, role: 'USER', content: task.prompt }]

    const [badge, badgeColor] = badges[task.status]

    return (
        <div className="mx-auto max-w-3xl px-5 pb-16">
            <header className="sticky top-0 z-10 -mx-5 flex items-center justify-between gap-4 border-b border-line bg-canvas/85 px-5 py-5 backdrop-blur-lg">
                <div className="min-w-0">
                    <h1 className="truncate text-lg font-semibold" title={task.title}>{task.title}</h1>
                    {task.repo && <a href={`https://github.com/${task.repo}`} target="_blank" rel="noreferrer" className="mt-0.5 block truncate font-mono text-xs text-muted hover:text-ink">{task.repo}</a>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeColor}`}>{badge}</span>
                    <button onClick={remove} disabled={deleting} aria-label="Delete task" title="Delete task" className="rounded-lg p-2 text-muted transition-colors hover:bg-card hover:text-danger">{deleting ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}</button>
                </div>
            </header>

            <div className="space-y-6 py-8">
                {messages.map((message) => message.role === 'USER'
                    ? <p key={message.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 whitespace-pre-wrap text-on-primary wrap-anywhere">{message.content}</p>
                    : (
                        <div key={message.id} className="flex max-w-[90%] gap-3.5">
                            <img src="/favicon.svg" alt="Forge" className="size-8 shrink-0" />
                            <div className="prose pt-0.5"><Markdown>{message.content}</Markdown></div>
                        </div>
                    ))}
            </div>

            <div className="space-y-5">
                <Activity calls={task.toolCalls} status={task.status} />

                {task.status === 'COMPLETED' && (
                    <section className="step overflow-hidden rounded-2xl border border-accent/30 bg-panel">
                        <div className="flex flex-wrap items-center justify-between gap-4 bg-accent/8 p-5">
                            <div className="flex min-w-0 items-center gap-4">
                                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent"><GitPullRequest className="size-5" aria-hidden /></span>
                                <div className="min-w-0">
                                    <h2 className="font-semibold">Pull request opened</h2>
                                    <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-muted"><GitBranch className="size-3.5 shrink-0" aria-hidden />{task.branch}</p>
                                </div>
                            </div>
                            {task.prLink && <a href={task.prLink} target="_blank" rel="noreferrer" className="button bg-accent text-[#032117] hover:bg-[#5fe0b0]">View on GitHub <ArrowUpRight className="size-4" aria-hidden /></a>}
                        </div>
                        {task.summary && <div className="prose border-t border-accent/20 p-6"><Markdown>{task.summary}</Markdown></div>}
                    </section>
                )}

                {task.status === 'FAILED' && (
                    <section className="step rounded-2xl border border-line bg-panel p-6">
                        <h2 className="font-semibold">Forge stopped without opening a pull request</h2>
                        {task.summary && <div className="prose mt-3 text-muted"><Markdown>{task.summary}</Markdown></div>}
                        <Link to="/dashboard" className="button-quiet mt-6">Start a new task</Link>
                    </section>
                )}

                {task.status === 'NEEDS_INPUT' && (
                    <form onSubmit={send} className="composer flex items-center gap-2 p-2 pl-5">
                        <input aria-label="Your reply" className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-muted" required autoFocus maxLength={10000} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply to Forge" />
                        <button className="button size-10 p-0" disabled={busy} aria-label="Send">{busy ? <LoaderCircle className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}</button>
                    </form>
                )}
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        </div>
    )
}
