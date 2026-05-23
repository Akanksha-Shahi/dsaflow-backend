import { Router } from 'express'
import { problemsController } from './problems.controller'
import { authGuard } from '../../middlewares/authGuard'

const router = Router()

router.get('/',                     authGuard, problemsController.getAll)
router.get('/topic/:topic',         authGuard, problemsController.getByTopic)
router.get('/:id',                  authGuard, problemsController.getById)
router.get('/:id/hints',            authGuard, problemsController.getHint)
router.post('/:id/solve',           authGuard, problemsController.markSolved)

export default router