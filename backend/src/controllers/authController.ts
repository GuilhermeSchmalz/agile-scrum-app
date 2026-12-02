import { Request, Response } from 'express';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AppError } from '../middlewares/errorHandler';
import {
  AUTH_COOKIE_MAX_AGE_MS,
  AUTH_COOKIE_NAME,
  AuthModel,
  loginSchema,
  registerSchema,
  signAuthToken,
} from '../models/authModel';
import { AuthView } from '../views/authView';
import { HttpView } from '../views/httpView';

function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
    path: '/',
  });
}

export const AuthController = {
  async register(req: Request, res: Response) {
    const input = registerSchema.parse(req.body);
    const { user, memberships } =
      await AuthModel.registerUserWithDefaultWorkspace(input);

    const token = signAuthToken({ userId: user.id, email: user.email });
    setAuthCookie(res, token);

    return HttpView.created(res, AuthView.session(user, memberships));
  },

  async login(req: Request, res: Response) {
    const input = loginSchema.parse(req.body);
    const { user, memberships } = await AuthModel.authenticateUser(input);

    const token = signAuthToken({ userId: user.id, email: user.email });
    setAuthCookie(res, token);

    return HttpView.ok(res, AuthView.session(user, memberships));
  },

  async logout(_req: Request, res: Response) {
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
    });

    return HttpView.ok(res, { loggedOut: true });
  },

  async me(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const { user, memberships } = await AuthModel.getUserSessionById(
      req.auth.userId,
    );
    return HttpView.ok(res, AuthView.session(user, memberships));
  },
};
