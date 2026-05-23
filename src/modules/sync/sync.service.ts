import { prisma } from '../../lib/prisma'
import { createError } from '../../middlewares/errorHandler'

interface LeetCodeSubmission {
  titleSlug: string
  timestamp: string
}

export const syncService = {

  async syncLeetCode(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { leetcodeHandle: true, lastSyncedAt: true }
    })

    if (!user?.leetcodeHandle) {
      throw createError('No LeetCode handle connected', 400)
    }

    try {
      const response = await fetch('https://leetcode.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            query recentAcSubmissions($username: String!, $limit: Int!) {
              recentAcSubmissionList(username: $username, limit: $limit) {
                id
                title
                titleSlug
                timestamp
              }
            }
          `,
          variables: {
            username: user.leetcodeHandle,
            limit:    50
          }
        })
      })

      const data: any = await response.json()
      const submissions: LeetCodeSubmission[] =
        data?.data?.recentAcSubmissionList || []

      let synced = 0

      for (const sub of submissions) {
        const problem = await prisma.problem.findFirst({
          where: { leetcodeSlug: sub.titleSlug }
        })

        if (!problem) continue

        await prisma.userProblemAttempt.upsert({
          where: { userId_problemId: { userId, problemId: problem.id } },
          create: {
            userId,
            problemId: problem.id,
            status:    'SOLVED',
            platform:  'LEETCODE',
            solvedAt:  new Date(parseInt(sub.timestamp) * 1000)
          },
          update: {
            status:   'SOLVED',
            platform: 'LEETCODE',
            solvedAt: new Date(parseInt(sub.timestamp) * 1000)
          }
        })

        synced++
      }

      await prisma.user.update({
        where: { id: userId },
        data:  { lastSyncedAt: new Date() }
      })

      console.log(`🔄 Synced ${synced} problems for user ${userId}`)
      return { synced, total: submissions.length }

    } catch (error) {
      throw createError('LeetCode sync failed — API may be unavailable', 503)
    }
  },

  async getSyncStatus(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        leetcodeHandle:   true,
        gfgHandle:        true,
        codeforcesHandle: true,
        lastSyncedAt:     true
      }
    })

    if (!user) throw createError('User not found', 404)

    return {
      leetcode:    { connected: !!user.leetcodeHandle,   handle: user.leetcodeHandle },
      gfg:         { connected: !!user.gfgHandle,        handle: user.gfgHandle },
      codeforces:  { connected: !!user.codeforcesHandle, handle: user.codeforcesHandle },
      lastSyncedAt: user.lastSyncedAt
    }
  }
}