import { Redis } from 'ioredis'
import EnvConfiguration from './env.config.js'

export const bullConnection = new Redis({
  host: EnvConfiguration.REDIS_HOST,
  port: Number(EnvConfiguration.REDIS_PORT),
  maxRetriesPerRequest: null,
})
