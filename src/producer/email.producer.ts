import { getLogger } from '../config/logger.config.js'
import emailQueue from '../queues/email.queue.js'
import type { EmailPayload } from '../schema/bull.schema.js'

const logger = getLogger('producer')

module.exports = async (payload: EmailPayload) => {
  await emailQueue.add('workspaceWelcomeJob', payload)
  logger.info('successfully added a job to the emailQueue queue')
}
