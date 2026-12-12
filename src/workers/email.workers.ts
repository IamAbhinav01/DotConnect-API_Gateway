import { Job, Worker } from 'bullmq'
import { type EmailPayload } from '../schema/bull.schema.js'
import { EmailWorkerError } from '../utils/errors/application.error.js'
import { User } from '../schema/mongoose.schema.js'
import { getLogger } from '../config/logger.config.js'
import transporter from '../config/nodemailer.config.js'
import EnvConfiguration from '../config/env.config.js'
import { buildWorkspaceWelcomeEmail } from '../utils/mails/mail.util.js'
import { bullConnection } from '../config/bull.config.js'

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
      const username: string = email.split('@')[0] || 'there'
      const workspaceName = job.data.workspaceName
      const workspaceUrl = job.data.slug

      const { subject, text, html } = buildWorkspaceWelcomeEmail({
        username,
        workspaceName,
        workspaceUrl,
      })

      await transporter.sendMail({
        from: EnvConfiguration.SMTP_USER,
        to: email,
        subject: subject,
        text: text,
        html: html,
      })
    } catch (err) {
      throw new EmailWorkerError(
        `Error occured while working on the workspaceWelcomeJob : ${err}`
      )
    }
  },
  { connection: bullConnection }
)
