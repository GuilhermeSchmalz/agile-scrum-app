import { z } from 'zod';
import { prisma } from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { BaselineModel } from './baselineModel';
import {
  SprintCapacitySummary,
  calculateMemberCapacity,
  calculateSprintCapacitySummary,
} from './capacityCalculator';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDateUtc(isoDate: string): Date {
  if (!isoDateRegex.test(isoDate)) {
    throw new RangeError(`Data inválida (esperado YYYY-MM-DD): ${isoDate}`);
  }
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError(`Data inexistente: ${isoDate}`);
  }
  return date;
}

export function countBusinessDays(startDate: Date, endDate: Date): number {
  if (endDate < startDate) {
    return 0;
  }

  let count = 0;
  const cursor = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate(),
    ),
  );
  const endUtc = new Date(
    Date.UTC(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth(),
      endDate.getUTCDate(),
    ),
  );

  while (cursor <= endUtc) {
    const dayOfWeek = cursor.getUTCDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return count;
}

export const createSprintSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'O nome da sprint deve ter pelo menos 2 caracteres')
      .max(120, 'O nome da sprint deve ter no máximo 120 caracteres'),
    goal: z.string().trim().max(1000).nullable().optional(),
    startDate: z.string().regex(isoDateRegex, 'Data de início inválida (YYYY-MM-DD)'),
    endDate: z.string().regex(isoDateRegex, 'Data de término inválida (YYYY-MM-DD)'),
    workingDays: z.number().int().min(1).max(60).optional(),
  })
  .superRefine((data, ctx) => {
    try {
      const start = parseIsoDateUtc(data.startDate);
      const end = parseIsoDateUtc(data.endDate);
      if (end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['endDate'],
          message: 'A data de término deve ser posterior à data de início',
        });
      }
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'Datas da sprint inválidas',
      });
    }
  });

export const updateSprintSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    goal: z.string().trim().max(1000).nullable().optional(),
    startDate: z.string().regex(isoDateRegex).optional(),
    endDate: z.string().regex(isoDateRegex).optional(),
    workingDays: z.number().int().min(1).max(60).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate) {
      try {
        const start = parseIsoDateUtc(data.startDate);
        const end = parseIsoDateUtc(data.endDate);
        if (end <= start) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['endDate'],
            message: 'A data de término deve ser posterior à data de início',
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['startDate'],
          message: 'Datas inválidas',
        });
      }
    }
  });

export const upsertSprintMemberCapacitySchema = z.object({
  availableDays: z
    .number()
    .min(0, 'Dias disponíveis não pode ser negativo')
    .max(60, 'Dias disponíveis excede o limite máximo'),
  hoursPerDay: z
    .number()
    .min(1, 'Jornada diária mínima é 1 hora')
    .max(16, 'Jornada diária máxima é 16 horas'),
  focusFactor: z
    .number()
    .min(0.1, 'Coeficiente de foco mínimo é 0.10 (10%)')
    .max(1.0, 'Coeficiente de foco máximo é 1.00 (100%)'),
  manualPointsOverride: z
    .number()
    .min(0, 'Override de pontos não pode ser negativo')
    .max(999, 'Override de pontos excede o limite máximo')
    .nullable()
    .optional(),
});

export const startSprintSchema = z.object({
  goal: z.string().trim().max(1000).nullable().optional(),
});

export type CreateSprintInput = z.infer<typeof createSprintSchema>;
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>;
export type UpsertSprintMemberCapacityInput = z.infer<
  typeof upsertSprintMemberCapacitySchema
>;
export type StartSprintInput = z.infer<typeof startSprintSchema>;

export interface StartSprintWarning {
  code:
    | 'SPRINT_OVERLOADED'
    | 'MEMBER_OVERLOADED'
    | 'UNESTIMATED_TASKS'
    | 'UNASSIGNED_TASKS';
  message: string;
}

