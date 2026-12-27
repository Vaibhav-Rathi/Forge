import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, CircleDot, FileText, LoaderCircle, LogOut, Menu, Palette, Plus, Unplug, X } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { API_URL, api, errorText, type Status, type User } from './api'
import { Logo } from './Auth'
import { TaskListSkeleton } from './Skeleton'
import TaskPage from './Task'

const dots: Record<Status, string> = { QUEUED: 'live bg-primary', RUNNING: 'live bg-primary', NEEDS_INPUT: 'bg-primary', COMPLETED: 'bg-accent', FAILED: 'bg-line' }
const dotNames: Record<Status, string> = { QUEUED: 'Waiting', RUNNING: 'Working', NEEDS_INPUT: 'Needs your reply', COMPLETED: 'Done', FAILED: 'Stopped' }

type Props = { user: User, setUser: (user: User | null) => void }

export default function Dashboard({ user, setUser }: Props) {
    const { id } = useParams()
    const navigate = useNavigate()
    // undefined: still loading
    const [tasks, setTasks] = useState<{ id: number, title: string, status: Status }[]>()
    const [busy, setBusy] = useState<'signout' | 'github'>()
    const [menuOpen, setMenuOpen] = useState(false)
    const [error, setError] = useState('')

    // Reloading on every page change also picks up a task that was just created
    useEffect(() => {
        setMenuOpen(false); setError('')
        api.get('/tasks').then(({ data }) => setTasks(data.tasks)).catch((error) => {
            if (error.response?.status === 401) setUser(null)
            else setError(errorText(error))
        })
    }, [id])

    const signOut = async () => {
        setBusy('signout')
        try { await api.post('/auth/logout'); setUser(null) }
        catch (error) { setError(errorText(error)); setBusy(undefined) }
    }
    const disconnect = async () => {
        if (!confirm('Disconnect GitHub? Forge can’t open pull requests until you connect it again.')) return
        setBusy('github')
        try { await api.post('/auth/github/disconnect'); setUser({ ...user, githubConnected: false }) }
        catch (error) { setError(errorText(error)) }
        setBusy(undefined)
    }

    return (
        <div className="min-h-dvh md:grid md:grid-cols-[18rem_1fr]">
            <header className="flex items-center justify-between border-b border-line bg-panel px-4 py-3 md:hidden">
                <Logo />
                <button className="rounded-lg p-2 hover:bg-card" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
            </header>

            <aside className={`${menuOpen ? 'flex' : 'hidden'} h-[calc(100dvh-3.8rem)] flex-col border-r border-line bg-panel p-4 md:sticky md:top-0 md:flex md:h-dvh`}>
                <Link to="/" className="mb-6 hidden w-fit px-2 pt-1 md:block"><Logo /></Link>
                <Link to="/dashboard" className="button"><Plus className="size-4" aria-hidden /> New task</Link>

                <nav aria-label="Tasks" className="mt-6 flex-1 space-y-1 overflow-y-auto p-1">
                    {!tasks && !error && <TaskListSkeleton />}
                    {tasks?.map((task) => (
                        <Link key={task.id} to={`/tasks/${task.id}`} aria-current={String(task.id) === id ? 'page' : undefined}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted transition-colors hover:bg-card/60 hover:text-ink aria-[current=page]:bg-card aria-[current=page]:font-medium aria-[current=page]:text-ink">
                            <span role="img" aria-label={dotNames[task.status]} title={dotNames[task.status]} className={`size-2 shrink-0 rounded-full ${dots[task.status]}`} />
                            <span className="truncate">{task.title}</span>
                        </Link>
                    ))}
                    {tasks?.length === 0 && !error && <p className="px-3 text-sm text-muted">Your tasks will show up here.</p>}
                    {error && <p role="alert" className="px-3 text-sm text-danger">{error}</p>}
                </nav>

                <div className="mt-4 rounded-2xl border border-line bg-canvas/50 p-3">
                    <div className="flex items-center gap-2">
                        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/20 font-semibold text-primary uppercase">{(user.name || user.email)[0]}</span>
                        <div className="min-w-0 flex-1 text-sm">
                            <p className="truncate font-medium">{user.name || user.email}</p>
                            <p className={`text-xs whitespace-nowrap ${user.githubConnected ? 'text-accent' : 'text-muted'}`}>{user.githubConnected ? 'GitHub connected' : 'GitHub not connected'}</p>
                        </div>
                        {user.githubConnected && <button onClick={disconnect} disabled={!!busy} aria-label="Disconnect GitHub" title="Disconnect GitHub" className="rounded-lg p-2 text-muted hover:bg-card hover:text-ink">{busy === 'github' ? <LoaderCircle className="size-4 animate-spin" /> : <Unplug className="size-4" />}</button>}
                        <button onClick={signOut} disabled={!!busy} aria-label="Sign out" title="Sign out" className="-ml-2 rounded-lg p-2 text-muted hover:bg-card hover:text-ink">{busy === 'signout' ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}</button>
                    </div>
                </div>
            </aside>

            <main className={`min-w-0 ${menuOpen ? 'hidden md:block' : ''}`}>
                {id ? <TaskPage key={id} id={id} onStatus={(status) => setTasks((tasks) => tasks?.map((task) => String(task.id) === id ? { ...task, status } : task))} /> : <NewTask user={user} onCreated={(id) => navigate(`/tasks/${id}`)} />}
            </main>
        </div>
    )
}

