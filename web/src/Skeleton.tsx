import type { ReactNode } from 'react'
import { Logo, Page } from './Auth'

// One grey shape standing in for content that is still loading
export const Bone = ({ className }: { className: string }) => <span aria-hidden className={`skeleton block ${className}`} />

// Tells screen readers what the shapes mean
const Loading = ({ label, className, children }: { label: string, className?: string, children: ReactNode }) => (
    <div role="status" className={className}><span className="sr-only">{label}</span>{children}</div>
)

export const TaskListSkeleton = () => (
    <Loading label="Loading your tasks" className="space-y-1">
        {['w-4/5', 'w-3/5', 'w-11/12', 'w-1/2', 'w-2/3'].map((width) => (
            <div key={width} className="flex h-10 items-center gap-3 px-3">
                <Bone className="size-2 shrink-0 rounded-full" />
                <div className="flex-1"><Bone className={`h-3 ${width}`} /></div>
            </div>
        ))}
    </Loading>
)

export const TaskSkeleton = () => (
    <Loading label="Loading the task" className="mx-auto max-w-3xl px-5">
        <div className="-mx-5 flex items-center justify-between gap-4 border-b border-line px-5 py-5">
            <div className="flex-1 space-y-2.5 py-1"><Bone className="h-4 w-3/5" /><Bone className="h-3 w-1/4" /></div>
            <Bone className="h-7 w-20 rounded-full" />
        </div>
        <Bone className="my-8 ml-auto h-16 w-3/5 rounded-2xl rounded-br-md" />
        <div className="rounded-2xl border border-line bg-panel">
            <div className="flex h-14 items-center justify-between px-5"><Bone className="h-4 w-40" /><Bone className="h-3 w-20" /></div>
            <div className="space-y-2.5 border-t border-line p-5">
                {['w-1/2', 'w-1/3', 'w-2/3', 'w-2/5'].map((width) => (
                    <div key={width} className="flex items-center gap-3.5">
                        <Bone className="size-8 shrink-0 rounded-lg" />
                        <div className="flex-1"><Bone className={`h-3 ${width}`} /></div>
                    </div>
                ))}
            </div>
        </div>
    </Loading>
)

const NewTaskSkeleton = () => (
    <Loading label="Loading" className="aurora min-h-full px-5 py-14 md:pt-[17dvh]">
        <div className="mx-auto max-w-3xl">
            <Bone className="h-10 w-4/5 max-w-md sm:h-12" />
            <Bone className="mt-6 h-4 w-full max-w-lg" />
            <Bone className="mt-3 h-4 w-1/2 max-w-xs" />
            <div className="mt-10 h-56 rounded-2xl border border-line bg-panel p-5"><Bone className="h-4 w-2/5" /></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[1, 2, 3].map((card) => (
                    <div key={card} className="h-32 rounded-2xl border border-line bg-panel/60 p-4">
                        <Bone className="size-5" /><Bone className="mt-5 h-3 w-1/2" /><Bone className="mt-3 h-3 w-4/5" />
                    </div>
                ))}
            </div>
        </div>
    </Loading>
)

// The whole app, shown while we check who is signed in
export const DashboardSkeleton = ({ task }: { task: boolean }) => (
    <div className="min-h-dvh md:grid md:grid-cols-[18rem_1fr]">
        <header className="flex h-15 items-center border-b border-line bg-panel px-4 md:hidden"><Logo /></header>
        <aside className="hidden h-dvh flex-col border-r border-line bg-panel p-4 md:flex">
            <div className="mb-6 px-2 pt-1"><Logo /></div>
            <Bone className="h-10 rounded-xl" />
            <div className="mt-6 flex-1 p-1"><TaskListSkeleton /></div>
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-canvas/50 p-3">
                <Bone className="size-9 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2.5"><Bone className="h-3 w-1/2" /><Bone className="h-2.5 w-3/5" /></div>
            </div>
        </aside>
        <main className="min-w-0">{task ? <TaskSkeleton /> : <NewTaskSkeleton />}</main>
    </div>
)

export const AuthSkeleton = ({ fields }: { fields: number }) => (
    <Page title={<Bone className="h-7 w-40" />}>
        <Loading label="Loading" className="space-y-4">
            {Array.from({ length: fields }, (_, field) => <div key={field}><Bone className="mb-2.5 h-3 w-20" /><Bone className="h-12 rounded-xl" /></div>)}
            <Bone className="h-10 rounded-xl" />
            <div className="flex justify-between pt-3.5 pb-1"><Bone className="h-3 w-28" /><Bone className="h-3 w-28" /></div>
        </Loading>
    </Page>
)
