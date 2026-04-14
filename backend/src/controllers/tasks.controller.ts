import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getProjectById } from '../models/project.model';
import {
  getTasksByProject,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} from '../models/task.model';
import { AppError } from '../types/errors';

const createSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  assignee_id: z.string().uuid().optional(),
  due_date: z.string().optional(),
});

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignee_id: z.string().uuid().nullable().optional(),
  due_date: z.string().nullable().optional(),
});

export async function listTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) throw new AppError(404, 'not found');

    const tasks = await getTasksByProject(req.params.id, {
      status: req.query.status as string | undefined,
      assignee: req.query.assignee as string | undefined,
    });
    res.json({ tasks });
  } catch (err) { next(err); }
}

export async function createTaskHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) throw new AppError(404, 'not found');

    const body = createSchema.safeParse(req.body);
    if (!body.success) {
      const fields: Record<string, string> = {};
      body.error.errors.forEach((e) => { fields[e.path.join('.')] = e.message; });
      throw new AppError(400, 'validation failed', fields);
    }

    const task = await createTask({
      title: body.data.title,
      description: body.data.description,
      priority: body.data.priority,
      projectId: req.params.id,
      assigneeId: body.data.assignee_id,
      dueDate: body.data.due_date,
    });
    res.status(201).json(task);
  } catch (err) { next(err); }
}

export async function updateTaskHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await getTaskById(req.params.id);
    if (!task) throw new AppError(404, 'not found');

    const body = updateSchema.safeParse(req.body);
    if (!body.success) {
      const fields: Record<string, string> = {};
      body.error.errors.forEach((e) => { fields[e.path.join('.')] = e.message; });
      throw new AppError(400, 'validation failed', fields);
    }

    const updated = await updateTask(req.params.id, body.data);
    res.json(updated);
  } catch (err) { next(err); }
}

export async function deleteTaskHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await getTaskById(req.params.id);
    if (!task) throw new AppError(404, 'not found');

    // Only project owner can delete
    const project = await getProjectById(task.project_id);
    if (!project) throw new AppError(404, 'not found');
    if (project.owner_id !== req.user!.id) throw new AppError(403, 'forbidden');

    await deleteTask(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
}
