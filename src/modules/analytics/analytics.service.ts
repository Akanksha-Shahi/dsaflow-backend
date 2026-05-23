import { prisma } from '../../lib/prisma'
import { Topic } from '@prisma/client'
import { createError } from '../../middlewares/errorHandler'

export const analyticsService = {

  async getHeatmap(userId: string) {
    const oneYearAgo = new Date()
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)

    const attempts = await prisma.userProblemAttempt.findMany({
      where: {
        userId,
        status:   'SOLVED',
        solvedAt: { gte: oneYearAgo }
      },
      select: { solvedAt: true }
    })

    const heatmap: Record<string, number> = {}

    for (const attempt of attempts) {
      if (!attempt.solvedAt) continue
      const date = attempt.solvedAt.toISOString().split('T')[0]
      heatmap[date] = (heatmap[date] || 0) + 1
    }

    return Object.entries(heatmap).map(([date, count]) => ({ date, count }))
  },

  async getTopicMastery(userId: string) {
    const topics  = Object.values(Topic)
    const mastery = []

    for (const topic of topics) {
      const [total, solved] = await Promise.all([
        prisma.problem.count({ where: { topic } }),
        prisma.userProblemAttempt.count({
          where: { userId, status: 'SOLVED', problem: { topic } }
        })
      ])

      const solvedByDifficulty = await prisma.userProblemAttempt.groupBy({
        by:    ['problemId'],
        where: { userId, status: 'SOLVED', problem: { topic } }
      })

      const score = total > 0 ? Math.round((solved / total) * 100) : 0

      mastery.push({
        topic,
        total,
        solved,
        score,
        level: score >= 80 ? 'ADVANCED'
          : score >= 40 ? 'INTERMEDIATE'
          : score > 0   ? 'BEGINNER'
          : 'NOT_STARTED'
      })
    }

    return mastery
  },

  async getWeeklyProgress(userId: string) {
    const weeks = []

    for (let i = 3; i >= 0; i--) {
      const start = new Date()
      start.setDate(start.getDate() - (i + 1) * 7)
      start.setHours(0, 0, 0, 0)

      const end = new Date()
      end.setDate(end.getDate() - i * 7)
      end.setHours(23, 59, 59, 999)

      const count = await prisma.userProblemAttempt.count({
        where: {
          userId,
          status:   'SOLVED',
          solvedAt: { gte: start, lte: end }
        }
      })

      weeks.push({
        week:  `Week ${4 - i}`,
        start: start.toISOString().split('T')[0],
        end:   end.toISOString().split('T')[0],
        solved: count
      })
    }

    return weeks
  },

  async getSummary(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        xp: true, level: true,
        currentStreak: true, longestStreak: true
      }
    })
    if (!user) throw createError('User not found', 404)

    const [totalSolved, totalAttempted, badgesEarned] = await Promise.all([
      prisma.userProblemAttempt.count({ where: { userId, status: 'SOLVED' } }),
      prisma.userProblemAttempt.count({ where: { userId } }),
      prisma.userBadge.count({ where: { userId } })
    ])

    return {
      xp:            user.xp,
      level:         user.level,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      totalSolved,
      totalAttempted,
      badgesEarned,
      successRate:   totalAttempted > 0
        ? Math.round((totalSolved / totalAttempted) * 100)
        : 0
    }
  }
}