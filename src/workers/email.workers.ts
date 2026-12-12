import { Job, Worker } from 'bullmq'
import { type EmailPayload } from '../schema/bull.schema.js'
import { EmailWorkerError } from '../utils/errors/application.error.js'
import { User } from '../schema/mongoose.schema.js'
import { getLogger } from '../config/logger.config.js'

const logger = getLogger('worker')

export const emailWorker = new Worker<EmailPayload>(
  'EmailQueue',
  async (job: Job<EmailPayload>) => {
    try {
      if (job.name != 'workspaceWelcomeJob') {
        throw new EmailWorkerError(
          'Invalid Job had been consumed by the worker'
        )
      }
      let email = job.data.email
      if (!email) {
        //i have to fetch from Users db
        const user = await User.findById(job.data.userId)
          .select('email') // this is sfor projection i need only 2 coloumsnd from mongo documents.
          .lean() // returna a plain js Object
        if (!user?.email) {
          throw new EmailWorkerError('user not found or has no email')
        }
        logger.info('Fetched the user email from the job')
        email = user.email
      }
      const username = email.split('@')[0]
    } catch (err) {
      throw new EmailWorkerError(
        `Error occured while working on the workspaceWelcomeJob : ${err}`
      )
    }
  }
)
