import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { gamificationService } from './gamification.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const gamificationController = {

  async getStreak(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const streak = await gamificationService.getStreakInfo(user.id)
      res.json({ status: 'ok', data: streak })
    } catch (error) {
      next(error)
    }
  },

  async getBadges(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const badges = await prisma.userBadge.findMany({
        where: { userId: user.id },
        include: { badge: true },
        orderBy: { earnedAt: 'desc' }
      })

      res.json({ status: 'ok', data: badges })
    } catch (error) {
      next(error)
    }
  },

  async getXPBreakdown(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const breakdown = await gamificationService.getXPBreakdown(user.id)
      res.json({ status: 'ok', data: breakdown })
    } catch (error) {
      next(error)
    }
  }
}