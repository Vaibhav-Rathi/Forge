import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { CommandExitError, Sandbox } from 'e2b'

const app = express()
app.use(express.json())
app.use(cors())
dotenv.config()

const ROOT = '/home/user/app/'
const fullPath = (path = '') => ROOT + path.replace(/^\/home\/user\/app\/?/, '').replace(/^\/+/, '')

app.get('/', (req, res)=>{
    res.status(200).json('Health OK')
})

app.post('/create', async(req, res)=>{
    try {
        const sandbox = await Sandbox.create('forge-agent', {timeoutMs: 3_600_000, network: { allowPublicTraffic: true }})
        res.json({ sandboxId: sandbox.sandboxId, url: `https://${sandbox.getHost(5173)}` })
    }catch(error){res.status(500).json({ error: (error as Error).message })}  
})

app.post('/list', async(req, res)=>{
    try{
        const {sandboxId, path} = req.body
        if (!sandboxId) return res.status(400).json({ error: 'sandboxId required' })
        const sandbox = await Sandbox.connect(sandboxId, { timeoutMs: 3_600_000 })
        const entries = await sandbox.files.list(fullPath(path))
        res.json(entries.map(({ name, type }) => ({ name, type })))

    }catch (error) { res.status(500).json({ error: (error as Error).message }) }
})

app.post('/read', async(req, res)=>{
    try{
        const {sandboxId, path} = req.body
        if (!sandboxId || !path) return res.status(400).json({ error: 'sandboxId and path required' })
        const sandbox = await Sandbox.connect(sandboxId, { timeoutMs: 3_600_000 })
        const content = await sandbox.files.read(fullPath(path))
        res.json({ content })
    }catch (error) { res.status(500).json({ error: (error as Error).message }) }
})

app.post('/write', async(req, res)=>{
    try{
        const {sandboxId, path, content} = req.body
        if (!sandboxId || !path || typeof content !== 'string') return res.status(400).json({ error: 'sandboxId, path and content required' })
        const sandbox = await Sandbox.connect(sandboxId, { timeoutMs: 3_600_000 })
        await sandbox.files.write(fullPath(path), content)
        res.json({ ok: true })
    }catch (error) { res.status(500).json({ error: (error as Error).message }) }
})

app.post('/run', async(req, res)=>{
    try{
        const {sandboxId, command} = req.body
        if (!sandboxId || !command) return res.status(400).json({ error: 'sandboxId and command required' })
        const sandbox = await Sandbox.connect(sandboxId, { timeoutMs: 3_600_000 })
        const { exitCode, stdout, stderr } = await sandbox.commands.run(command, { cwd: '/home/user', timeoutMs: 240_000 })
        res.json({ exitCode, stdout, stderr })
    }catch (error) {
        if (error instanceof CommandExitError) return res.json({ exitCode: error.exitCode, stdout: error.stdout, stderr: error.stderr })
        res.status(500).json({ error: (error as Error).message })
    }
})

app.post('/delete', async(req, res)=>{
    try{
        const {sandboxId} = req.body
        if (!sandboxId) return res.status(400).json({ error: 'sandboxId required' })
        const deleted = await Sandbox.kill(sandboxId)
        res.json({ deleted })
    }catch (error) { res.status(500).json({ error: (error as Error).message }) }
})

app.listen(4001, ()=>{
    console.log('Sandbox is running on 4001');
})