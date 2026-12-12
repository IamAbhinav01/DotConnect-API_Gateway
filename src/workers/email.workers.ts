import { Job, Worker } from 'bullmq'
import { type EmailPayload } from '../schema/bull.schema.js'
import { EmailWorkerError } from '../utils/errors/application.error.js'

export const emailWorker = new Worker<EmailPayload>(
  'EmailQueue',
  async (job: Job) => {
    try {
      if (job.name != 'workspaceWelcomeJob') {
        return new EmailWorkerError(
          'Invalid Job had been consumed by the worker'
        )
      }
      if (!job.data.email) {
        //i have to fetch from Users db
      }
    } catch (err) {
      throw new EmailWorkerError(
        `Error occured while working on the workspaceWelcomeJob : ${err}`
      )
    }
  }
)
