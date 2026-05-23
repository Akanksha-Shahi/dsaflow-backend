import { Router } from 'express'
import { challengesController } from './challenges.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/:type/progress',          authGuard, challengesController.getProgress)
router.get('/:challengeId/day/:day',   authGuard, challengesController.getDayProblems)
router.post('/complete-day',           authGuard, challengesController.completeDay)

export default router