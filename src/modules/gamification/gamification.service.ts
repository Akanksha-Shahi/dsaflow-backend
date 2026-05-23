import { prisma } from '../../lib/prisma'
import { Topic } from '@prisma/client'
import { createError } from '../../middlewares/errorHandler'

const XP_REWARDS = {
  SOLVE_PROBLEM:     20,
  SOLVE_DAILY:       50,
  SOLVE_NO_HINTS:    10,
  STREAK_7_DAYS:    100,
  STREAK_30_DAYS:   300,
  COMPLETE_MODULE:  200
}

export const gamificationService = {

  async evaluateBadges(userId: string) {
    const newBadges: any[] = []

    const topics = Object.values(Topic)

    for (const topic of topics) {
      const solvedCount = await prisma.userProblemAttempt.count({
        where: {
          userId,
          status: 'SOLVED',
          problem: { topic }
        }
      })

      const allBadges = await prisma.badge.findMany({
        where: { topic }
      })

      for (const badge of allBadges) {
        if (solvedCount >= badge.condition) {
          const alreadyEarned = await prisma.userBadge.findUnique({
            where: { userId_badgeId: { userId, badgeId: badge.id } }
          })

          if (!alreadyEarned) {
            await prisma.userBadge.create({
              data: { userId, badgeId: badge.id }
            })
            newBadges.push(badge)
            console.log(`🏅 Badge earned: ${badge.name} → ${userId}`)
          }
        }
      }
    }

    return newBadges
  },

  async getStreakInfo(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        currentStreak: true,
        longestStreak: true,
        lastSolvedDate: true
      }
    })

    if (!user) throw createError('User not found', 404)

    const today     = new Date()
    today.setHours(0, 0, 0, 0)

    const lastSolved = user.lastSolvedDate
      ? new Date(user.lastSolvedDate)
      : null
    if (lastSolved) lastSolved.setHours(0, 0, 0, 0)

    const isActiveToday = lastSolved?.getTime() === today.getTime()

    return {
      currentStreak:  user.currentStreak,
      longestStreak:  user.longestStreak,
      lastSolvedDate: user.lastSolvedDate,
      isActiveToday
    }
  },

  async getXPBreakdown(userId: string) {
    const attempts = await prisma.userProblemAttempt.findMany({
      where: { userId, status: 'SOLVED' },
      include: { problem: { select: { topic: true, difficulty: true } } }
    })

    const breakdown = {
      totalSolved:    attempts.length,
      solvedNoHints:  attempts.filter(a => a.hintsUsed === 0).length,
      byDifficulty: {
        easy:   attempts.filter(a => a.problem.difficulty === 'EASY').length,
        medium: attempts.filter(a => a.problem.difficulty === 'MEDIUM').length,
        hard:   attempts.filter(a => a.problem.difficulty === 'HARD').length
      }
    }

    return breakdown
  },

  async checkStreakMilestone(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { currentStreak: true }
    })

    if (!user) return null

    if (user.currentStreak === 7)  return { milestone: '7_DAY_STREAK',  xp: XP_REWARDS.STREAK_7_DAYS }
    if (user.currentStreak === 30) return { milestone: '30_DAY_STREAK', xp: XP_REWARDS.STREAK_30_DAYS }

    return null
  }
}