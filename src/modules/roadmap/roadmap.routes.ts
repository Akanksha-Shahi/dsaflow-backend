import { Router } from 'express'
import { roadmapController } from './roadmap.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/',            authGuard, roadmapController.getAll)
router.get('/:id/progress',authGuard, roadmapController.getProgress)
router.get('/:id/next',    authGuard, roadmapController.getNext)

export default router