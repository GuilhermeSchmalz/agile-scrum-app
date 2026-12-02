import { z } from 'zod';
import { prisma } from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { BaselineModel } from './baselineModel';

export const createMemberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome do membro deve ter pelo menos 2 caracteres')
    .max(120, 'O nome do membro deve ter no máximo 120 caracteres'),
  roleTitle: z
    .string()
    .trim()
    .min(2, 'O papel/especialidade deve ter pelo menos 2 caracteres')
    .max(80, 'O papel/especialidade deve ter no máximo 80 caracteres'),
  defaultHoursPerDay: z
    .number()
    .min(1, 'Jornada diária mínima é 1 hora')
    .max(16, 'Jornada diária máxima é 16 horas')
    .default(8),
  defaultFocusFactor: z
    .number()
    .min(0.1, 'Coeficiente de foco mínimo é 0.10 (10%)')
    .max(1.0, 'Coeficiente de foco máximo é 1.00 (100%)')
    .nullable()
    .optional(),
});

export const updateMemberSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  roleTitle: z.string().trim().min(2).max(80).optional(),
  defaultHoursPerDay: z.number().min(1).max(16).optional(),
  defaultFocusFactor: z.number().min(0.1).max(1.0).nullable().optional(),
  isActive: z.boolean().optional(),
});

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

export const MemberModel = {
  async listWorkspaceMembers(
    userId: string,
    workspaceId: string,
    includeInactive: boolean,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [workspace, members] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } }),
      prisma.teamMember.findMany({
        where: {
          workspaceId,
          ...(includeInactive ? {} : { isActive: true }),
        },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      }),
    ]);

    return { workspace, members };
  },

  async createMember(
    userId: string,
    workspaceId: string,
    input: CreateMemberInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [workspace, member] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } }),
      prisma.teamMember.create({
        data: {
          workspaceId,
          name: input.name,
          roleTitle: input.roleTitle,
          defaultHoursPerDay: input.defaultHoursPerDay,
          defaultFocusFactor: input.defaultFocusFactor ?? null,
        },
      }),
    ]);

    return { workspace, member };
  },

  async updateMember(
    userId: string,
    workspaceId: string,
    memberId: string,
    input: UpdateMemberInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.teamMember.findFirst({
      where: { id: memberId, workspaceId },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado');
    }

    const [workspace, member] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } }),
      prisma.teamMember.update({
        where: { id: memberId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.roleTitle !== undefined ? { roleTitle: input.roleTitle } : {}),
          ...(input.defaultHoursPerDay !== undefined
            ? { defaultHoursPerDay: input.defaultHoursPerDay }
            : {}),
          ...(input.defaultFocusFactor !== undefined
            ? { defaultFocusFactor: input.defaultFocusFactor }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
      }),
    ]);

    return { workspace, member };
  },
};
