import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AppError } from '../middlewares/errorHandler';
import {
  BaselineModel,
  updateBaselineSchema,
} from '../models/baselineModel';
import { BaselineView } from '../views/baselineView';
import { HttpView } from '../views/httpView';

const workspaceIdParamSchema = z.string().uuid('workspaceId inválido');

export const BaselineController = {
  async get(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = workspaceIdParamSchema.parse(req.params.workspaceId);
    const workspace = await BaselineModel.getWorkspaceBaseline(
      req.auth.userId,
      workspaceId,
    );

    return HttpView.ok(res, BaselineView.detail(workspace));
  },

  async update(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = workspaceIdParamSchema.parse(req.params.workspaceId);
    const input = updateBaselineSchema.parse(req.body);
    const workspace = await BaselineModel.updateWorkspaceBaseline(
      req.auth.userId,
      workspaceId,
      input,
    );

    return HttpView.ok(res, BaselineView.detail(workspace));
  },

  async reset(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = workspaceIdParamSchema.parse(req.params.workspaceId);
    const workspace = await BaselineModel.resetWorkspaceBaseline(
      req.auth.userId,
      workspaceId,
    );

    return HttpView.ok(res, BaselineView.detail(workspace));
  },
};
