import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  getProjectsByUser,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../models/project.model';
import { getTasksByProject } from '../models/task.model';
import { AppError } from '../types/errors';
import { pool } from '../db';

const createSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
});

export async function listProjects(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const projects = await getProjectsByUser(req.user!.id);
    res.json({ projects });
  } catch (err) { next(err); }
}

export async function getProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) throw new AppError(404, 'not found');

    const tasks = await getTasksByProject(project.id, {});
    res.json({ ...project, tasks });
  } catch (err) { next(err); }
}

export async function createProjectHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = createSchema.safeParse(req.body);
    if (!body.success) {
      const fields: Record<string, string> = {};
      body.error.errors.forEach((e) => { fields[e.path.join('.')] = e.message; });
      throw new AppError(400, 'validation failed', fields);
    }

    const project = await createProject({ ...body.data, ownerId: req.user!.id });
    res.status(201).json(project);
  } catch (err) { next(err); }
}

export async function updateProjectHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) throw new AppError(404, 'not found');
    if (project.owner_id !== req.user!.id) throw new AppError(403, 'forbidden');

    const body = updateSchema.safeParse(req.body);
    if (!body.success) {
      const fields: Record<string, string> = {};
      body.error.errors.forEach((e) => { fields[e.path.join('.')] = e.message; });
      throw new AppError(400, 'validation failed', fields);
    }

    const updated = await updateProject(req.params.id, body.data);
    res.json(updated);
  } catch (err) { next(err); }
}

export async function deleteProjectHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) throw new AppError(404, 'not found');
    if (project.owner_id !== req.user!.id) throw new AppError(403, 'forbidden');

    await deleteProject(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
}

export async function listMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await getProjectById(req.params.id);
    if (!project) throw new AppError(404, 'not found');

    // Return all registered users as potential assignees (MVP: small team assumption)
    const result = await pool.query<{ id: string; name: string; email: string }>(
      'SELECT id, name, email FROM users ORDER BY name ASC'
    );
    res.json({ members: result.rows });
  } catch (err) { next(err); }
}
