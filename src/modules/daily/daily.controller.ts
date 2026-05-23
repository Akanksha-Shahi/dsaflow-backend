import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { dailyService } from './daily.service'
import { userService } from '../user/user.service'
import { gamificationService } from '../gamification/gamification.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const dailyController = {

  async getToday(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const daily = await dailyService.getTodayChallenge(user.id)
      res.json({ status: 'ok', data: daily })
    } catch (error) {
      next(error)
    }
  },

  async complete(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const completion = await dailyService.completeDaily(user.id)

      // Award 2x XP for daily challenge
      const xpResult  = await userService.awardXP(user.id, 50, 'Daily challenge completed')
      await userService.updateStreak(user.id)

      // Check streak milestone
      const milestone = await gamificationService.checkStreakMilestone(user.id)
      if (milestone) {
        await userService.awardXP(user.id, milestone.xp, milestone.milestone)
      }

      // Evaluate badges
      const newBadges = await gamificationService.evaluateBadges(user.id)

      res.json({
        status: 'ok',
        data: {
          completion,
          xpAwarded: 50,
          newXP:     xpResult.newXP,
          levelUp:   xpResult.levelUp,
          newLevel:  xpResult.newLevel,
          milestone: milestone?.milestone || null,
          newBadges
        }
      })
    } catch (error) {
      next(error)
    }
  }
}