import { Router } from 'express'
import { authController } from './auth.controller'
import { authLimiter } from '../../middlewares/rateLimiter'

const router = Router()

// Clerk webhook — called automatically when user signs up
router.post('/webhook', authLimiter, authController.handleWebhook)

export default router