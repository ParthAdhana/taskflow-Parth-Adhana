import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  listProjects,
  getProject,
  createProjectHandler,
  updateProjectHandler,
  deleteProjectHandler,
  listMembers,
} from '../controllers/projects.controller';
import { listTasks, createTaskHandler } from '../controllers/tasks.controller';

const router = Router();

router.use(requireAuth);

router.get('/', listProjects);
router.post('/', createProjectHandler);
router.get('/:id', getProject);
router.patch('/:id', updateProjectHandler);
router.delete('/:id', deleteProjectHandler);

// Members
router.get('/:id/members', listMembers);

// Tasks under projects
router.get('/:id/tasks', listTasks);
router.post('/:id/tasks', createTaskHandler);

export default router;