export function buildStartSprintWarnings(
  summary: SprintCapacitySummary,
): StartSprintWarning[] {
  const warnings: StartSprintWarning[] = [];

  if (summary.status === 'OVERLOADED') {
    warnings.push({
      code: 'SPRINT_OVERLOADED',
      message: `A sprint está acima da capacidade total (${summary.committedPoints}/${summary.totalCapacityPoints} pts · ${summary.utilizationPercent}%).`,
    });
  }

  const overloadedMembers = summary.memberLoads.filter(
    (member) => member.status === 'OVERLOADED',
  );
  if (overloadedMembers.length > 0) {
    const names = overloadedMembers
      .map((m) => `${m.memberName} (${m.utilizationPercent}%)`)
      .join(', ');
    warnings.push({
      code: 'MEMBER_OVERLOADED',
      message: `Membro(s) acima da capacidade individual: ${names}.`,
    });
  }

  if (summary.unestimatedTaskCount > 0) {
    warnings.push({
      code: 'UNESTIMATED_TASKS',
      message: `Há ${summary.unestimatedTaskCount} task(s) na sprint sem estimativa de Story Points.`,
    });
  }

  if (summary.unassignedTaskCount > 0) {
    warnings.push({
      code: 'UNASSIGNED_TASKS',
      message: `Há ${summary.unassignedTaskCount} task(s) na sprint sem responsável atribuído (${summary.unassignedPoints} pts).`,
    });
  }

  return warnings;
}

