import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api, errorText } from './api'

export const Logo = () => (
    <span className="flex items-center gap-2.5 text-lg font-bold">
        <img src="/favicon.svg" alt="" className="size-7" /> Forge
    </span>
)

const steps = [
    ['You', 'Add a search box to the todo list'],
    ['Forge', 'Clones the repo, makes the change, runs the tests'],
    ['GitHub', 'A pull request from your own account'],
]

export const Page = ({ title, children }: { title: ReactNode, children: ReactNode }) => (
    <div className="grid min-h-dvh lg:grid-cols-2">
        <main className="flex flex-col p-6 sm:p-10">
            <Logo />
            <div className="m-auto w-full max-w-sm py-10">
                <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
                {children}
            </div>
        </main>
        <aside className="hidden flex-col justify-center border-l border-line bg-panel p-16 lg:flex">
            <p className="max-w-md text-5xl leading-[1.08] font-semibold text-balance">Describe a change. Get a pull request.</p>
            <ol className="mt-12 max-w-md border-l border-line">
                {steps.map(([who, what]) => (
                    <li key={who} className="relative pb-7 pl-7 last:pb-0">
                        <span className="absolute top-1.5 -left-1.25 size-2.5 rounded-full bg-primary" />
                        <p className="font-semibold">{who}</p>
                        <p className="mt-0.5 text-muted">{what}</p>
                    </li>
                ))}
            </ol>
        </aside>
    </div>
)

const Field = ({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{label}</span>
        <input className="field" required {...props} />
    </label>
)

const ErrorText = ({ children }: { children: string }) => children ? <p role="alert" className="text-sm text-danger">{children}</p> : null

export function SignIn({ onDone }: { onDone: () => Promise<void> }) {
    const notice = useLocation().state?.notice as string | undefined
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)

    const submit = async (event: FormEvent) => {
        event.preventDefault()
        setBusy(true); setError('')
        try { await api.post('/auth/signin', { email, password }); await onDone() }
        catch (error) { setError(errorText(error)); setBusy(false) }
    }

    return (
        <Page title="Sign in">
            {notice && <p className="mb-4 text-sm text-accent">{notice}</p>}
            <form onSubmit={submit} className="space-y-4">
                <Field label="Email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
                <Field label="Password" type="password" autoComplete="current-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                <ErrorText>{error}</ErrorText>
                <button className="button w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            </form>
            <p className="mt-6 flex justify-between text-sm text-muted">
                <Link to="/signup" className="hover:text-ink">Create an account</Link>
                <Link to="/reset" className="hover:text-ink">Forgot password?</Link>
            </p>
        </Page>
    )
}

const flows = {
    signup: { title: 'Create your account', send: '/auth/signup', verify: '/auth/signup/register/verify', finish: '/auth/signup/register/create', button: 'Create account' },
    reset: { title: 'Reset your password', send: '/auth/reset', verify: '/auth/signup/reset/verify', finish: '/auth/signup/reset/change-password', button: 'Save new password' },
}

// Sign-up and password reset are the same three steps: email, code, password
export function CodeFlow({ mode, onDone }: { mode: 'signup' | 'reset', onDone: () => Promise<void> }) {
    const flow = flows[mode]
    const navigate = useNavigate()
    const [step, setStep] = useState<'email' | 'code' | 'password'>('email')
    const [email, setEmail] = useState('')
    const [otp, setOtp] = useState('')
    const [name, setName] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [busy, setBusy] = useState(false)

    const run = async (action: () => Promise<void>) => {
        setBusy(true); setError(''); setNotice('')
        try { await action() }
        catch (error) { setError(errorText(error)) }
        setBusy(false)
    }

    const submit = (event: FormEvent) => {
        event.preventDefault()
        run(async () => {
            if (step === 'email') { await api.post(flow.send, { email }); setStep('code') }
            else if (step === 'code') { await api.post(flow.verify, { email, otp }); setStep('password') }
            else if (mode === 'signup') { await api.post(flow.finish, { name, email, otp, password }); await onDone() }
            else { await api.post(flow.finish, { email, otp, password }); navigate('/signin', { state: { notice: 'Password changed. Sign in with your new password.' } }) }
        })
    }
    const resend = () => run(async () => { await api.post(flow.send, { email }); setNotice('New code sent.') })

    return (
        <Page title={flow.title}>
            <form onSubmit={submit} className="space-y-4">
                {step === 'email' && <Field key="email" label="Email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />}

                {step === 'code' && <>
                    <p className="text-muted">We sent a 6-digit code to <span className="font-medium text-ink">{email}</span>.</p>
                    <Field key="code" label="Code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} title="6 digits" autoFocus value={otp} onChange={(e) => setOtp(e.target.value)} />
                </>}

                {step === 'password' && <>
                    {mode === 'signup' && <Field key="name" label="Name" autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />}
                    <Field key="password" label={mode === 'signup' ? 'Password' : 'New password'} type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" autoFocus={mode === 'reset'} value={password} onChange={(e) => setPassword(e.target.value)} />
                </>}

                <ErrorText>{error}</ErrorText>
                {notice && <p className="text-sm text-accent">{notice}</p>}
                <button className="button w-full" disabled={busy}>{busy ? 'Please wait…' : step === 'email' ? 'Send code' : step === 'code' ? 'Continue' : flow.button}</button>
            </form>
            <p className="mt-6 flex justify-between text-sm text-muted">
                <Link to="/signin" className="hover:text-ink">Back to sign in</Link>
                {step === 'code' && <button type="button" onClick={resend} disabled={busy} className="hover:text-ink">Send a new code</button>}
            </p>
        </Page>
    )
}
