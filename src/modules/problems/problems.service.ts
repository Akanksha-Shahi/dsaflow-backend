import { prisma } from '../../lib/prisma'
import { createError } from '../../middlewares/errorHandler'
import { Difficulty, Topic } from '@prisma/client'

export const problemsService = {

  async getAllProblems(filters: {
    topic?:      Topic
    difficulty?: Difficulty
    search?:     string
    page?:       number
    limit?:      number
  }) {
    const page  = filters.page  || 1
    const limit = filters.limit || 20
    const skip  = (page - 1) * limit

    const where: any = {}

    if (filters.topic)      where.topic      = filters.topic
    if (filters.difficulty) where.difficulty = filters.difficulty
    if (filters.search) {
      where.title = {
        contains: filters.search,
        mode: 'insensitive'
      }
    }

    const [problems, total] = await Promise.all([
      prisma.problem.findMany({
        where,
        skip,
        take: limit,
        select: {
          id:           true,
          title:        true,
          difficulty:   true,
          topic:        true,
          leetcodeSlug: true,
          gfgUrl:       true
        },
        orderBy: [
          { topic:      'asc' },
          { difficulty: 'asc' }
        ]
      }),
      prisma.problem.count({ where })
    ])

    return {
      problems,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    }
  },

  async getProblemById(id: string) {
    const problem = await prisma.problem.findUnique({
      where: { id },
      select: {
        id:           true,
        title:        true,
        difficulty:   true,
        topic:        true,
        leetcodeSlug: true,
        gfgUrl:       true,
        codeforcesId: true
      }
    })

    if (!problem) throw createError('Problem not found', 404)
    return problem
  },

  async getHint(problemId: string, level: number, userId: string) {
    if (level < 1 || level > 3) {
      throw createError('Hint level must be 1, 2, or 3', 400)
    }

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      select: {
        hintPattern:  true,
        hintApproach: true,
        hintOptimize: true
      }
    })

    if (!problem) throw createError('Problem not found', 404)

    // Map level to hint field
    const hints: Record<number, string> = {
      1: problem.hintPattern,
      2: problem.hintApproach,
      3: problem.hintOptimize
    }

    // Track hints used in attempt record
    await prisma.userProblemAttempt.upsert({
      where:  { userId_problemId: { userId, problemId } },
      create: {
        userId,
        problemId,
        status:     'ATTEMPTED',
        hintsUsed:  level,
        platform:   'MANUAL'
      },
      update: {
        hintsUsed: { set: Math.max(level, 0) }
      }
    })

    return {
      level,
      hint: hints[level],
      label: level === 1
        ? 'Pattern hint'
        : level === 2
        ? 'Approach hint'
        : 'Optimization hint'
    }
  },

  async getProblemsByTopic(topic: Topic) {
    const problems = await prisma.problem.findMany({
      where: { topic },
      select: {
        id:         true,
        title:      true,
        difficulty: true,
        topic:      true,
        leetcodeSlug: true
      },
      orderBy: { difficulty: 'asc' }
    })

    // Group by difficulty
    return {
      topic,
      easy:   problems.filter(p => p.difficulty === 'EASY'),
      medium: problems.filter(p => p.difficulty === 'MEDIUM'),
      hard:   problems.filter(p => p.difficulty === 'HARD'),
      total:  problems.length
    }
  },

  async markSolved(userId: string, problemId: string, platform: string, timeTaken?: number) {
    const problem = await prisma.problem.findUnique({ where: { id: problemId } })
    if (!problem) throw createError('Problem not found', 404)

    const attempt = await prisma.userProblemAttempt.upsert({
      where:  { userId_problemId: { userId, problemId } },
      create: {
        userId,
        problemId,
        status:    'SOLVED',
        platform:  platform as any,
        solvedAt:  new Date(),
        timeTaken: timeTaken || null
      },
      update: {
        status:    'SOLVED',
        solvedAt:  new Date(),
        timeTaken: timeTaken || null
      }
    })

    return attempt
  }
}