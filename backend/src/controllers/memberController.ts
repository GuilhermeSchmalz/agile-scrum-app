import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AppError } from '../middlewares/errorHandler';
import {
  MemberModel,
  createMemberSchema,
  updateMemberSchema,
} from '../models/memberModel';
import { HttpView } from '../views/httpView';
import { MemberView } from '../views/memberView';

const uuidSchema = z.string().uuid('Identificador inválido');

export const MemberController = {
  async list(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const includeInactive = req.query.includeInactive === 'true';

    const { workspace, members } = await MemberModel.listWorkspaceMembers(
      req.auth.userId,
      workspaceId,
      includeInactive,
    );

    return HttpView.ok(res, MemberView.list(members, workspace));
  },

  async create(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const input = createMemberSchema.parse(req.body);

    const { workspace, member } = await MemberModel.createMember(
      req.auth.userId,
      workspaceId,
      input,
    );

    return HttpView.created(res, MemberView.item(member, workspace));
  },

  async update(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const memberId = uuidSchema.parse(req.params.memberId);
    const input = updateMemberSchema.parse(req.body);

    const { workspace, member } = await MemberModel.updateMember(
      req.auth.userId,
      workspaceId,
      memberId,
      input,
    );

    return HttpView.ok(res, MemberView.item(member, workspace));
  },
};
