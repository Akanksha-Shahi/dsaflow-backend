import { openai } from '../../lib/openai'
import { prisma } from '../../lib/prisma'
import { createError } from '../../middlewares/errorHandler'

export const aiService = {

  async getRecommendation(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { level: true, id: true }
    })
    if (!user) throw createError('User not found', 404)

    // Build context
    const attempts = await prisma.userProblemAttempt.findMany({
      where: { userId },
      include: { problem: { select: { topic: true, difficulty: true } } }
    })

    const solvedByTopic: Record<string, number> = {}
    const failedTopics:  string[] = []

    for (const attempt of attempts) {
      const topic = attempt.problem.topic
      if (attempt.status === 'SOLVED') {
        solvedByTopic[topic] = (solvedByTopic[topic] || 0) + 1
      } else {
        failedTopics.push(topic)
      }
    }

    const context = {
      level:        user.level,
      solvedByTopic,
      weakTopics:   failedTopics.slice(-5),
      totalSolved:  attempts.filter(a => a.status === 'SOLVED').length
    }

    try {
      const response = await openai.chat.completions.create({
        model:      'gpt-4o',
        max_tokens: 200,
        messages: [
          {
            role: 'system',
            content: `You are a DSA coach. Respond ONLY with valid JSON, no markdown.
              JSON format: { "topic": "TOPIC_NAME", "difficulty": "EASY|MEDIUM|HARD", "reason": "short reason" }
              Valid topics: SORTING, ARRAY, BINARY_SEARCH, STRINGS, LINKED_LIST, RECURSION,
              BIT_MANIPULATION, STACK_AND_QUEUE, SLIDING_WINDOW_TWO_POINTER, HEAP,
              GREEDY, BINARY_TREE, BINARY_SEARCH_TREE, GRAPH, DP, TRIES`
          },
          {
            role: 'user',
            content: `Student profile: ${JSON.stringify(context)}. 
              Recommend the next topic and difficulty to practice.`
          }
        ]
      })

      const text   = response.choices[0]?.message?.content || ''
      const parsed = JSON.parse(text)

      // Find a matching problem
      const problem = await prisma.problem.findFirst({
        where: {
          topic:      parsed.topic,
          difficulty: parsed.difficulty,
          attempts:   { none: { userId, status: 'SOLVED' } }
        }
      })

      return {
        topic:      parsed.topic,
        difficulty: parsed.difficulty,
        reason:     parsed.reason,
        problem:    problem || null
      }

    } catch {
      // Fallback: rule-based recommendation
      const leastPracticed = Object.entries(solvedByTopic)
        .sort(([, a], [, b]) => a - b)[0]?.[0] || 'ARRAY'

      const problem = await prisma.problem.findFirst({
        where: {
          topic:    leastPracticed as any,
          attempts: { none: { userId, status: 'SOLVED' } }
        }
      })

      return {
        topic:      leastPracticed,
        difficulty: 'MEDIUM',
        reason:     'Practice your least solved topic',
        problem:    problem || null
      }
    }
  },

  async getFollowUp(userId: string, problemId: string) {
    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      select: { topic: true, difficulty: true, title: true }
    })
    if (!problem) throw createError('Problem not found', 404)

    // Find an easier problem on same topic
    const difficulties: Record<string, string> = {
      HARD:   'MEDIUM',
      MEDIUM: 'EASY',
      EASY:   'EASY'
    }

    const easierDifficulty = difficulties[problem.difficulty]

    const followUp = await prisma.problem.findFirst({
      where: {
        topic:      problem.topic,
        difficulty: easierDifficulty as any,
        id:         { not: problemId },
        attempts:   { none: { userId, status: 'SOLVED' } }
      }
    })

    return {
      originalProblem: problem,
      followUpProblem: followUp,
      message: followUp
        ? `Try this easier ${problem.topic} problem first`
        : 'Keep practicing — you\'ll get it!'
    }
  }
}