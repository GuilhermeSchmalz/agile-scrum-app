import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpView } from '../views/httpView';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof ZodError) {
    return HttpView.error(
      res,
      400,
      'VALIDATION_ERROR',
      'Dados de entrada inválidos',
      err.flatten(),
    );
  }

  if (err instanceof AppError) {
    return HttpView.error(res, err.statusCode, err.code, err.message, err.details);
  }

  console.error('[UnhandledError]', err);
  return HttpView.error(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    'Erro interno inesperado no servidor',
  );
}
