import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './Auth'
import { Bone } from './Skeleton'

const diff = [
    ['', '{visible.map((todo) => ('],
    ['-', '  <Item onDelete={() => remove(index)} />'],
    ['+', '  <Item key={todo.id} onDelete={() => remove(todo.id)} />'],
    ['', '))}'],
    ['', ''],
    ['+', "test('deletes the right todo in a filtered list', () => {"],
    ['+', "  filterBy('active')"],
    ['+', "  deleteTodo('Buy milk')"],
    ['+', "  expect(todos()).toEqual(['Call mom'])"],
    ['+', '})'],
]

// The three ways a task can go
const examples = [
    {
        tab: 'A clear bug',
        request: 'The delete button removes the wrong todo when the list is filtered',
        steps: ['Cloned the repo', 'Found the cause in List.jsx', 'Fixed it and added a test', 'All tests pass'],
        result: 'Pull request opened',
        detail: 'Delete the right todo in a filtered list',
    },
    {
        tab: 'A vague request',
        request: 'Make it better',
        steps: ['Read the request', 'Not clear what to change'],
        reply: ['I know the repo, but not what to change. Could you describe it?', 'For example: “Add a dark mode button” or “Fix issue #12”.'],
        result: 'Waiting for your answer',
        detail: 'No code is touched until the request is clear',
    },
    {
        tab: 'Already done',
        request: 'Add a usage example for text input to the README, and a test for it',
        steps: ['Cloned the repo', 'Checked the README and the tests', 'Both are already there'],
        reply: ['The requested work is already present, so I made no changes.', 'README.md:17 says “Works with strings or numbers.”', 'test.js:19 already tests text input.'],
        result: 'No pull request',
        detail: 'You get the proof, not a pointless change',
    },
]

const goodJobs = ['Fix the bug in issue #42', 'Add a test for the login form', 'Write a README with setup steps', 'Show a message when the list is empty', 'Move the date code into its own file']
const badJobs = ['Big features that need design decisions', 'Private repos', 'Work that needs your passwords, keys or live data']

const steps = [
    ['You describe the change', 'Use your own words or name an issue. Forge reads the issue and its comments, and asks you if something is missing.'],
    ['Forge does the work somewhere safe', 'It clones the repo to a temporary machine, finds the cause, makes a small edit and runs the project’s tests. The machine is deleted afterwards.'],
    ['You review it like any other pull request', 'It explains what was wrong, what changed and which tests ran. Merge it, comment on it or close it.'],
]

const questions = [
    ['Can I use it on a repo I don’t own?', 'Yes, on any public repo. Forge makes a fork in your GitHub account and opens the pull request from there. The owners decide whether to merge it.'],
    ['What can Forge do with my GitHub account?', 'You give it read and write access to your public repos, which it uses to push a new branch and open the pull request. It can’t see your private repos. That access is never shared with the AI model or the machine that runs the code.'],
    ['What if the tests fail?', 'Forge fixes what it broke. If something was already failing before its change, it leaves that alone and tells you in the pull request.'],
    ['How long does it take?', 'Small changes took between 20 seconds and 2 minutes in our own tests. Bigger projects take longer. You can close the page and come back.'],
    ['Can I change my mind halfway?', 'Not once the work has started. Each task is one request and one result, so start a new task for the next change.'],
]

const links = [['Examples', 'examples'], ['Good jobs', 'jobs'], ['How it works', 'how'], ['Questions', 'questions']]

const heading = 'text-3xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-5xl'
const section = 'mx-auto max-w-6xl px-6 pt-28 sm:pt-40'

