import nodemailer from 'nodemailer'
import EnvConfiguration from './env.config.js'

const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: EnvConfiguration.SMTP_USER,
    pass: EnvConfiguration.SMTP_PASS,
  },
})

// try {
//   const info = await transporter.sendMail({
//     from: 'xxx', // sender address
//     to: 'xxx', // list of recipients
//     subject: 'Hello', // subject line
//     text: 'Hello world?', // plain text body
//     html: '<b>Hello world?</b>', // HTML body
//   })

//   console.log('Message sent: %s', info.messageId)
//   // Preview URL is only available when using an Ethereal test account
//   console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info))
// } catch (err) {
//   console.error('Error while sending mail:', err)
// }

export default transporter
