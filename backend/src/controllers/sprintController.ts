import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AppError } from '../middlewares/errorHandler';
import {
  SprintModel,
  createSprintSchema,
  startSprintSchema,
  updateSprintSchema,
  upsertSprintMemberCapacitySchema,
} from '../models/sprintModel';
import { HttpView } from '../views/httpView';
import { SprintView } from '../views/sprintView';

const uuidSchema = z.string().uuid('Identificador inválido');

export const SprintController = {
  async list(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprints = await SprintModel.listWorkspaceSprints(
      req.auth.userId,
      workspaceId,
    );

    return HttpView.ok(res, SprintView.list(sprints));
  },

  async create(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const input = createSprintSchema.parse(req.body);
    const sprint = await SprintModel.createSprintWithActiveMembers(
      req.auth.userId,
      workspaceId,
      input,
    );

    return HttpView.created(res, SprintView.summary(sprint));
  },

  async update(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const input = updateSprintSchema.parse(req.body);

    const sprint = await SprintModel.updateSprint(
      req.auth.userId,
      workspaceId,
      sprintId,
      input,
    );

    return HttpView.ok(res, SprintView.summary(sprint));
  },

  async getCapacity(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);

    const { workspace, sprint, unallocatedActiveMembers } =
      await SprintModel.getSprintCapacityDetail(
        req.auth.userId,
        workspaceId,
        sprintId,
      );

    return HttpView.ok(
      res,
      SprintView.capacityDetail(sprint, workspace, unallocatedActiveMembers),
    );
  },

  async upsertMemberCapacity(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const memberId = uuidSchema.parse(req.params.memberId);
    const input = upsertSprintMemberCapacitySchema.parse(req.body);

    const { workspace, sprint, unallocatedActiveMembers } =
      await SprintModel.upsertSprintMemberCapacity(
        req.auth.userId,
        workspaceId,
        sprintId,
        memberId,
        input,
      );

    return HttpView.ok(
      res,
      SprintView.capacityDetail(sprint, workspace, unallocatedActiveMembers),
    );
  },

  async removeMemberCapacity(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const memberId = uuidSchema.parse(req.params.memberId);

    const { workspace, sprint, unallocatedActiveMembers } =
      await SprintModel.removeSprintMemberCapacity(
        req.auth.userId,
        workspaceId,
        sprintId,
        memberId,
      );

    return HttpView.ok(
      res,
      SprintView.capacityDetail(sprint, workspace, unallocatedActiveMembers),
    );
  },

  async getPlanning(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);

    const { workspace, sprint, backlogTasks, sprintTasks } =
      await SprintModel.getSprintPlanningBoard(
        req.auth.userId,
        workspaceId,
        sprintId,
      );

    return HttpView.ok(
      res,
      SprintView.planningBoard(sprint, workspace, backlogTasks, sprintTasks),
    );
  },

  async start(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const sprintId = uuidSchema.parse(req.params.sprintId);
    const input = startSprintSchema.parse(req.body ?? {});

    const sprint = await SprintModel.startSprint(
      req.auth.userId,
      workspaceId,
      sprintId,
      input,
    );

    return HttpView.ok(res, SprintView.summary(sprint));
  },
};
