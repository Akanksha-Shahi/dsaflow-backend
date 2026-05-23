import { Queue, Worker } from 'bullmq'
import { redis } from '../lib/redis'

export const notificationQueue = new Queue('notifications', { connection: redis })

export const startNotificationWorker = () => {
  const worker = new Worker('notifications', async job => {
    const { userId, type, message } = job.data

    // Placeholder — connect to FCM/email later
    console.log(`📬 Notification → ${userId}: [${type}] ${message}`)

  }, { connection: redis })

  console.log('📬 Notification worker started')
  return worker
}