import { prisma } from '../../lib/prisma'
import { RoadmapType } from '@prisma/client'
import { createError } from '../../middlewares/errorHandler'

export const challengesService = {

  async getChallengeProgress(userId: string, type: '50' | '100') {
    const roadmapType = type === '50'
      ? RoadmapType.CHALLENGE_50_DAYS
      : RoadmapType.CHALLENGE_100_DAYS

    const challenge = await prisma.challenge.findUnique({
      where: { type: roadmapType }
    })

    if (!challenge) throw createError('Challenge not found', 404)

    let progress = await prisma.userChallengeProgress.findUnique({
      where: { userId_challengeId: { userId, challengeId: challenge.id } }
    })

    if (!progress) {
      progress = await prisma.userChallengeProgress.create({
        data: { userId, challengeId: challenge.id }
      })
    }

    return {
      challengeId:    challenge.id,
      totalDays:      challenge.totalDays,
      currentDay:     progress.currentDay,
      completedDays:  progress.completedDays,
      completedCount: progress.completedDays.length,
      percentage:     Math.round(
        (progress.completedDays.length / challenge.totalDays) * 100
      ),
      isCompleted: progress.isCompleted
    }
  },

  async getDayProblems(challengeId: string, day: number) {
    const challengeDay = await prisma.challengeDay.findUnique({
      where: { challengeId_dayNumber: { challengeId, dayNumber: day } },
      include: {
        problems: {
          include: {
            problem: {
              select: {
                id: true, title: true, difficulty: true,
                topic: true, leetcodeSlug: true
              }
            }
          },
          orderBy: { order: 'asc' }
        }
      }
    })

    if (!challengeDay) throw createError(`Day ${day} not found`, 404)

    return {
      day,
      problems: challengeDay.problems.map(p => p.problem)
    }
  },

  async completeDay(userId: string, challengeId: string, day: number) {
    const progress = await prisma.userChallengeProgress.findUnique({
      where: { userId_challengeId: { userId, challengeId } }
    })

    if (!progress) throw createError('Start the challenge first', 400)

    if (progress.completedDays.includes(day)) {
      throw createError(`Day ${day} already completed`, 400)
    }

    const challenge     = await prisma.challenge.findUnique({ where: { id: challengeId } })
    const newCompleted  = [...progress.completedDays, day]
    const isCompleted   = newCompleted.length >= (challenge?.totalDays || 0)

    await prisma.userChallengeProgress.update({
      where: { userId_challengeId: { userId, challengeId } },
      data: {
        completedDays: newCompleted,
        currentDay:    day + 1,
        isCompleted,
        completedAt:   isCompleted ? new Date() : null
      }
    })

    return {
      dayCompleted:   day,
      completedCount: newCompleted.length,
      isCompleted
    }
  }
}