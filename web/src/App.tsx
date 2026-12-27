import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { api, errorText, type User } from './api'
import { CodeFlow, SignIn } from './Auth'
import Dashboard from './Dashboard'
import Landing from './Landing'
import { AuthSkeleton, DashboardSkeleton } from './Skeleton'

export default function App() {
    // undefined: still checking, null: signed out
    const [user, setUser] = useState<User | null>()
    const [error, setError] = useState('')
    const { pathname } = useLocation()

    const loadUser = async () => {
        try { setUser((await api.get('/auth/me')).data.user) }
        catch (error: any) {
            if (error.response?.status === 401) setUser(null)
            else setError(errorText(error))
        }
    }
    useEffect(() => { loadUser() }, [])

    if (pathname === '/') return <Landing signedIn={user === undefined && !error ? undefined : !!user} />

    if (error && !user) return (
        <div className="grid min-h-dvh place-items-center p-6 text-center text-muted">
            <div><p role="alert">{error}</p><button className="button mt-4" onClick={() => location.reload()}>Try again</button></div>
        </div>
    )

    if (user === undefined) {
        if (['/signin', '/signup', '/reset'].includes(pathname)) return <AuthSkeleton fields={pathname === '/signin' ? 2 : 1} />
        return <DashboardSkeleton task={pathname.startsWith('/tasks/')} />
    }

    if (!user) return (
        <Routes>
            <Route path="/signup" element={<CodeFlow key="signup" mode="signup" onDone={loadUser} />} />
            <Route path="/reset" element={<CodeFlow key="reset" mode="reset" onDone={loadUser} />} />
            <Route path="/signin" element={<SignIn onDone={loadUser} />} />
            <Route path="*" element={<Navigate to="/signin" replace />} />
        </Routes>
    )

    return (
        <Routes>
            <Route path="/dashboard" element={<Dashboard user={user} setUser={setUser} />} />
            <Route path="/tasks/:id" element={<Dashboard user={user} setUser={setUser} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    )
}