export default function Landing({ signedIn }: { signedIn?: boolean }) {
    const [current, setCurrent] = useState(0)
    const example = examples[current]
    const start = <Link to={signedIn ? '/dashboard' : '/signup'} className="button px-6 py-3 text-base">{signedIn ? 'Open Forge' : 'Get started'}</Link>

    return (
        <div id="top" className="landing min-h-dvh overflow-x-clip bg-canvas text-ink">
            <header className="sticky top-3 z-10 px-3 sm:top-4 sm:px-6">
                <div className="navbar relative mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-line bg-panel/75 py-2.5 pr-2.5 pl-4 backdrop-blur-xl">
                    <a href="#top" aria-label="Forge, back to top"><Logo /></a>
                    <nav aria-label="Page sections" className="absolute left-1/2 hidden -translate-x-1/2 lg:flex">
                        {links.map(([label, id]) => <a key={id} href={`#${id}`} className="rounded-lg px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-ink/8 hover:text-ink">{label}</a>)}
                    </nav>
                    <div className="flex items-center gap-1">
                        {signedIn === undefined ? <Bone className="h-10 w-28 rounded-xl" /> : <>
                            {!signedIn && <Link to="/signin" className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink sm:px-4">Sign in</Link>}
                            <Link to={signedIn ? '/dashboard' : '/signup'} className="button">{signedIn ? 'Open Forge' : 'Get started'}</Link>
                        </>}
                    </div>
                </div>
            </header>

            <main>
                <section className="mx-auto max-w-6xl px-6 pt-14 sm:pt-20">
                    <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold tracking-[-0.03em] text-balance sm:text-7xl lg:text-[5.5rem]">Close the issues you never get to.</h1>
                    <p className="mt-8 max-w-2xl text-lg text-muted sm:text-xl">Every project has small fixes that wait for months. Describe one, and Forge writes the code, runs the tests and opens a pull request from your GitHub account. All that’s left is to review it.</p>
                    <div className="mt-9">{start}</div>

                    <div id="examples" className="hearth relative mt-16 scroll-mt-28 sm:mt-20">
                        <div className="relative overflow-hidden rounded-2xl border border-line bg-panel">
                            <div role="group" aria-label="Example tasks" className="flex overflow-x-auto border-b border-line px-3">
                                {examples.map(({ tab }, index) => (
                                    <button key={tab} aria-pressed={index === current} onClick={() => setCurrent(index)}
                                        className="-mb-px shrink-0 border-b-2 border-transparent px-3 py-4 text-sm font-medium text-muted -outline-offset-4! transition-colors hover:text-ink aria-pressed:border-primary aria-pressed:text-ink">{tab}</button>
                                ))}
                            </div>

                            {/* The key restarts the animation when another example is picked */}
                            <div key={current} className="grid lg:grid-cols-[20rem_1fr]">
                                <div className="border-b border-line p-6 lg:border-r lg:border-b-0">
                                    <p className="ml-auto w-fit rounded-2xl rounded-br-md bg-ink px-4 py-3 text-canvas">{example.request}</p>
                                    <ul className="mt-6 space-y-3 text-sm text-muted">
                                        {example.steps.map((step) => <li key={step} className="last:text-ink">{step}</li>)}
                                    </ul>
                                </div>
                                <div className="flex min-w-0 flex-col justify-center lg:min-h-92">
                                    {example.reply ? (
                                        <div className="max-w-lg space-y-3 p-6 text-lg sm:px-10">
                                            {example.reply.map((line, index) => <p key={line} className={index ? 'text-muted' : ''}>{line}</p>)}
                                        </div>
                                    ) : (
                                        <pre className="overflow-x-auto py-5 font-mono text-[0.8rem] leading-7 sm:text-sm sm:leading-8"><code className="block w-max min-w-full">
                                            {diff.map(([sign, line], index) => (
                                                <span key={index} style={{ animationDelay: `${0.4 + index * 0.16}s` }} className={`block px-6 ${sign === '+' ? 'hot' : sign === '-' ? 'text-muted line-through decoration-line' : 'text-muted'}`}>
                                                    <span className="inline-block w-6 select-none">{sign}</span>{line || ' '}
                                                </span>
                                            ))}
                                        </code></pre>
                                    )}
                                </div>
                            </div>
                            <p className="border-t border-line px-6 py-4"><span className={`mr-2 font-semibold ${current === 0 ? 'text-accent' : ''}`}>{example.result}</span> <span className="text-muted">{example.detail}</span></p>
                        </div>
                    </div>
                </section>

                <section id="jobs" className={`${section} grid gap-14 lg:grid-cols-[1.35fr_1fr] lg:gap-20`}>
                    <div>
                        <h2 className={heading}>Good jobs for Forge</h2>
                        <p className="mt-4 max-w-lg text-lg text-muted">Clear, small changes you could explain to a teammate in a sentence or two.</p>
                        <ul className="mt-9 border-t border-line">
                            {goodJobs.map((job) => <li key={job} className="border-b border-line py-4 text-xl font-medium">{job}</li>)}
                        </ul>
                    </div>
                    <div className="lg:pt-3">
                        <h3 className="text-xl font-semibold">Better done by you</h3>
                        <ul className="mt-5 space-y-3 text-muted">
                            {badJobs.map((job) => <li key={job}>{job}</li>)}
                        </ul>
                    </div>
                </section>

                <section id="how" className={section}>
                    <h2 className={`${heading} max-w-2xl`}>You ask and review. Forge does the middle.</h2>
                    <ol className="mt-12 border-t border-line">
                        {steps.map(([title, text], index) => (
                            <li key={title} className="grid gap-2 border-b border-line py-7 md:grid-cols-[3rem_1fr_1.1fr] md:gap-6">
                                <span className="font-mono text-primary">{index + 1}</span>
                                <h3 className="text-xl font-semibold text-balance">{title}</h3>
                                <p className="text-muted">{text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                <section id="questions" className={`${section} grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20`}>
                    <h2 className={heading}>Before you connect GitHub</h2>
                    <div className="border-t border-line">
                        {questions.map(([question, answer], index) => (
                            <details key={question} open={index === 0} className="group border-b border-line">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
                                    {question}
                                    <span aria-hidden className="text-2xl leading-none text-primary transition-transform group-open:rotate-45">+</span>
                                </summary>
                                <p className="max-w-xl pb-6 text-muted">{answer}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className="glow mt-28 px-6 pt-28 pb-32 text-center sm:mt-36">
                    <h2 className="mx-auto max-w-3xl text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-6xl">Which issue has waited the longest?</h2>
                    <p className="mt-5 text-lg text-muted">Start with that one.</p>
                    <div className="mt-9">{start}</div>
                </section>
            </main>
        </div>
    )
}
