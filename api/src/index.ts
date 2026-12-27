import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import authRoutes from './routes/authRoutes.ts'
import taskRoutes from './routes/taskRoutes.ts'
import { auth } from './middleware/auth.ts'

const app = express()
app.use(express.json())
app.use(cookieParser())
app.use(cors({ origin: process.env.WEB_URL, credentials: true }))

app.get('/', (req, res)=>{
    res.json({message : "Health OK"})
})

app.use('/auth', authRoutes)
app.use('/tasks', auth, taskRoutes)



const port = Number(process.env.API_PORT) || 4000

app.listen(port, (error)=>{
    if (error) throw error
    console.log(`API running on ${port}`);
})