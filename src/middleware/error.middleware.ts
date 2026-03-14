import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { BadRequestError, UnauthorizedError, NotFoundError } from '../config/errors';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: err.issues[0].message, status: 400 });
    return;
  }

  if (err instanceof BadRequestError) {
    res.status(400).json({ error: err.message, status: 400 });
    return;
  }

  if (err instanceof UnauthorizedError) {
    res.status(401).json({ error: err.message, status: 401 });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ error: err.message, status: 404 });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', status: 500 });
}
