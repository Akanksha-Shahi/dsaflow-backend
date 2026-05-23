import { Router } from 'express'
import { gamificationController } from './gamification.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/streak',       authGuard, gamificationController.getStreak)
router.get('/badges',       authGuard, gamificationController.getBadges)
router.get('/xp-breakdown', authGuard, gamificationController.getXPBreakdown)

export default router