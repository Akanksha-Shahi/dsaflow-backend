import { Router } from 'express'
import { leaderboardController } from './leaderboard.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/global',  authGuard, leaderboardController.getGlobal)
router.get('/college', authGuard, leaderboardController.getCollege)
router.get('/friends', authGuard, leaderboardController.getFriends)
router.get('/my-rank', authGuard, leaderboardController.getMyRank)

export default router