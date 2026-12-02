import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AppError } from '../middlewares/errorHandler';
import {
  CeremonyModel,
  completeSprintSchema,
  createImpedimentSchema,
  createRetroCardSchema,
  updateImpedimentSchema,
  updateRetroCardSchema,
} from '../models/ceremonyModel';
import { CeremonyView } from '../views/ceremonyView';
import { HttpView } from '../views/httpView';
import { SprintView } from '../views/sprintView';

const uuidSchema = z.string().uuid('Identificador inválido');

export const CeremonyController = {
  async getDaily(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const data = await CeremonyModel.getDailyBoard(
      req.auth.userId,
      workspaceId,
      sprintId,
    );

    return HttpView.ok(res, CeremonyView.daily(data));
  },

  async createImpediment(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const input = createImpedimentSchema.parse(req.body);
    const impediment = await CeremonyModel.createImpediment(
      req.auth.userId,
      workspaceId,
      sprintId,
      input,
    );

    return HttpView.created(res, CeremonyView.impediment(impediment));
  },

  async updateImpediment(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const impedimentId = uuidSchema.parse(req.params.impedimentId);
    const input = updateImpedimentSchema.parse(req.body);

    const impediment = await CeremonyModel.updateImpediment(
      req.auth.userId,
      workspaceId,
      sprintId,
      impedimentId,
      input,
    );

    return HttpView.ok(res, CeremonyView.impediment(impediment));
  },

  async deleteImpediment(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const impedimentId = uuidSchema.parse(req.params.impedimentId);

    const result = await CeremonyModel.deleteImpediment(
      req.auth.userId,
      workspaceId,
      sprintId,
      impedimentId,
    );

    return HttpView.ok(res, result);
  },

  async getReview(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const data = await CeremonyModel.getReviewSummary(
      req.auth.userId,
      workspaceId,
      sprintId,
    );

    return HttpView.ok(res, CeremonyView.review(data));
  },

  async completeSprint(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const input = completeSprintSchema.parse(req.body ?? {});

    const result = await CeremonyModel.completeSprintWithCarryOver(
      req.auth.userId,
      workspaceId,
      sprintId,
      input,
    );

    return HttpView.ok(res, {
      sprint: SprintView.summary(result.sprint),
      movedPendingCount: result.movedPendingCount,
      carryOverDestination: result.carryOverDestination,
      targetSprintId: result.targetSprintId,
    });
  },

  async getRetrospective(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const data = await CeremonyModel.getRetrospectiveBoard(
      req.auth.userId,
      workspaceId,
      sprintId,
    );

    return HttpView.ok(res, CeremonyView.retrospective(data));
  },

  async createRetroCard(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const input = createRetroCardSchema.parse(req.body);
    const card = await CeremonyModel.createRetroCard(
      req.auth.userId,
      workspaceId,
      sprintId,
      input,
    );

    return HttpView.created(res, CeremonyView.retroCard(card));
  },

  async updateRetroCard(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const cardId = uuidSchema.parse(req.params.cardId);
    const input = updateRetroCardSchema.parse(req.body);
    const card = await CeremonyModel.updateRetroCard(
      req.auth.userId,
      workspaceId,
      cardId,
      input,
    );

    return HttpView.ok(res, CeremonyView.retroCard(card));
  },

  async deleteRetroCard(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const cardId = uuidSchema.parse(req.params.cardId);
    const result = await CeremonyModel.deleteRetroCard(
      req.auth.userId,
      workspaceId,
      cardId,
    );

    return HttpView.ok(res, result);
  },
};
