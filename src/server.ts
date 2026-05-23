import express from 'express'
import dotenv from 'dotenv'
import { prisma } from './lib/prisma'
import { redis } from './lib/redis'
import { errorHandler } from './middlewares/errorHandler'
import { globalLimiter } from './middlewares/rateLimiter'

import authRoutes         from './modules/auth/auth.routes'
import userRoutes         from './modules/user/user.routes'
import problemsRoutes     from './modules/problems/problems.routes'
import dailyRoutes        from './modules/daily/daily.routes'
import gamificationRoutes from './modules/gamification/gamification.routes'
import aiRoutes           from './modules/ai/ai.routes'
import analyticsRoutes    from './modules/analytics/analytics.routes'
import leaderboardRoutes  from './modules/leaderboard/leaderboard.routes'
import roadmapRoutes      from './modules/roadmap/roadmap.routes'
import challengesRoutes   from './modules/challenges/challenges.routes'
import syncRoutes         from './modules/sync/sync.routes'

import { startDailyChallengeCron } from './cron/dailyChallenge.cron'
import { startStreakResetCron }    from './cron/streakReset.cron'

dotenv.config()

const app  = express()
const PORT = process.env.PORT || 8000

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(globalLimiter)

// Routes
app.use('/auth',         authRoutes)
app.use('/user',         userRoutes)
app.use('/problems',     problemsRoutes)
app.use('/daily',        dailyRoutes)
app.use('/gamification', gamificationRoutes)
app.use('/ai',           aiRoutes)
app.use('/analytics',    analyticsRoutes)
app.use('/leaderboard',  leaderboardRoutes)
app.use('/roadmap',      roadmapRoutes)
app.use('/challenges',   challengesRoutes)
app.use('/sync',         syncRoutes)

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'DSAFlow AI backend is running', version: '1.0.0' })
})

app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    await redis.ping()
    res.json({ status: 'ok', database: 'connected', redis: 'connected' })
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Service unavailable' })
  }
})

app.use(errorHandler)

const start = async () => {
  try {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`)
      console.log(`📦 Environment: ${process.env.NODE_ENV}`)
    })

    // Start cron jobs
    startDailyChallengeCron()
    startStreakResetCron()

  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()