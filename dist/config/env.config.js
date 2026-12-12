import dotenv from 'dotenv';
dotenv.config();
const EnvConfiguration = {
    NODE_ENV: process.env.NODE_ENV,
    PORT: Number(process.env.PORT ?? 5000),
    LOG_LEVEL: process.env.LOG_LEVEL,
    MONGODB_URI: process.env.MONGODB_URI,
    SALT_SIZE: process.env.salt_size,
    TIMECOST: process.env.TimeCost,
    MEMORYCOST: process.env.MemoryCost,
    THREADS: process.env.Threads,
    KEYLENGTH: process.env.KeyLength,
    JWT_SECRET: process.env.JWT_SECRET,
    INTERNAL_SECRET: process.env.INTERNAL_SECRET,
    BACKEND_GO_SERVICE: process.env.BACKEND_GO_SERVICE,
    REDIS_HOST: process.env.REDIS_HOST,
    REDIS_PORT: process.env.REDIS_PORT,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
};
export default EnvConfiguration;
//# sourceMappingURL=env.config.js.map