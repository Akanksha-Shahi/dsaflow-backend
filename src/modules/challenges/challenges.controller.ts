import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { challengesService } from './challenges.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const challengesController = {

  async getProgress(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const type = req.params.type as '50' | '100'
      const data = await challengesService.getChallengeProgress(user.id, type)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getDayProblems(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { challengeId, day } = req.params
      const data = await challengesService.getDayProblems(
        challengeId as string,
        parseInt(day as string)
      )
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async completeDay(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const { challengeId, day } = req.body
      const data = await challengesService.completeDay(user.id, challengeId, parseInt(day))
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  }
}