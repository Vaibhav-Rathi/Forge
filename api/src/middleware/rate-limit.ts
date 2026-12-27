import type { Request } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'

const MINUTE = 60 * 1000

const ip = (req: Request)=> ipKeyGenerator(req.ip ?? '')
const email = (req: Request)=> typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : ''

const limit = (windowMs: number, max: number, keyGenerator: (req: Request)=> string, onlyFailures = false)=> rateLimit({
    windowMs,
    limit: max,
    keyGenerator,
    skipSuccessfulRequests: onlyFailures,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again later' },
})

// Failed sign-ins: 5 per account from one IP, and 30 per IP across all accounts, every 15 minutes
export const signinLimit = [
    limit(15 * MINUTE, 30, ip, true),
    limit(15 * MINUTE, 5, (req)=> `${ip(req)}|${email(req)}`, true),
]

// OTP emails: 20 per IP and 5 per email address, every hour. Signup and reset share these.
export const otpLimit = [
    limit(60 * MINUTE, 20, ip),
    limit(60 * MINUTE, 5, (req)=> email(req) || ip(req)),
]
