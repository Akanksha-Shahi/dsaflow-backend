import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { userService } from './user.service'
import { createError } from '../../middlewares/errorHandler'

export const userController = {

  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const profile = await userService.getUserProfile(req.clerkId)
      res.json({ status: 'ok', data: profile })
    } catch (error) {
      next(error)
    }
  },

  async updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))

      const { username, college, leetcodeHandle,
              gfgHandle, codeforcesHandle } = req.body

      const updated = await userService.updateProfile(req.clerkId, {
        username,
        college,
        leetcodeHandle,
        gfgHandle,
        codeforcesHandle
      })

      res.json({ status: 'ok', data: updated })
    } catch (error) {
      next(error)
    }
  },

  async getStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))

      const user = await userService.getUserProfile(req.clerkId)
      const rank = await userService.getLeaderboardRank(user.id)

      res.json({
        status: 'ok',
        data: {
          xp:            user.xp,
          level:         user.level,
          nextLevelXP:   user.nextLevelXP,
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak,
          globalRank:    rank.rank,
          badgesEarned:  user.badges.length
        }
      })
    } catch (error) {
      next(error)
    }
  }
}