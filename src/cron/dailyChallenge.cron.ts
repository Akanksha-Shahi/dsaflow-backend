import cron from 'node-cron'
import { dailyService } from '../modules/daily/daily.service'

// Runs every day at midnight IST (18:30 UTC)
export const startDailyChallengeCron = () => {
  cron.schedule('30 18 * * *', async () => {
    console.log('⏰ Generating daily challenge...')
    try {
      await dailyService.generateDailyChallenge()
      console.log('✅ Daily challenge generated')
    } catch (error) {
      console.error('❌ Daily challenge cron failed:', error)
    }
  })

  console.log('📅 Daily challenge cron started')
}