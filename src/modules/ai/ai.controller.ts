import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { aiService } from './ai.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const aiController = {

  async recommend(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const recommendation = await aiService.getRecommendation(user.id)
      res.json({ status: 'ok', data: recommendation })
    } catch (error) {
      next(error)
    }
  },

  async followUp(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const { problemId } = req.body
      if (!problemId) return next(createError('problemId is required', 400))

      const followUp = await aiService.getFollowUp(user.id, problemId)
      res.json({ status: 'ok', data: followUp })
    } catch (error) {
      next(error)
    }
  }
}