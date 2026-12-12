import { Queue } from 'bullmq'
import type { EmailPayload } from '../schema/bull.schema.js'
import { bullConnection } from '../config/bull.config.js'

const emailQueue = new Queue<EmailPayload>('EmailQueue', {
  connection: bullConnection,
})

export default emailQueue
