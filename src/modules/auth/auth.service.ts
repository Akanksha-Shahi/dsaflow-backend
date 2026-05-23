import { prisma } from '../../lib/prisma'

interface ClerkUserData {
  clerkId: string
  email: string
  username: string
}

export const authService = {

  // Called when Clerk fires user.created webhook
  async createUser(data: ClerkUserData) {
    const existing = await prisma.user.findUnique({
      where: { clerkId: data.clerkId }
    })

    if (existing) return existing

    const user = await prisma.user.create({
      data: {
        clerkId:  data.clerkId,
        email:    data.email,
        username: data.username,
        xp:       0,
        level:    1,
        currentStreak: 0,
        longestStreak: 0
      }
    })

    console.log(`✅ New user created: ${user.username}`)
    return user
  },

  // Called when Clerk fires user.updated webhook
  async updateUser(clerkId: string, data: Partial<ClerkUserData>) {
    const user = await prisma.user.update({
      where: { clerkId },
      data: {
        ...(data.email    && { email:    data.email }),
        ...(data.username && { username: data.username })
      }
    })

    console.log(`✅ User updated: ${user.username}`)
    return user
  },

  // Find user by clerkId — used by authGuard
  async getUserByClerkId(clerkId: string) {
    return await prisma.user.findUnique({
      where: { clerkId }
    })
  }
}