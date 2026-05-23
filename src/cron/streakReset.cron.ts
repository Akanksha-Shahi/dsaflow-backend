import cron from 'node-cron'
import { prisma } from '../lib/prisma'

// Runs every day at 00:05 IST (18:35 UTC)
export const startStreakResetCron = () => {
  cron.schedule('35 18 * * *', async () => {
    console.log('⏰ Running streak reset...')
    try {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      yesterday.setHours(0, 0, 0, 0)

      // Reset streaks for users who didn't solve yesterday
      const result = await prisma.user.updateMany({
        where: {
          currentStreak: { gt: 0 },
          OR: [
            { lastSolvedDate: { lt: yesterday } },
            { lastSolvedDate: null }
          ]
        },
        data: { currentStreak: 0 }
      })

      console.log(`✅ Reset streaks for ${result.count} users`)
    } catch (error) {
      console.error('❌ Streak reset cron failed:', error)
    }
  })

  console.log('🔥 Streak reset cron started')
}