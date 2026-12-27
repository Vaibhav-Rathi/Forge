import { Router } from 'express'
import {
    createTaskController,
    getTasksController,
    getTaskController,
    deleteTaskController,
    sendMessageController,
} from '../controller/taskController.ts'


const router = Router()

router.post('/', createTaskController)
router.get('/', getTasksController)
router.get('/:id', getTaskController)
router.delete('/:id', deleteTaskController)
router.post('/:id/messages', sendMessageController)

export default router
