import { Request, Response, NextFunction } from 'express'
import { createClerkClient } from '@clerk/backend'
import { createError } from './errorHandler'

const clerk = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY
})

export interface AuthRequest extends Request {
  userId?: string
  clerkId?: string
}

export const authGuard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(createError('No token provided', 401))
    }

    const token = authHeader.split(' ')[1]

    if (!token) {
      return next(createError('Invalid token format', 401))
    }

    // Clerk v6+ uses authenticateRequest instead of verifyToken
    const requestState = await clerk.authenticateRequest(req as any, {
      authorizedParties: []
    })

    if (!requestState.isSignedIn) {
      return next(createError('Invalid or expired token', 401))
    }

    req.clerkId = requestState.toAuth().userId ?? undefined
    next()

  } catch (error) {
    next(createError('Invalid or expired token', 401))
  }
}