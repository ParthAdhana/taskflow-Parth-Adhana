import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { findUserByEmail, createUser } from '../models/user.model';
import { AppError } from '../types/errors';
import { config } from '../config';

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

function makeToken(userId: string, email: string): string {
  return jwt.sign({ user_id: userId, email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) {
      const fields: Record<string, string> = {};
      body.error.errors.forEach((e) => { fields[e.path.join('.')] = e.message; });
      throw new AppError(400, 'validation failed', fields);
    }

    const existing = await findUserByEmail(body.data.email);
    if (existing) throw new AppError(400, 'validation failed', { email: 'already in use' });

    const hashed = await bcrypt.hash(body.data.password, 12);
    const user = await createUser({ name: body.data.name, email: body.data.email, password: hashed });
    const token = makeToken(user.id, user.email);

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) {
      const fields: Record<string, string> = {};
      body.error.errors.forEach((e) => { fields[e.path.join('.')] = e.message; });
      throw new AppError(400, 'validation failed', fields);
    }

    const user = await findUserByEmail(body.data.email);
    if (!user) throw new AppError(401, 'invalid email or password');

    const match = await bcrypt.compare(body.data.password, user.password);
    if (!match) throw new AppError(401, 'invalid email or password');

    const token = makeToken(user.id, user.email);
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
    });
  } catch (err) {
    next(err);
  }
}
