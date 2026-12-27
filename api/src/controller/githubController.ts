import type { CookieOptions, Request, Response } from 'express'
import { randomBytes } from 'crypto'
import { prisma } from '../prisma/db.ts'
import { decrypt, encrypt } from '../lib/crypto.ts'
import { authorizeUrl, exchangeCode, getGithubId, revokeToken } from '../lib/github.ts'

const STATE_COOKIE = 'github_state'

// 'lax' is required: with 'strict' the cookie is not sent when GitHub redirects back
const stateCookie = (): CookieOptions => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/auth/github',
})

type Result = 'connected' | 'cancelled' | 'invalid_state' | 'missing_scope' | 'already_linked' | 'failed'

const backToDashboard = (res: Response, result: Result)=>{
    const url = new URL('/dashboard', process.env.WEB_URL)
    url.searchParams.set('github', result)
    res.redirect(url.toString())
}

export const githubConnectController = (req: Request, res: Response)=>{
    const state = randomBytes(32).toString('hex')
    // The user id ties this attempt to the account that started it
    res.cookie(STATE_COOKIE, `${req.userId}.${state}`, { ...stateCookie(), maxAge: 10 * 60 * 1000 })
    res.redirect(authorizeUrl(state))
}

export const githubCallbackController = async (req: Request, res: Response)=>{
    try {
        const { code, state, error } = req.query
        const expected = req.cookies?.[STATE_COOKIE]
        res.clearCookie(STATE_COOKIE, stateCookie())

        if (typeof state !== 'string' || !expected || expected !== `${req.userId}.${state}`){ backToDashboard(res, 'invalid_state'); return }
        if (error === 'access_denied'){ backToDashboard(res, 'cancelled'); return }
        if (typeof code !== 'string'){ backToDashboard(res, 'failed'); return }

        const { token, scopes } = await exchangeCode(code)
        if (!scopes.includes('public_repo')){ backToDashboard(res, 'missing_scope'); return }

        const githubId = await getGithubId(token)
        const owner = await prisma.User.where({ githubId }).first()
        if (owner && owner.id !== req.userId){ backToDashboard(res, 'already_linked'); return }

        const user = await prisma.User.where({ id: req.userId! }).updateFirst({ githubId, githubToken: encrypt(token) })
        backToDashboard(res, user ? 'connected' : 'failed')
    }catch(error){
        console.error(error)
        backToDashboard(res, 'failed')
    }
}

export const githubDisconnectController = async (req: Request, res: Response)=>{
    try {
        const user = await prisma.User.where({ id: req.userId! }).first()
        if (!user){ res.status(401).json({message : "Unauthorized"}); return }

        await prisma.User.where({ id: user.id }).updateFirst({ githubId: null, githubToken: null })
        // Best effort: the account is disconnected here even if GitHub can't be reached
        if (user.githubToken){
            try { await revokeToken(decrypt(user.githubToken)) }
            catch(error){ console.error(error) }
        }
        res.status(200).json({message : "GitHub disconnected"})
    }catch(error){
        console.error(error)
        res.status(500).json({message : "Something went wrong"})
    }
}

export const meController = async (req: Request, res: Response)=>{
    try {
        const user = await prisma.User.where({ id: req.userId! }).first()
        if (!user){ res.status(401).json({message : "Unauthorized"}); return }
        res.status(200).json({ user: { id: user.id, name: user.name, email: user.email, githubConnected: !!user.githubToken } })
    }catch(error){
        console.error(error)
        res.status(500).json({message : "Something went wrong"})
    }
}
