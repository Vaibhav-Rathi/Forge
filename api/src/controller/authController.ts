import type { Request, Response } from 'express'
import { changePassword, otp, signin, signup, verify } from '../lib/zod.ts'
import { prisma } from '../prisma/db.ts'
import { sendOtpEmailReset, sendOtpEmailSignup } from '../lib/email.ts'
import { randomInt } from "crypto";
import { clearAuth, setAuth } from '../lib/set-auth.ts'
import bcrypt from 'bcrypt'

type OtpRole = "REGISTER" | "RESET"

const OTP_TTL = 10 * 60 * 1000
const RESEND_WAIT = 60 * 1000
const MAX_ATTEMPTS = 5

const serverError = (res: Response, error: unknown)=>{
    console.error(error)
    res.status(500).json({message : "Something went wrong"})
}

// True if a code was sent to this email less than a minute ago
const sentRecently = async (email: string, role: OtpRole)=>{
    const record = await prisma.Otp.where({ email, role }).first()
    return !!record && record.expired.getTime() - OTP_TTL + RESEND_WAIT > Date.now()
}

const saveOtp = async (email: string, role: OtpRole, code: string)=>{
    await prisma.Otp.where({ email, role }).deleteAll()
    await prisma.Otp.create({ otp: code, role, email, expired: new Date(Date.now() + OTP_TTL) })
}

const checkOtp = async (email: string, role: OtpRole, code: string)=>{
    const record = await prisma.Otp.where({ email, role }).first()
    if (!record) return { status: 400, message: "OTP not found" }
    if (record.expired < new Date()) return { status: 400, message: "OTP expired" }
    if (record.attempts >= MAX_ATTEMPTS) return { status: 429, message: "Too many attempts" }
    if (record.otp !== code){
        await prisma.Otp.where({ id: record.id }).updateFirst({ attempts: record.attempts + 1 })
        return { status: 400, message: "Invalid otp" }
    }
    return null
}

export const signupController = async (req: Request, res: Response)=>{
    try {
        const input = signup.safeParse(req.body)
        if (!input.success){ res.status(400).json({message : "Invalid email"}); return }
        const { email } = input.data
        const user = await prisma.User.where({ email }).first()
        if (user){ res.status(409).json({message : "Email already registered"}); return }
        if (await sentRecently(email, "REGISTER")){ res.status(429).json({message : "Please wait a minute before requesting another OTP"}); return }

        const code = randomInt(100000, 1000000).toString()
        await sendOtpEmailSignup(email, code)
        await saveOtp(email, "REGISTER", code)

        res.status(200).json({message : 'OTP Sent'})
    }catch(error){ serverError(res, error) }
}

export const resetController = async (req: Request, res: Response)=>{
    try {
        const input = signup.safeParse(req.body)
        if (!input.success){ res.status(400).json({message : "Invalid email"}); return }
        const { email } = input.data
        const user = await prisma.User.where({ email }).first()
        if (!user){ res.status(404).json({message : "Email not registered"}); return }
        if (await sentRecently(email, "RESET")){ res.status(429).json({message : "Please wait a minute before requesting another OTP"}); return }

        const code = randomInt(100000, 1000000).toString()
        await sendOtpEmailReset(email, code)
        await saveOtp(email, "RESET", code)

        res.status(200).json({message : 'OTP Sent'})
    }catch(error){ serverError(res, error) }
}

export const signinController = async (req: Request, res: Response)=>{
    try {
        const input = signin.safeParse(req.body)
        if (!input.success){ res.status(400).json({message : "Invalid input"}); return }
        const { email, password } = input.data
        const user = await prisma.User.where({ email }).first()
        if (!user || !(await bcrypt.compare(password, user.password))){ res.status(401).json({message : "Invalid email or password"}); return }
        setAuth(res, user)
        res.status(200).json({ user: { id: user.id, name: user.name, email: user.email } })
    }catch(error){ serverError(res, error) }
}

export const logoutController = (req: Request, res: Response)=>{
    clearAuth(res)
    res.status(200).json({message : "Logged out"})
}

export const registerVerifyController = async (req: Request, res: Response)=>{
    try {
        const input = otp.safeParse(req.body)
        if (!input.success) { res.status(400).json({message : "Invalid otp"}); return }
        const { email, otp: code } = input.data
        const problem = await checkOtp(email, "REGISTER", code)
        if (problem){ res.status(problem.status).json({message : problem.message}); return }

        res.status(200).json({message : "OTP verified"})
    }catch(error){ serverError(res, error) }
}

export const registerCreateController = async (req: Request, res: Response)=>{
    try {
        const input = verify.safeParse(req.body)
        if (!input.success){ res.status(400).json({message : "Invalid input"}); return }
        const { name, email, otp: code, password } = input.data
        const problem = await checkOtp(email, "REGISTER", code)
        if (problem){ res.status(problem.status).json({message : problem.message}); return }
        const existing = await prisma.User.where({ email }).first()
        if (existing){ res.status(409).json({message : "Email already registered"}); return }

        const hashed = await bcrypt.hash(password, 10)
        const user = await prisma.User.create({ name, email, password: hashed, verified: true })
        await prisma.Otp.where({ email, role: "REGISTER" }).deleteAll()
        setAuth(res, user)
        res.status(200).json({user: { id: user.id, name: user.name, email: user.email }})
    }catch(error){ serverError(res, error) }
}

export const resetVerifyController = async (req: Request, res: Response)=>{
    try {
        const input = otp.safeParse(req.body)
        if (!input.success) { res.status(400).json({message : "Invalid otp"}); return }
        const { email, otp: code } = input.data
        const problem = await checkOtp(email, "RESET", code)
        if (problem){ res.status(problem.status).json({message : problem.message}); return }

        res.status(200).json({message : "OTP verified"})
    }catch(error){ serverError(res, error) }
}

export const changePasswordController = async (req: Request, res: Response)=>{
    try {
        const input = changePassword.safeParse(req.body)
        if (!input.success) { res.status(400).json({message : "Invalid input"}); return }
        const { email, otp: code, password } = input.data
        // Checked again here: knowing the email alone must never be enough to set a password
        const problem = await checkOtp(email, "RESET", code)
        if (problem){ res.status(problem.status).json({message : problem.message}); return }
        const user = await prisma.User.where({ email }).first()
        if (!user){ res.status(404).json({message : "Email not registered"}); return }

        const hashed = await bcrypt.hash(password, 10)
        // Raising sessionVersion signs out every device
        await prisma.User.where({ email }).updateFirst({ password: hashed, sessionVersion: user.sessionVersion + 1 })
        await prisma.Otp.where({ email, role: "RESET" }).deleteAll()
        res.status(200).json({message : "Password updated"})
    }catch(error){ serverError(res, error) }
}
