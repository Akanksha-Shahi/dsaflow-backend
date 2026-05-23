import { Router } from 'express'
import { analyticsController } from './analytics.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/heatmap',        authGuard, analyticsController.getHeatmap)
router.get('/topic-mastery',  authGuard, analyticsController.getTopicMastery)
router.get('/weekly-progress',authGuard, analyticsController.getWeeklyProgress)
router.get('/summary',        authGuard, analyticsController.getSummary)

export default router