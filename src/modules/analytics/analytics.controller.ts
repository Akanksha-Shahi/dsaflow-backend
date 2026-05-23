import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { analyticsService } from './analytics.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const analyticsController = {

  async getHeatmap(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))
      const data = await analyticsService.getHeatmap(user.id)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getTopicMastery(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))
      const data = await analyticsService.getTopicMastery(user.id)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getWeeklyProgress(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))
      const data = await analyticsService.getWeeklyProgress(user.id)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getSummary(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))
      const data = await analyticsService.getSummary(user.id)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  }
}