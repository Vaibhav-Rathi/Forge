import { useEffect, useRef, useState } from 'react'
import { ChevronDown, CircleDot, FilePen, FileText, Folder, GitPullRequest, Sparkles, Terminal, type LucideIcon } from 'lucide-react'
import type { Status, ToolCall } from './api'

const kinds: Record<string, { icon: LucideIcon, doing: string, done: string }> = {
    fetchIssue: { icon: CircleDot, doing: 'Reading issue', done: 'Read issue' },
    list_files: { icon: Folder, doing: 'Listing files', done: 'Listed files' },
    read_file: { icon: FileText, doing: 'Reading', done: 'Read' },
    write_file: { icon: FilePen, doing: 'Editing', done: 'Edited' },
    run_command: { icon: Terminal, doing: 'Running', done: 'Ran' },
    createPR: { icon: GitPullRequest, doing: 'Opening pull request', done: 'Opened pull request' },
}

const seconds = (from: string, to: string) => {
    const time = Math.max(0, (Date.parse(to) - Date.parse(from)) / 1000)
    if (time < 1) return '<1s'
    return time < 60 ? `${Math.round(time)}s` : `${Math.floor(time / 60)}m ${Math.round(time % 60)}s`
}

function Step({ call, working }: { call: ToolCall, working: boolean }) {
    const kind = kinds[call.name] ?? { icon: Terminal, doing: call.name, done: call.name }
    const running = call.ok === null && working
    const failed = call.ok === false
    // Every command starts with "cd app &&", which says nothing to the reader
    const detail = call.name === 'run_command' ? call.detail.replace(/^cd (\/home\/user\/)?app\s*&&\s*/, '') : call.detail || (call.name === 'list_files' ? 'project folder' : '')
    const Icon = kind.icon

    const row = (
        <div className="flex min-w-0 flex-1 items-baseline gap-2.5 py-1.5">
            <span className={`shrink-0 text-sm font-medium ${running ? 'shimmer' : ''}`}>{running ? kind.doing : failed && call.name === 'createPR' ? 'Couldn’t open pull request' : kind.done}</span>
            <code className="min-w-0 flex-1 truncate font-mono text-[0.8rem] text-muted" title={detail}>{detail}</code>
            {failed && <span className="shrink-0 text-xs font-medium text-danger">Failed</span>}
            {call.finishedAt && <span className="shrink-0 text-xs text-muted tabular-nums">{seconds(call.createdAt, call.finishedAt)}</span>}
        </div>
    )

    return (
        <li className="step relative flex gap-3.5 pb-1.5 before:absolute before:top-9 before:-bottom-0.5 before:left-[0.95rem] before:w-px before:bg-line last:before:hidden">
            <span className={`relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border ${running ? 'live border-primary bg-primary/15 text-primary' : failed ? 'border-danger/40 bg-danger/10 text-danger' : call.name === 'createPR' && call.ok ? 'border-accent/40 bg-accent/15 text-accent' : 'border-line bg-card text-muted'}`}>
                <Icon className="size-4" aria-hidden />
            </span>
            {call.output || detail.length > 60 ? (
                <details className="group min-w-0 flex-1">
                    <summary className="flex list-none items-center gap-2 rounded-lg pr-1 transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                        {row}
                        <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <div className="mt-1 mb-3 max-h-72 overflow-auto rounded-xl border border-line bg-canvas p-4 font-mono text-xs leading-relaxed">
                        <p className="whitespace-pre-wrap wrap-anywhere">{call.name === 'run_command' && <span className="mr-2 text-accent select-none">$</span>}{detail}</p>
                        {call.output && <p className={`mt-3 whitespace-pre-wrap wrap-anywhere ${failed ? 'text-danger' : 'text-muted'}`}>{call.output}</p>}
                    </div>
                </details>
            ) : <div className="flex min-w-0 flex-1 pr-7">{row}</div>}
        </li>
    )
}

// The agent's tool calls: open while it works, folded away once there is a result
export default function Activity({ calls, status }: { calls: ToolCall[], status: Status }) {
    const working = status === 'QUEUED' || status === 'RUNNING'
    const [open, setOpen] = useState(working)
    const list = useRef<HTMLDivElement>(null)

    useEffect(() => { setOpen(working) }, [working])
    // Keep the newest step in view
    useEffect(() => { if (working) list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }) }, [calls.length, working])

    if (!working && calls.length === 0) return null

    const last = calls[calls.length - 1]
    const thinking = working && (!last || last.ok !== null)
    const count = `${calls.length} ${calls.length === 1 ? 'step' : 'steps'}`

    return (
        <section className="overflow-hidden rounded-2xl border border-line bg-panel">
            <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-left -outline-offset-2!">
                <span className={`size-2 shrink-0 rounded-full ${working ? 'live bg-primary' : 'bg-line'}`} />
                <span className="flex-1 font-semibold">{status === 'QUEUED' ? 'Waiting to start' : working ? 'Forge is working on it' : 'How Forge did it'}</span>
                {calls.length > 0 && <span className="text-sm text-muted tabular-nums">{count}{!working && last.finishedAt ? ` in ${seconds(calls[0].createdAt, last.finishedAt)}` : ''}</span>}
                <ChevronDown className={`size-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {open && (
                <div ref={list} className="max-h-[28rem] overflow-y-auto border-t border-line px-5 py-5">
                    <ol>
                        {calls.map((call) => <Step key={call.id} call={call} working={working} />)}
                        {thinking && (
                            <li key="thinking" className="flex items-center gap-3.5">
                                <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary/40 bg-primary/10 text-primary"><Sparkles className="size-4" aria-hidden /></span>
                                <span className="shimmer text-sm font-medium">{status === 'QUEUED' ? 'Your task is next in line' : last ? 'Thinking' : 'Reading your request'}</span>
                            </li>
                        )}
                    </ol>
                </div>
            )}
            {working && <p className="border-t border-line px-5 py-3 text-sm text-muted">This can take a few minutes. You can leave this page and come back.</p>}
        </section>
    )
}
