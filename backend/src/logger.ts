import pino from 'pino';
import { config } from './config';

export const logger = pino(
  config.nodeEnv === 'production'
    ? { level: 'info' }
    : {
        level: 'debug',
        transport: {
          target: 'pino-pretty',
          options: { colorize: true },
        },
      }
);
