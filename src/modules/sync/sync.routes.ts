import { Router } from 'express'
import { syncController } from './sync.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.post('/leetcode', authGuard, syncController.syncLeetCode)
router.get('/status',    authGuard, syncController.getStatus)

export default router