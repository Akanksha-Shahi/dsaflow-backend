import { Queue, Worker } from 'bullmq'
import { redis } from '../lib/redis'
import { aiService } from '../modules/ai/ai.service'

export const aiQueue = new Queue('ai', { connection: redis })

export const startAIWorker = () => {
  const worker = new Worker('ai', async job => {
    const { userId, type } = job.data

    if (type === 'recommendation') {
      const result = await aiService.getRecommendation(userId)
      console.log(`✅ AI recommendation for ${userId}:`, result.topic)
      return result
    }

  }, { connection: redis })

  worker.on('completed', job => console.log(`AI job ${job.id} completed`))
  worker.on('failed',    (job, err) => console.error(`AI job ${job?.id} failed:`, err))

  console.log('🤖 AI worker started')
  return worker
}