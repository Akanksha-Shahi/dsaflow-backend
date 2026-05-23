import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { roadmapService } from './roadmap.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const roadmapController = {

  async getAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = await roadmapService.getAllRoadmaps()
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getProgress(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const data = await roadmapService.getRoadmapProgress(user.id, req.params.id as string)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  },

  async getNext(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const data = await roadmapService.getNextProblem(user.id, req.params.id as string)
      res.json({ status: 'ok', data })
    } catch (error) { next(error) }
  }
}