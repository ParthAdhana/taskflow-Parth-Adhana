import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields: Record<string, string> = {};
      (result.error as ZodError).errors.forEach((e) => {
        const key = e.path.join('.');
        fields[key] = e.message;
      });
      res.status(400).json({ error: 'validation failed', fields });
      return;
    }
    req.body = result.data;
    next();
  };
}
