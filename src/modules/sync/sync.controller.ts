import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../middlewares/authGuard'
import { syncService } from './sync.service'
import { createError } from '../../middlewares/errorHandler'
import { prisma } from '../../lib/prisma'

export const syncController = {

  async syncLeetCode(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const result = await syncService.syncLeetCode(user.id)
      res.json({ status: 'ok', data: result })
    } catch (error) { next(error) }
  },

  async getStatus(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.clerkId) return next(createError('Unauthorized', 401))
      const user = await prisma.user.findUnique({ where: { clerkId: req.clerkId } })
      if (!user) return next(createError('User not found', 404))

      const status = await syncService.getSyncStatus(user.id)
      res.json({ status: 'ok', data: status })
    } catch (error) { next(error) }
  }
}