export const SprintModel = {
  async listWorkspaceSprints(userId: string, workspaceId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    return prisma.sprint.findMany({
      where: { workspaceId },
      include: {
        memberCapacities: {
          select: {
            calculatedHours: true,
            calculatedPoints: true,
            manualPointsOverride: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  },

  async createSprintWithActiveMembers(
    userId: string,
    workspaceId: string,
    input: CreateSprintInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const startDate = parseIsoDateUtc(input.startDate);
    const endDate = parseIsoDateUtc(input.endDate);
    const calculatedBusinessDays = Math.max(1, countBusinessDays(startDate, endDate));
    const workingDays = input.workingDays ?? calculatedBusinessDays;

    return prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUniqueOrThrow({
        where: { id: workspaceId },
      });

      const activeMembers = await tx.teamMember.findMany({
        where: { workspaceId, isActive: true },
        orderBy: { name: 'asc' },
      });

      const workspaceFocus = Number(workspace.defaultFocusFactor);
      const hoursPerStoryPoint = Number(workspace.hoursPerStoryPoint);

      const sprint = await tx.sprint.create({
        data: {
          workspaceId,
          name: input.name,
          goal: input.goal ?? null,
          startDate,
          endDate,
          workingDays,
          status: 'PLANNING',
          memberCapacities: {
            create: activeMembers.map((member) => {
              const hoursPerDay = Number(member.defaultHoursPerDay);
              const focusFactor =
                member.defaultFocusFactor !== null
                  ? Number(member.defaultFocusFactor)
                  : workspaceFocus;

              const calculated = calculateMemberCapacity(
                {
                  teamMemberId: member.id,
                  memberName: member.name,
                  roleTitle: member.roleTitle,
                  availableDays: workingDays,
                  hoursPerDay,
                  focusFactor,
                },
                hoursPerStoryPoint,
              );

              return {
                teamMemberId: member.id,
                availableDays: workingDays,
                hoursPerDay,
                focusFactor,
                calculatedHours: calculated.focusedHours,
                calculatedPoints: calculated.calculatedPoints,
              };
            }),
          },
        },
        include: {
          memberCapacities: {
            select: {
              calculatedHours: true,
              calculatedPoints: true,
              manualPointsOverride: true,
            },
          },
        },
      });

      return sprint;
    });
  },

  async updateSprint(
    userId: string,
    workspaceId: string,
    sprintId: string,
    input: UpdateSprintInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.sprint.findFirst({
      where: { id: sprintId, workspaceId },
    });

    if (!existing) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    if (existing.status === 'COMPLETED') {
      throw new AppError(
        409,
        'SPRINT_COMPLETED',
        'Não é possível editar uma sprint já concluída',
      );
    }

    const nextStart = input.startDate
      ? parseIsoDateUtc(input.startDate)
      : existing.startDate;
    const nextEnd = input.endDate ? parseIsoDateUtc(input.endDate) : existing.endDate;

    if (nextEnd <= nextStart) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'A data de término deve ser posterior à data de início',
      );
    }

    return prisma.sprint.update({
      where: { id: sprintId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.goal !== undefined ? { goal: input.goal } : {}),
        startDate: nextStart,
        endDate: nextEnd,
        ...(input.workingDays !== undefined ? { workingDays: input.workingDays } : {}),
      },
      include: {
        memberCapacities: {
          select: {
            calculatedHours: true,
            calculatedPoints: true,
            manualPointsOverride: true,
          },
        },
      },
    });
  },

  async getSprintCapacityDetail(
    userId: string,
    workspaceId: string,
    sprintId: string,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [workspace, sprint, activeMembers] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } }),
      prisma.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: {
          memberCapacities: {
            include: {
              teamMember: true,
            },
            orderBy: {
              teamMember: { name: 'asc' },
            },
          },
        },
      }),
      prisma.teamMember.findMany({
        where: { workspaceId, isActive: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    const allocatedIds = new Set(sprint.memberCapacities.map((c) => c.teamMemberId));
    const unallocatedActiveMembers = activeMembers.filter(
      (member) => !allocatedIds.has(member.id),
    );

    return { workspace, sprint, unallocatedActiveMembers };
  },

  async upsertSprintMemberCapacity(
    userId: string,
    workspaceId: string,
    sprintId: string,
    memberId: string,
    input: UpsertSprintMemberCapacityInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [workspace, sprint, member] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } }),
      prisma.sprint.findFirst({ where: { id: sprintId, workspaceId } }),
      prisma.teamMember.findFirst({ where: { id: memberId, workspaceId } }),
    ]);

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }
    if (sprint.status !== 'PLANNING') {
      throw new AppError(
        409,
        'SPRINT_NOT_IN_PLANNING',
        'A capacidade só pode ser ajustada em sprints com status Planejamento (RN-05)',
      );
    }
    if (!member) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado');
    }

    const calculated = calculateMemberCapacity(
      {
        teamMemberId: member.id,
        memberName: member.name,
        roleTitle: member.roleTitle,
        availableDays: input.availableDays,
        hoursPerDay: input.hoursPerDay,
        focusFactor: input.focusFactor,
        manualPointsOverride: input.manualPointsOverride ?? null,
      },
      Number(workspace.hoursPerStoryPoint),
    );

    await prisma.sprintMemberCapacity.upsert({
      where: {
        sprintId_teamMemberId: {
          sprintId,
          teamMemberId: memberId,
        },
      },
      create: {
        sprintId,
        teamMemberId: memberId,
        availableDays: input.availableDays,
        hoursPerDay: input.hoursPerDay,
        focusFactor: input.focusFactor,
        calculatedHours: calculated.focusedHours,
        calculatedPoints: calculated.calculatedPoints,
        manualPointsOverride: input.manualPointsOverride ?? null,
      },
      update: {
        availableDays: input.availableDays,
        hoursPerDay: input.hoursPerDay,
        focusFactor: input.focusFactor,
        calculatedHours: calculated.focusedHours,
        calculatedPoints: calculated.calculatedPoints,
        manualPointsOverride:
          input.manualPointsOverride !== undefined
            ? input.manualPointsOverride
            : null,
      },
    });

    return SprintModel.getSprintCapacityDetail(userId, workspaceId, sprintId);
  },

  async removeSprintMemberCapacity(
    userId: string,
    workspaceId: string,
    sprintId: string,
    memberId: string,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const sprint = await prisma.sprint.findFirst({
      where: { id: sprintId, workspaceId },
    });

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }
    if (sprint.status !== 'PLANNING') {
      throw new AppError(
        409,
        'SPRINT_NOT_IN_PLANNING',
        'Só é possível remover membros de sprints em Planejamento',
      );
    }

    await prisma.sprintMemberCapacity.deleteMany({
      where: {
        sprintId,
        teamMemberId: memberId,
      },
    });

    return SprintModel.getSprintCapacityDetail(userId, workspaceId, sprintId);
  },

  async getSprintPlanningBoard(
    userId: string,
    workspaceId: string,
    sprintId: string,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [workspace, sprint, backlogTasks, sprintTasks] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({
        where: { id: workspaceId },
        include: {
          effortBaselines: {
            orderBy: { storyPoints: 'asc' },
          },
        },
      }),
      prisma.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: {
          memberCapacities: {
            include: { teamMember: true },
            orderBy: { teamMember: { name: 'asc' } },
          },
        },
      }),
      prisma.task.findMany({
        where: { workspaceId, sprintId: null },
        include: {
          assignee: { select: { id: true, name: true, roleTitle: true } },
        },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.task.findMany({
        where: { workspaceId, sprintId },
        include: {
          assignee: { select: { id: true, name: true, roleTitle: true } },
        },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    return { workspace, sprint, backlogTasks, sprintTasks };
  },

  async startSprint(
    userId: string,
    workspaceId: string,
    sprintId: string,
    input: StartSprintInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    return prisma.$transaction(async (tx) => {
      const sprint = await tx.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: {
          memberCapacities: {
            include: { teamMember: true },
          },
          tasks: true,
        },
      });

      if (!sprint) {
        throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
      }

      if (sprint.status !== 'PLANNING') {
        throw new AppError(
          409,
          'SPRINT_NOT_IN_PLANNING',
          'Apenas sprints em Planejamento podem ser iniciadas',
        );
      }

      // RF-09: Garantir apenas uma Sprint ACTIVE por Workspace
      const activeSprint = await tx.sprint.findFirst({
        where: {
          workspaceId,
          status: 'ACTIVE',
          id: { not: sprintId },
        },
        select: { id: true, name: true },
      });

      if (activeSprint) {
        throw new AppError(
          409,
          'ACTIVE_SPRINT_ALREADY_EXISTS',
          `Já existe uma sprint ativa neste workspace ("${activeSprint.name}"). Encerre-a antes de iniciar outra.`,
        );
      }

      const workspace = await tx.workspace.findUniqueOrThrow({
        where: { id: workspaceId },
        include: { effortBaselines: true },
      });

      const summary = calculateSprintCapacitySummary(
        sprint.memberCapacities.map((cap) => ({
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
        })),
        sprint.tasks.map((task) => ({
          id: task.id,
          assigneeId: task.assigneeId,
          effortPoints:
            task.effortPoints !== null ? Number(task.effortPoints) : null,
          estimatedHours:
            task.estimatedHours !== null ? Number(task.estimatedHours) : null,
          status: task.status,
        })),
        Number(workspace.hoursPerStoryPoint),
        workspace.effortBaselines.map((entry) => ({
          storyPoints: Number(entry.storyPoints),
          estimatedHours: Number(entry.estimatedHours),
        })),
      );

      // RN-05: Grava snapshot imutável do compromisso e da capacidade inicial
      return tx.sprint.update({
        where: { id: sprintId },
        data: {
          status: 'ACTIVE',
          startedAt: new Date(),
          ...(input.goal !== undefined ? { goal: input.goal } : {}),
          plannedPointsSnapshot: summary.committedPoints,
          initialCapacityPointsSnapshot: summary.totalCapacityPoints,
          initialCapacityHoursSnapshot: summary.totalCapacityHours,
        },
        include: {
          memberCapacities: {
            select: {
              calculatedHours: true,
              calculatedPoints: true,
              manualPointsOverride: true,
            },
          },
        },
      });
    });
  },
};
