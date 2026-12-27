import { Queue } from 'bullmq'

export const taskQueue = new Queue('tasks', {
    connection: { url: process.env.REDIS_URL!, enableOfflineQueue: false },
    defaultJobOptions: { attempts: 1, removeOnComplete: true, removeOnFail: 100 },
})

taskQueue.on('error', (error)=> console.error('Queue error:', error.message || error))

export const enqueueTask = async (taskId: number)=>{
    let timer: NodeJS.Timeout | undefined
     const timeout = new Promise<never>((_, reject)=>{ timer = setTimeout(()=> reject(new Error('Redis is not reachable')), 5000) })
    try { await Promise.race([taskQueue.add('run', { taskId }), timeout]) }
    finally { clearTimeout(timer) }
}
