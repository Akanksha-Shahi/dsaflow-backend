import { prisma } from '../../lib/prisma'
import { Topic } from '@prisma/client'
import { createError } from '../../middlewares/errorHandler'

export const dailyService = {

  async getTodayChallenge(userId: string) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    let daily = await prisma.dailyChallenge.findUnique({
      where: { date: today },
      include: {
        problem: {
          select: {
            id: true, title: true, difficulty: true,
            topic: true, leetcodeSlug: true, gfgUrl: true
          }
        },
        completions: { where: { userId } }
      }
    })

    // Auto-generate if not exists
    if (!daily) {
      daily = await dailyService.generateDailyChallenge()
    }

    return {
      ...daily,
      isCompleted: daily.completions.length > 0
    }
  },

  async generateDailyChallenge() {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Get topics used in last 7 days
    const recentChallenges = await prisma.dailyChallenge.findMany({
      where: {
        date: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      },
      include: { problem: { select: { topic: true } } }
    })

    const recentTopics = recentChallenges.map(c => c.problem.topic)
    const allTopics    = Object.values(Topic)
    const freshTopics  = allTopics.filter(t => !recentTopics.includes(t))
    const topicPool    = freshTopics.length > 0 ? freshTopics : allTopics

    // Pick random topic
    const topic = topicPool[Math.floor(Math.random() * topicPool.length)]

    // Pick random medium problem from that topic
    const problems = await prisma.problem.findMany({
      where: { topic, difficulty: 'MEDIUM' }
    })

    if (problems.length === 0) throw createError('No problems available', 404)

    const problem = problems[Math.floor(Math.random() * problems.length)]

    const daily = await prisma.dailyChallenge.create({
      data: { date: today, problemId: problem.id },
      include: {
        problem: {
          select: {
            id: true, title: true, difficulty: true,
            topic: true, leetcodeSlug: true, gfgUrl: true
          }
        },
        completions: true
      }
    })

    console.log(`📅 Daily challenge generated: ${problem.title}`)
    return daily
  },

  async completeDaily(userId: string) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const daily = await prisma.dailyChallenge.findUnique({
      where: { date: today }
    })

    if (!daily) throw createError('No daily challenge found for today', 404)

    const existing = await prisma.dailyChallengeCompletion.findUnique({
      where: { userId_dailyChallengeId: { userId, dailyChallengeId: daily.id } }
    })

    if (existing) throw createError('Already completed today\'s challenge', 400)

    await prisma.dailyChallengeCompletion.create({
      data: { userId, dailyChallengeId: daily.id }
    })

    return { dailyChallengeId: daily.id, completedAt: new Date() }
  }
}