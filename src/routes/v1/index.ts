import express, { type Request, type Response } from 'express'
import userRoutes from './user.routes.js'
import { verifyJWT } from '../../middleware/auth.middleware.js'
import { GenerateInternalToken } from '../../utils/jwt/jwt.utils.js'
import {
  createProxyMiddleware,
  fixRequestBody,
  responseInterceptor,
} from 'http-proxy-middleware'
import { ResolveEmailUser } from '../../middleware/workspace.middleware.js'
import { IdempotencyMiddleware } from '../../middleware/idempotency.middleware.js'
import EnvConfiguration from '../../config/env.config.js'
import { enqueueWorkspaceWelcomeEmail } from '../../producer/email.producer.js'
import { getLogger } from '../../config/logger.config.js'
import type { EmailPayload } from '../../schema/bull.schema.js'
import { Emitter } from '@socket.io/redis-emitter'
import redis from '../../config/redis.config.js'

const v1Router = express.Router()
const logger = getLogger('proxy')
const backendTarget =
  EnvConfiguration.BACKEND_GO_SERVICE || 'http://localhost:4000'

const enqueueWelcomeEmail = (payload: EmailPayload) => {
  void enqueueWorkspaceWelcomeEmail(payload).catch((error: unknown) => {
    logger.error('Failed to enqueue workspace welcome email', {
      error,
      userId: payload.userId,
      slug: payload.slug,
    })
  })
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

v1Router.use('/users', userRoutes)

// Invite & direct routes — only need JWT auth, no email resolution
const inviteProxy = createProxyMiddleware({
  target: backendTarget,
  changeOrigin: true,
  on: {
    proxyReq: (proxyReq, req: Request, res: Response) => {
      const { userId, role } = res.locals
      const identityToken = GenerateInternalToken(userId, role)
      proxyReq.setHeader('Authorization', `Bearer ${identityToken}`)
      const body = (req as express.Request).body
      if (body && Object.keys(body).length > 0) {
        fixRequestBody(proxyReq, req as express.Request)
      }
    },
  },
})

// Routes that need email→userId resolution (member add/promote/demote/remove)
const memberResolutionProxy = createProxyMiddleware({
  target: backendTarget,
  changeOrigin: true,
  on: {
    proxyReq: (proxyReq, req: Request, res: Response) => {
      const { userId, role } = res.locals
      const identityToken = GenerateInternalToken(userId, role)
      proxyReq.setHeader('Authorization', `Bearer ${identityToken}`)
      fixRequestBody(proxyReq, req as express.Request) // Sends the new { userId, role } body
    },
    proxyRes: (proxyRes, req: Request) => {
      if (
        !req.path.endsWith('/addMember') ||
        proxyRes.statusCode === undefined ||
        proxyRes.statusCode < 200 ||
        proxyRes.statusCode >= 300
      ) {
        return
      }

      const { userId } = req.body ?? {}
      const slug = req.params.slug
      if (typeof userId !== 'string' || typeof slug !== 'string') {
        logger.warn(
          'Skipping welcome email: addMember request is missing userId or slug'
        )
        return
      }

      enqueueWelcomeEmail({ userId, workspaceName: slug, slug })
    },
  },
})

const approvalProxy = createProxyMiddleware({
  target: backendTarget,
  changeOrigin: true,
  selfHandleResponse: true,
  on: {
    proxyReq: (proxyReq, req: Request, res: Response) => {
      const { userId, role } = res.locals
      const identityToken = GenerateInternalToken(userId, role)
      proxyReq.setHeader('Authorization', `Bearer ${identityToken}`)
      const body = (req as express.Request).body
      if (body && Object.keys(body).length > 0) {
        fixRequestBody(proxyReq, req as express.Request)
      }
    },
    proxyRes: responseInterceptor<Request, Response>(
      async (responseBuffer, proxyRes) => {
        if (
          proxyRes.statusCode === undefined ||
          proxyRes.statusCode < 200 ||
          proxyRes.statusCode >= 300
        ) {
          return responseBuffer
        }

        try {
          const response: unknown = JSON.parse(responseBuffer.toString('utf8'))
          const data = isRecord(response) ? response.data : undefined
          if (
            !isRecord(data) ||
            typeof data.userId !== 'string' ||
            typeof data.workspaceName !== 'string' ||
            typeof data.slug !== 'string'
          ) {
            logger.warn(
              'Skipping welcome email: approve response is missing member or workspace details'
            )
            return responseBuffer
          }

          enqueueWelcomeEmail({
            userId: data.userId,
            workspaceName: data.workspaceName,
            slug: data.slug,
          })
        } catch (error) {
          logger.error(
            'Failed to read successful approve response for welcome email',
            {
              error,
            }
          )
        }

        return responseBuffer
      }
    ),
  },
})

const ioEmitter = new Emitter(redis)

const messageProxy = createProxyMiddleware({
  target: backendTarget,
  changeOrigin: true,
  selfHandleResponse: true,
  on: {
    proxyReq: (proxyReq, req: Request, res: Response) => {
      const { userId, role } = res.locals
      const identityToken = GenerateInternalToken(userId, role)
      proxyReq.setHeader('Authorization', `Bearer ${identityToken}`)
      const body = (req as express.Request).body
      if (body && Object.keys(body).length > 0) {
        fixRequestBody(proxyReq, req as express.Request)
      }
    },
    proxyRes: responseInterceptor<Request, Response>(
      async (responseBuffer, proxyRes, req) => {
        if (
          proxyRes.statusCode === undefined ||
          proxyRes.statusCode < 200 ||
          proxyRes.statusCode >= 300
        ) {
          return responseBuffer
        }

        try {
          const parsed: unknown = JSON.parse(responseBuffer.toString('utf8'))
          const data = isRecord(parsed) ? parsed.data : undefined
          const { channelId, messageId } = (req as express.Request).params

          if (
            req.method === 'POST' &&
            isRecord(data) &&
            typeof data.channelId === 'string'
          ) {
            ioEmitter.to(`channel:${data.channelId}`).emit('message:new', data)
          } else if (
            req.method === 'PATCH' &&
            isRecord(data) &&
            typeof data.channelId === 'string'
          ) {
            ioEmitter
              .to(`channel:${data.channelId}`)
              .emit('message:updated', data)
          } else if (req.method === 'DELETE' && channelId && messageId) {
            ioEmitter.to(`channel:${channelId}`).emit('message:deleted', {
              channelId,
              messageId,
            })
          }
        } catch {
          // ignore non-JSON
        }

        return responseBuffer
      }
    ),
  },
})

v1Router.post(
  [
    '/workspace/:slug/members',
    '/workspace/:slug/addMember',
    '/workspace/:slug/members/promote',
    '/workspace/:slug/members/demote',
    '/workspace/:slug/removeMember',
    '/workspace/:slug/channels/:channelId/member',
    '/workspace/:slug/channels/:channelId/removeMember',
  ],
  verifyJWT,
  ResolveEmailUser,
  memberResolutionProxy
)

v1Router.delete(
  [
    '/workspace/:slug/removeMember',
    '/workspace/:slug/channels/:channelId/member',
    '/workspace/:slug/channels/:channelId/removeMember',
  ],
  verifyJWT,
  ResolveEmailUser,
  memberResolutionProxy
)

v1Router.delete('/workspace/:slug/removeWorkspace', verifyJWT, inviteProxy)
v1Router.post('/workspace/:slug/removeWorkspace', verifyJWT, inviteProxy)
v1Router.post('/workspace/:slug/update', verifyJWT, inviteProxy)

v1Router.post('/workspace/:slug/invites', verifyJWT, inviteProxy)
v1Router.get('/workspace/:slug/invites', verifyJWT, inviteProxy)
v1Router.post('/workspace/:slug/join-requests', verifyJWT, inviteProxy)
v1Router.get('/workspace/:slug/join-requests', verifyJWT, inviteProxy)
v1Router.post(
  '/workspace/:slug/join-requests/:requestId/approve',
  verifyJWT,
  approvalProxy
)
v1Router.post(
  '/workspace/:slug/join-requests/:requestId/reject',
  verifyJWT,
  inviteProxy
)
v1Router.post(
  '/workspace/:slug/request/:requestId/approve',
  verifyJWT,
  approvalProxy
)
v1Router.post(
  '/workspace/:slug/request/:requestId/reject',
  verifyJWT,
  inviteProxy
)
v1Router.post(
  '/workspace/:slug/channels',
  verifyJWT,
  IdempotencyMiddleware,
  inviteProxy
)
v1Router.post(
  '/workspace/:slug/channels/:channelId/join',
  verifyJWT,
  inviteProxy
)
v1Router.post(
  '/workspace/:slug/channels/:channelId/messages',
  verifyJWT,
  IdempotencyMiddleware,
  inviteProxy
)
v1Router.post(
  '/workspace/:slug/channels/:channelId/messages',
  verifyJWT,
  IdempotencyMiddleware,
  messageProxy
)
v1Router.patch(
  '/workspace/:slug/channels/:channelId/messages/:messageId',
  verifyJWT,
  messageProxy
)
v1Router.delete(
  '/workspace/:slug/channels/:channelId/messages/:messageId',
  verifyJWT,
  messageProxy
)
v1Router.post('/channel', verifyJWT, IdempotencyMiddleware, inviteProxy)
v1Router.get('/workspace/invite/:code', verifyJWT, inviteProxy)
v1Router.get('/workspace/invites/:code', verifyJWT, inviteProxy)
v1Router.post('/workspace/invite/:code/request', verifyJWT, inviteProxy)
v1Router.post('/workspace/invites/:code/request', verifyJWT, inviteProxy)
v1Router.get('/workspace/:slug/request', verifyJWT, inviteProxy)

v1Router.use(
  '/workspace',
  verifyJWT,
  createProxyMiddleware({
    target: backendTarget,
    changeOrigin: true,
    on: {
      proxyReq: (proxyReq, req: Request, res: Response) => {
        const { userId, role } = res.locals
        // Mint identity token and inject as Bearer header for Go
        const identityToken = GenerateInternalToken(userId, role)
        proxyReq.setHeader('Authorization', `Bearer ${identityToken}`)
        fixRequestBody(proxyReq, req as express.Request)
      },
    },
  })
)

export default v1Router
