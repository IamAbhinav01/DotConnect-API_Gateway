import cors from 'cors'
import express, { type Request, type Response } from 'express'
import cookieParser from 'cookie-parser'
import { SERVICES } from './utils/common/service_name.logger.utils.js'
import EnvConfiguration from './config/env.config.js'
import { getLogger } from './config/logger.config.js'
import { connectToDB } from './config/db.config.js'
import { errorHandler } from './middleware/error.middleware.js'
import apiRouter from './routes/index.js'
import { emailWorker } from './workers/email.workers.js'
import bullRouter from './routes/admin/index.js'

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use('/admin', bullRouter)
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true, // Allows httpOnly auth cookie
  })
)
app.use('/api', apiRouter)

app.get('/ping', (req: Request, res: Response) => {
  return res.status(200).json({ message: 'Hello Pong!' })
})

app.use(errorHandler)

await connectToDB()
await emailWorker.waitUntilReady()
app.listen(EnvConfiguration.PORT, () => {
  getLogger(SERVICES.MAIN).info(
    `Server listening on port ${EnvConfiguration.PORT}`
  )
})
