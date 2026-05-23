import { Request, Response, NextFunction } from 'express'
import { Webhook } from 'svix'
import { authService } from './auth.service'
import { createError } from '../../middlewares/errorHandler'

export const authController = {

  async handleWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const webhookSecret = process.env.CLERK_WEBHOOK_SECRET

      if (!webhookSecret) {
        return next(createError('Webhook secret not configured', 500))
      }

      // Verify the webhook is genuinely from Clerk
      const wh = new Webhook(webhookSecret)
      let event: any

      try {
        event = wh.verify(
          JSON.stringify(req.body),
          {
            'svix-id':        req.headers['svix-id'] as string,
            'svix-timestamp': req.headers['svix-timestamp'] as string,
            'svix-signature': req.headers['svix-signature'] as string
          }
        )
      } catch {
        return next(createError('Invalid webhook signature', 400))
      }

      const { type, data } = event

      if (type === 'user.created') {
        const email    = data.email_addresses?.[0]?.email_address || ''
        const username = data.username || email.split('@')[0]

        await authService.createUser({
          clerkId:  data.id,
          email,
          username
        })
      }

      if (type === 'user.updated') {
        const email    = data.email_addresses?.[0]?.email_address
        const username = data.username

        await authService.updateUser(data.id, { email, username })
      }

      res.json({ status: 'ok', type })

    } catch (error) {
      next(error)
    }
  }
}