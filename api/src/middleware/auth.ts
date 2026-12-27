import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../prisma/db.ts'

declare global {
  namespace Express {
    interface Request { userId?: number }
  }
}

export const auth = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.token
    if (!token) { res.status(401).json({ message: 'Unauthorized' }); return }

    let payload: { id: number, sessionVersion: number }
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET!) as typeof payload
    } catch {
        res.status(401).json({ message: 'Invalid or expired token' })
        return
    }

    try {
        // A password reset raises sessionVersion, so older cookies stop matching
        const user = await prisma.User.where({ id: payload.id }).select('id', 'sessionVersion').first()
        if (!user || user.sessionVersion !== payload.sessionVersion) { res.status(401).json({ message: 'Invalid or expired token' }); return }
        req.userId = user.id
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Something went wrong' })
        return
    }
    next()
}
