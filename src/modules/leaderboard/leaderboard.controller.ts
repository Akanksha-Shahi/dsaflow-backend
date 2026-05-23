import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { leaderboardService } from './leaderboard.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const leaderboardController = {

  async getGlobal(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = await leaderboardService.getGlobalLeaderboard()
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getCollege(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))
      if (!user.college) return next(createError('No college set on profile', 400))

      const data = await leaderboardService.getCollegeLeaderboard(user.college)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getFriends(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const data = await leaderboardService.getFriendsLeaderboard(user.id)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getMyRank(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const data = await leaderboardService.getUserRank(user.id)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  }
}