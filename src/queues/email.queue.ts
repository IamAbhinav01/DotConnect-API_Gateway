import { Queue } from 'bullmq'
import redis from '../config/redis.config.js'
import type { EmailPayload } from '../schema/bull.schema.js'

const emailQueue = new Queue<EmailPayload>('EmailQueue', { connection: redis })

export default emailQueue