// What the API puts in /dashboard?github=... after GitHub sends the user back
const githubMessages: Record<string, string> = {
    connected: 'GitHub is connected. You’re ready to start a task.',
    cancelled: 'You cancelled on GitHub, so it isn’t connected yet.',
    missing_scope: 'Forge needs access to your public repos to open pull requests. Connect again and approve it.',
    already_linked: 'That GitHub account is already used by another Forge account.',
    invalid_state: 'That GitHub link expired. Connect again.',
    failed: 'GitHub didn’t connect. Try again.',
}

const examples = [
    { icon: CircleDot, title: 'Fix an issue', prompt: 'Fix issue #12' },
    { icon: FileText, title: 'Write docs', prompt: 'Add a README with setup steps' },
    { icon: Palette, title: 'Change the design', prompt: 'Change the main button color to blue' },
]

function NewTask({ user, onCreated }: { user: User, onCreated: (id: number) => void }) {
    const [params] = useSearchParams()
    const github = githubMessages[params.get('github') ?? '']
    const [prompt, setPrompt] = useState('')
    const [repo, setRepo] = useState('')
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)

    const submit = async (event: FormEvent) => {
        event.preventDefault()
        setBusy(true); setError('')
        try { onCreated((await api.post('/tasks', { prompt, repo })).data.task.id) }
        catch (error) { setError(errorText(error)); setBusy(false) }
    }

    return (
        <div className="aurora min-h-full px-5 py-14 md:pt-[17dvh]"><div className="mx-auto max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-[-0.02em] sm:text-5xl">What should change?</h1>
            <p className="mt-4 max-w-xl text-lg text-muted">Forge makes the change in any public repo and opens a pull request from your GitHub account.</p>
            {github && <p role="status" className={`mt-5 text-sm ${params.get('github') === 'connected' ? 'text-accent' : 'text-primary'}`}>{github}</p>}

            {!user.githubConnected ? (
                <div className="mt-10 rounded-2xl border border-line bg-panel p-7">
                    <h2 className="text-lg font-semibold">Connect GitHub to start</h2>
                    <p className="mt-1 text-muted">Forge needs it to open pull requests as you. It can’t see your private repos.</p>
                    {/* A normal link: the browser has to go to GitHub's own page */}
                    <a href={`${API_URL}/auth/github`} className="button mt-6">Connect GitHub <ArrowRight className="size-4" aria-hidden /></a>
                </div>
            ) : (
                <form onSubmit={submit} className="mt-10">
                    <div className="composer">
                        <textarea aria-label="What should change" required autoFocus rows={4} maxLength={10000} value={prompt} onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Describe the change, or name an issue" className="block w-full resize-none rounded-t-2xl bg-transparent p-5 text-lg outline-none placeholder:text-muted" />
                        <div className="flex flex-col gap-3 border-t border-line p-3 sm:flex-row">
                            <input aria-label="GitHub repo" required value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="owner/repo or GitHub link" className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-2 outline-none placeholder:text-muted" />
                            <button className="button" disabled={busy}>{busy ? <><LoaderCircle className="size-4 animate-spin" aria-hidden /> Starting…</> : <>Start task <ArrowRight className="size-4" aria-hidden /></>}</button>
                        </div>
                    </div>
                    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        {examples.map(({ icon: Icon, title, prompt }) => (
                            <button key={title} type="button" onClick={() => setPrompt(prompt)} className="flex flex-col items-start rounded-2xl border border-line bg-panel/60 p-4 text-left transition-colors hover:border-primary/60 hover:bg-card/60">
                                <Icon className="size-5 text-primary" aria-hidden />
                                <span className="mt-3 block text-sm font-semibold">{title}</span>
                                <span className="mt-0.5 block text-sm text-muted">{prompt}</span>
                            </button>
                        ))}
                    </div>
                </form>
            )}
        </div></div>
    )
}
