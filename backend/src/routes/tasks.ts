import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { updateTaskHandler, deleteTaskHandler } from '../controllers/tasks.controller';

const router = Router();

router.use(requireAuth);

router.patch('/:id', updateTaskHandler);
router.delete('/:id', deleteTaskHandler);

export default router;
