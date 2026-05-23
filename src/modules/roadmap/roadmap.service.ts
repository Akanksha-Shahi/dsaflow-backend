import { prisma } from '../../lib/prisma'
import { RoadmapType } from '@prisma/client'
import { createError } from '../../middlewares/errorHandler'

export const roadmapService = {

  async getAllRoadmaps() {
    return await prisma.roadmap.findMany({
      select: {
        id: true, name: true, type: true, description: true,
        _count: { select: { problems: true } }
      }
    })
  },

  async getRoadmapProgress(userId: string, roadmapId: string) {
    const roadmap = await prisma.roadmap.findUnique({
      where: { id: roadmapId },
      include: {
        problems: {
          include: {
            problem: {
              select: {
                id: true, title: true,
                difficulty: true, topic: true, leetcodeSlug: true
              }
            }
          },
          orderBy: { order: 'asc' }
        }
      }
    })

    if (!roadmap) throw createError('Roadmap not found', 404)

    let progress = await prisma.userRoadmapProgress.findUnique({
      where: { userId_roadmapId: { userId, roadmapId } }
    })

    if (!progress) {
      progress = await prisma.userRoadmapProgress.create({
        data: { userId, roadmapId }
      })
    }

    const problems = roadmap.problems.map(rp => ({
      ...rp.problem,
      order:     rp.order,
      isSolved:  progress!.completedProblemIds.includes(rp.problem.id),
      isCurrent: rp.order === progress!.currentOrder
    }))

    return {
      roadmap:     { id: roadmap.id, name: roadmap.name, type: roadmap.type },
      progress:    {
        currentOrder:      progress.currentOrder,
        completedCount:    progress.completedProblemIds.length,
        totalCount:        roadmap.problems.length,
        percentage:        Math.round(
          (progress.completedProblemIds.length / roadmap.problems.length) * 100
        ),
        isCompleted: progress.isCompleted
      },
      problems
    }
  },

  async getNextProblem(userId: string, roadmapId: string) {
    const progress = await prisma.userRoadmapProgress.findUnique({
      where: { userId_roadmapId: { userId, roadmapId } }
    })

    if (!progress) throw createError('Start this roadmap first', 400)

    const nextRoadmapProblem = await prisma.roadmapProblem.findFirst({
      where: {
        roadmapId,
        order:   { gte: progress.currentOrder },
        problem: { attempts: { none: { userId, status: 'SOLVED' } } }
      },
      include: {
        problem: {
          select: {
            id: true, title: true, difficulty: true,
            topic: true, leetcodeSlug: true,
            hintPattern: true
          }
        }
      },
      orderBy: { order: 'asc' }
    })

    if (!nextRoadmapProblem) {
      return { message: 'Roadmap completed! 🎉', problem: null }
    }

    return { problem: nextRoadmapProblem.problem, order: nextRoadmapProblem.order }
  },

  async markRoadmapProblemSolved(userId: string, roadmapId: string, problemId: string) {
    const progress = await prisma.userRoadmapProgress.findUnique({
      where: { userId_roadmapId: { userId, roadmapId } }
    })

    if (!progress) throw createError('Start this roadmap first', 400)

    const roadmapProblem = await prisma.roadmapProblem.findFirst({
      where: { roadmapId, problemId }
    })

    if (!roadmapProblem) throw createError('Problem not in this roadmap', 404)

    const updatedIds = [...new Set([...progress.completedProblemIds, problemId])]

    const totalProblems = await prisma.roadmapProblem.count({ where: { roadmapId } })
    const isCompleted   = updatedIds.length >= totalProblems

    await prisma.userRoadmapProgress.update({
      where: { userId_roadmapId: { userId, roadmapId } },
      data: {
        completedProblemIds: updatedIds,
        currentOrder:        roadmapProblem.order + 1,
        isCompleted,
        completedAt:         isCompleted ? new Date() : null
      }
    })

    return { completedCount: updatedIds.length, totalProblems, isCompleted }
  }
}