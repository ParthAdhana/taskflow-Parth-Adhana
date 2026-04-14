import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import taskRoutes from './routes/tasks';
import { errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/auth', authRoutes);
  app.use('/projects', projectRoutes);
  app.use('/tasks', taskRoutes);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: 'not found' });
  });

  app.use(errorHandler);

  return app;
}
