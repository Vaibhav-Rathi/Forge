import type { CookieOptions, Response } from "express";
import jwt from 'jsonwebtoken'

const cookieOptions = (): CookieOptions => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
})

// The JWT only ever travels in the httpOnly cookie, so page scripts can't read it
export const setAuth = (res:Response, user:{id: number, sessionVersion: number})=>{
    const token = jwt.sign({ id: user.id, sessionVersion: user.sessionVersion }, process.env.JWT_SECRET!, {expiresIn: '7d'})
    res.cookie('token', token, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 })
}

export const clearAuth = (res:Response)=>{
    res.clearCookie('token', cookieOptions())
}
