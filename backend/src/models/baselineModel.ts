import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import {
  DEFAULT_EFFORT_BASELINE,
  EffortBaselineEntry,
  calculateMemberCapacity,
  pointsToHours,
} from './capacityCalculator';

export const effortBaselineEntrySchema = z.object({
  storyPoints: z
    .number()
    .positive('Os Story Points devem ser maiores que zero')
    .max(999, 'Story Points excedem o limite máximo'),
  estimatedHours: z
    .number()
    .positive('As horas estimadas devem ser maiores que zero')
    .max(9999, 'Horas estimadas excedem o limite máximo'),
});

export const updateBaselineSchema = z
  .object({
    workspaceName: z.string().trim().min(2).max(120).optional(),
    defaultSprintDays: z
      .number()
      .int('Dias úteis da sprint deve ser um número inteiro')
      .min(1, 'A sprint deve ter pelo menos 1 dia útil')
      .max(30, 'A sprint deve ter no máximo 30 dias úteis'),
    defaultHoursPerDay: z
      .number()
      .min(1, 'Jornada diária mínima é 1 hora')
      .max(16, 'Jornada diária máxima é 16 horas'),
    defaultFocusFactor: z
      .number()
      .min(0.1, 'Coeficiente de foco mínimo é 0.10 (10%)')
      .max(1.0, 'Coeficiente de foco máximo é 1.00 (100%)'),
    hoursPerStoryPoint: z
      .number()
      .min(0.5, 'Equivalência mínima é 0.5h por ponto')
      .max(40, 'Equivalência máxima é 40h por ponto'),
    effortBaselines: z
      .array(effortBaselineEntrySchema)
      .min(1, 'A tabela de baseline deve ter pelo menos 1 entrada')
      .max(30, 'A tabela de baseline suporta no máximo 30 entradas'),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<number>();
    data.effortBaselines.forEach((entry, index) => {
      const normalized = Math.round(entry.storyPoints * 100) / 100;
      if (seen.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['effortBaselines', index, 'storyPoints'],
          message: `Pontuação duplicada na tabela de baseline: ${entry.storyPoints}`,
        });
      }
      seen.add(normalized);
    });
  });

export type UpdateBaselineInput = z.infer<typeof updateBaselineSchema>;

async function recalculatePlanningRecords(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  hoursPerStoryPoint: number,
  baselineTable: EffortBaselineEntry[],
) {
  // RN-05: Recalcula apenas capacidades de sprints em PLANNING (nunca ACTIVE/COMPLETED)
  const planningCapacities = await tx.sprintMemberCapacity.findMany({
    where: {
      sprint: {
        workspaceId,
        status: 'PLANNING',
      },
    },
    include: {
      teamMember: {
        select: { name: true, roleTitle: true },
      },
    },
  });

  for (const cap of planningCapacities) {
    const calculated = calculateMemberCapacity(
      {
        teamMemberId: cap.teamMemberId,
        memberName: cap.teamMember.name,
        roleTitle: cap.teamMember.roleTitle,
        availableDays: Number(cap.availableDays),
        hoursPerDay: Number(cap.hoursPerDay),
        focusFactor: Number(cap.focusFactor),
        manualPointsOverride:
          cap.manualPointsOverride !== null
            ? Number(cap.manualPointsOverride)
            : null,
      },
      hoursPerStoryPoint,
    );

    await tx.sprintMemberCapacity.update({
      where: { id: cap.id },
      data: {
        calculatedHours: calculated.focusedHours,
        calculatedPoints: calculated.calculatedPoints,
      },
    });
  }

  // RN-05: Recalcula horas estimadas apenas de tasks do Backlog ou de sprints em PLANNING
  const editableTasks = await tx.task.findMany({
    where: {
      workspaceId,
      effortPoints: { not: null },
      OR: [{ sprintId: null }, { sprint: { status: 'PLANNING' } }],
    },
    select: { id: true, effortPoints: true },
  });

  for (const task of editableTasks) {
    const pts = task.effortPoints !== null ? Number(task.effortPoints) : null;
    const estimatedHours = pointsToHours(pts, hoursPerStoryPoint, baselineTable);
    await tx.task.update({
      where: { id: task.id },
      data: { estimatedHours },
    });
  }
}

export const BaselineModel = {
  async assertWorkspaceMember(userId: string, workspaceId: string) {
    const membership = await prisma.workspaceMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId,
        },
      },
    });

    if (!membership) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Você não tem acesso a este workspace',
      );
    }

    return membership;
  },

  async getWorkspaceBaseline(userId: string, workspaceId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        effortBaselines: {
          orderBy: { storyPoints: 'asc' },
        },
      },
    });

    if (!workspace) {
      throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace não encontrado');
    }

    return workspace;
  },

  async updateWorkspaceBaseline(
    userId: string,
    workspaceId: string,
    input: UpdateBaselineInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    return prisma.$transaction(async (tx) => {
      await tx.workspace.update({
        where: { id: workspaceId },
        data: {
          ...(input.workspaceName ? { name: input.workspaceName } : {}),
          defaultSprintDays: input.defaultSprintDays,
          defaultHoursPerDay: input.defaultHoursPerDay,
          defaultFocusFactor: input.defaultFocusFactor,
          hoursPerStoryPoint: input.hoursPerStoryPoint,
        },
      });

      await tx.effortBaseline.deleteMany({
        where: { workspaceId },
      });

      await tx.effortBaseline.createMany({
        data: input.effortBaselines.map((entry) => ({
          workspaceId,
          storyPoints: entry.storyPoints,
          estimatedHours: entry.estimatedHours,
        })),
      });

      await recalculatePlanningRecords(
        tx,
        workspaceId,
        input.hoursPerStoryPoint,
        input.effortBaselines,
      );

      return tx.workspace.findUniqueOrThrow({
        where: { id: workspaceId },
        include: {
          effortBaselines: {
            orderBy: { storyPoints: 'asc' },
          },
        },
      });
    });
  },

  async resetWorkspaceBaseline(userId: string, workspaceId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    return prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUniqueOrThrow({
        where: { id: workspaceId },
      });

      await tx.effortBaseline.deleteMany({ where: { workspaceId } });
      await tx.effortBaseline.createMany({
        data: DEFAULT_EFFORT_BASELINE.map((entry) => ({
          workspaceId,
          storyPoints: entry.storyPoints,
          estimatedHours: entry.estimatedHours,
        })),
      });

      await recalculatePlanningRecords(
        tx,
        workspaceId,
        Number(workspace.hoursPerStoryPoint),
        DEFAULT_EFFORT_BASELINE,
      );

      return tx.workspace.findUniqueOrThrow({
        where: { id: workspaceId },
        include: {
          effortBaselines: {
            orderBy: { storyPoints: 'asc' },
          },
        },
      });
    });
  },
};
