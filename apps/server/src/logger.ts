import pino, { type Logger } from 'pino';
import { config } from './config.js';

export const logger: Logger = pino({
  level: config.LOG_LEVEL,
  base: {
    service: 'docollab-server',
    instance: config.INSTANCE_ID,
    env: config.NODE_ENV,
  },
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'token', 'password'],
    censor: '[redacted]',
  },
  ...(config.NODE_ENV === 'development'
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss.l',
            ignore: 'pid,hostname,env,service,instance',
          },
        },
      }
    : {}),
});
