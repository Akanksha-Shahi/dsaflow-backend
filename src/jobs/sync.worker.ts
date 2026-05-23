import { Queue, Worker } from 'bullmq'
import { redis } from '../lib/redis'
import { syncService } from '../modules/sync/sync.service'
import { prisma } from '../lib/prisma'

export const syncQueue = new Queue('sync', {
  connection: redis
})

export const startSyncWorker = () => {
  const worker = new Worker('sync', async job => {
    const { userId } = job.data

    try {
      const result = await syncService.syncLeetCode(userId)
      console.log(`✅ Sync job done for ${userId}: ${result.synced} synced`)
    } catch (error) {
      console.error(`❌ Sync job failed for ${userId}:`, error)
    }

  }, { connection: redis })

  worker.on('completed', job => console.log(`Sync job ${job.id} completed`))
  worker.on('failed',    (job, err) => console.error(`Sync job ${job?.id} failed:`, err))

  console.log('👷 Sync worker started')
  return worker
}

// Schedule sync for all users with LeetCode handles every 15 minutes
export const scheduleSyncForAllUsers = async () => {
  const users = await prisma.user.findMany({
    where:  { leetcodeHandle: { not: null } },
    select: { id: true }
  })

  for (const user of users) {
    await syncQueue.add('sync-user', { userId: user.id }, {
      attempts: 3,
      backoff:  { type: 'exponential', delay: 5000 }
    })
  }

  console.log(`📤 Queued sync for ${users.length} users`)
}