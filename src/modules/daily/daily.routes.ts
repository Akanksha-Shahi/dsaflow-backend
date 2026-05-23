import { Router } from 'express'
import { dailyController } from './daily.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/today',    authGuard, dailyController.getToday)
router.post('/complete', authGuard, dailyController.complete)

export default router