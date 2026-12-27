import zod from 'zod'

const email = zod.email().toLowerCase()
const code = zod.string().regex(/^\d{6}$/)

export const signup = zod.object({
    email
})

export const otp = zod.object({
    email,
    otp : code
})

export const signin = zod.object({
    email,
    password : zod.string().min(8)
})

export const verify = zod.object({
    name : zod.string(),
    email,
    otp : code,
    password : zod.string().min(8)
})

export const changePassword = zod.object({
    email,
    otp : code,
    password : zod.string().min(8)
})

export const taskId = zod.string().regex(/^\d+$/).transform(Number).pipe(zod.int().min(1).max(2147483647))

const repo = zod.string({ error: "Repo is required" })
    .trim()
    .transform((value)=> value.replace(/^https:\/\/github\.com\//i, '').replace(/\/$/, '').replace(/\.git$/i, ''))
    .pipe(zod.string().regex(/^[a-z\d][a-z\d-]{0,38}\/(?!\.{1,2}$)[\w.-]{1,100}$/i, "Repo must look like owner/repo"))

export const createTask = zod.object({
    prompt : zod.string({ error: "Prompt is required" }).trim().min(1, "Prompt is required").max(10000, "Prompt is too long"),
    repo
})
