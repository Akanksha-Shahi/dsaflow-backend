import { prisma } from '../../lib/prisma'
import { createError } from '../../middlewares/errorHandler'

// XP needed to reach each level (index = level)
const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500]

export const userService = {

  async getUserProfile(clerkId: string) {
    const user = await prisma.user.findUnique({
      where: { clerkId },
      include: {
        badges: {
          include: { badge: true }
        }
      }
    })

    if (!user) throw createError('User not found', 404)

    return {
      ...user,
      nextLevelXP: LEVEL_THRESHOLDS[user.level] ?? null
    }
  },

  async updateProfile(clerkId: string, data: {
    username?: string
    college?: string
    leetcodeHandle?: string
    gfgHandle?: string
    codeforcesHandle?: string
  }) {
    const user = await prisma.user.update({
      where: { clerkId },
      data
    })
    return user
  },

  async awardXP(userId: string, amount: number, reason: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw createError('User not found', 404)

    const newXP    = user.xp + amount
    const newLevel = LEVEL_THRESHOLDS.reduce((level, threshold, index) => {
        return newXP >= threshold ? index + 1 : level
    }, 1)
    const levelUp  = newLevel > user.level

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        xp:    newXP,
        level: Math.min(newLevel, 10)
      }
    })

    console.log(`⚡ +${amount} XP → ${user.username} (${reason})`)

    return {
      user:    updated,
      levelUp,
      newLevel: updated.level,
      newXP:    updated.xp
    }
  },

  async updateStreak(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw createError('User not found', 404)

    const today     = new Date()
    today.setHours(0, 0, 0, 0)

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const lastSolved = user.lastSolvedDate
      ? new Date(user.lastSolvedDate)
      : null

    if (lastSolved) lastSolved.setHours(0, 0, 0, 0)

    let newStreak = user.currentStreak

    if (!lastSolved) {
      // first solve ever
      newStreak = 1
    } else if (lastSolved.getTime() === today.getTime()) {
      // already solved today — no change
      newStreak = user.currentStreak
    } else if (lastSolved.getTime() === yesterday.getTime()) {
      // solved yesterday — extend streak
      newStreak = user.currentStreak + 1
    } else {
      // missed a day — reset
      newStreak = 1
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        currentStreak: newStreak,
        longestStreak: Math.max(newStreak, user.longestStreak),
        lastSolvedDate: new Date()
      }
    })

    console.log(`🔥 Streak updated → ${updated.username}: ${newStreak} days`)
    return updated
  },

  async getLeaderboardRank(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw createError('User not found', 404)

    const rank = await prisma.user.count({
      where: { xp: { gt: user.xp } }
    })

    return { rank: rank + 1, xp: user.xp }
  }
}