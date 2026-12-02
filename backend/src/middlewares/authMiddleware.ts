import { NextFunction, Request, Response } from 'express';
import {
  AUTH_COOKIE_NAME,
  AuthTokenPayload,
  verifyAuthToken,
} from '../models/authModel';
import { AppError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
  }

  req.auth = verifyAuthToken(token);
  return next();
}
