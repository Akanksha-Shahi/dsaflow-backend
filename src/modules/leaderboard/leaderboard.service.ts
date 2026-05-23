import { redis } from '../../lib/redis'
import { prisma } from '../../lib/prisma'
import { createError } from '../../middlewares/errorHandler'

export const leaderboardService = {

  async updateLeaderboard(userId: string, xp: number, collegeId?: string) {
    await redis.zadd('lb:global', xp, userId)
    if (collegeId) {
      await redis.zadd(`lb:college:${collegeId}`, xp, userId)
    }
  },

  async getGlobalLeaderboard(limit = 10) {
    const results = await redis.zrevrange('lb:global', 0, limit - 1, 'WITHSCORES')
    return leaderboardService.formatLeaderboard(results)
  },

  async getCollegeLeaderboard(college: string, limit = 10) {
    const key     = `lb:college:${college}`
    const results = await redis.zrevrange(key, 0, limit - 1, 'WITHSCORES')
    return leaderboardService.formatLeaderboard(results)
  },

  async getFriendsLeaderboard(userId: string, limit = 10) {
    const friends = await prisma.friendConnection.findMany({
      where: {
        OR: [
          { senderId: userId,   status: 'ACCEPTED' },
          { receiverId: userId, status: 'ACCEPTED' }
        ]
      }
    })

    const friendIds = friends.map(f =>
      f.senderId === userId ? f.receiverId : f.senderId
    )

    friendIds.push(userId)

    const scores = await Promise.all(
      friendIds.map(async id => {
        const score = await redis.zscore('lb:global', id)
        return { id, score: parseInt(score || '0') }
      })
    )

    scores.sort((a, b) => b.score - a.score)

    const top = scores.slice(0, limit)

    const users = await prisma.user.findMany({
      where: { id: { in: top.map(s => s.id) } },
      select: { id: true, username: true, level: true, college: true }
    })

    return top.map((s, index) => ({
      rank:     index + 1,
      xp:       s.score,
      ...users.find(u => u.id === s.id)
    }))
  },

  async getUserRank(userId: string) {
    const globalRank = await redis.zrevrank('lb:global', userId)
    const xp         = await redis.zscore('lb:global', userId)

    return {
      globalRank: globalRank !== null ? globalRank + 1 : null,
      xp:         parseInt(xp || '0')
    }
  },

  formatLeaderboard(results: string[]) {
    const leaderboard = []
    for (let i = 0; i < results.length; i += 2) {
      leaderboard.push({
        userId: results[i],
        xp:     parseInt(results[i + 1] || '0'),
        rank:   Math.floor(i / 2) + 1
      })
    }
    return leaderboard
  }
}