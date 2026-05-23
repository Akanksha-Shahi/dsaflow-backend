import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { problemsService } from './problems.service'
import { createError } from '../../middlewares/errorHandler'
import { Difficulty, Topic } from '@prisma/client'
import { userService } from '../user/user.service'
import { prisma } from '../../lib/prisma'

export const problemsController = {

  async getAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { topic, difficulty, search, page, limit } = req.query

      const result = await problemsService.getAllProblems({
        topic:      topic      as Topic      | undefined,
        difficulty: difficulty as Difficulty | undefined,
        search:     search     as string     | undefined,
        page:       page  ? parseInt(page  as string) : undefined,
        limit:      limit ? parseInt(limit as string) : undefined
      })

      res.json({ status: 'ok', data: result })
    } catch (error) {
      next(error)
    }
  },

  async getById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const problem = await problemsService.getProblemById(req.params.id as string)
      res.json({ status: 'ok', data: problem })
    } catch (error) {
      next(error)
    }
  },

  async getHint(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))

      const user = await prisma.user.findUnique({
        where: { clerkId: req.clerkId }
      })
      if (!user) return next(createError('User not found', 404))

      const level = parseInt(req.query.level as string)
      if (!level) return next(createError('Hint level is required', 400))

      const hint = await problemsService.getHint(
        req.params.id as string,
        level,
        user.id
      )

      res.json({ status: 'ok', data: hint })
    } catch (error) {
      next(error)
    }
  },

  async getByTopic(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const topic = req.params.topic as Topic
      const result = await problemsService.getProblemsByTopic(topic)
      res.json({ status: 'ok', data: result })
    } catch (error) {
      next(error)
    }
  },

  async markSolved(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))

      const user = await prisma.user.findUnique({
        where: { clerkId: req.clerkId }
      })
      if (!user) return next(createError('User not found', 404))

      const { platform, timeTaken } = req.body

      // Mark problem as solved
      const attempt = await problemsService.markSolved(
        user.id,
        req.params.id as string,
        platform || 'MANUAL',
        timeTaken
      )

      // Award XP
      const xpResult = await userService.awardXP(user.id, 20, 'Problem solved')

      // Update streak
      await userService.updateStreak(user.id)

      res.json({
        status: 'ok',
        data: {
          attempt,
          xpAwarded: 20,
          newXP:     xpResult.newXP,
          levelUp:   xpResult.levelUp,
          newLevel:  xpResult.newLevel
        }
      })
    } catch (error) {
      next(error)
    }
  }
}