import express from 'express'
import { requireAdmin, verifyJWT } from '../../middleware/auth.middleware.js'
import { boardAdapter } from '../../config/bullBoard.config.js'

const bullRouter = express.Router()

bullRouter.use('/queues', verifyJWT, requireAdmin, boardAdapter.getRouter())

export default bullRouter
