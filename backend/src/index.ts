import { createApp } from './app';
import { config } from './config';
import { logger } from './logger';
import { pool } from './db';

const app = createApp();

const server = app.listen(config.port, () => {
  logger.info({ port: config.port, env: config.nodeEnv }, 'Server started');
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  server.close(async () => {
    await pool.end();
    logger.info('Server closed.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});
