import { getLogger } from '../config/logger.config.js'
import emailQueue from '../queues/email.queue.js'
import type { EmailPayload } from '../schema/bull.schema.js'

const logger = getLogger('producer')

export const enqueueWorkspaceWelcomeEmail = async (payload: EmailPayload) => {
  await emailQueue.add('workspaceWelcomeJob', payload, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  })
  logger.info('successfully added a job to the emailQueue queue')
}
