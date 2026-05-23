import { Router } from 'express'
import { userController } from './user.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

// All user routes are protected
router.get('/me',           authGuard, userController.getProfile)
router.patch('/me',         authGuard, userController.updateProfile)
router.get('/me/stats',     authGuard, userController.getStats)

export default router