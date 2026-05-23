import { Router } from 'express'
import { aiController } from './ai.controller'
import { authGuard } from '../../middlewares/authGuard'
import { aiLimiter } from '../../middlewares/rateLimiter'

const router = Router()

router.get('/recommend',  authGuard, aiLimiter, aiController.recommend)
router.post('/followup',  authGuard, aiLimiter, aiController.followUp)

export default router