import { z } from 'zod';
import { prisma } from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { BaselineModel } from './baselineModel';
import {
  SprintTaskEffortInput,
  calculateDeliveredVelocity,
} from './capacityCalculator';

export const impedimentStatusSchema = z.enum(['OPEN', 'RESOLVED']);
export const retroCategorySchema = z.enum([
  'WENT_WELL',
  'TO_IMPROVE',
  'ACTION_ITEM',
]);

export const createImpedimentSchema = z.object({
  description: z
    .string()
    .trim()
    .min(3, 'Descreva o impedimento com pelo menos 3 caracteres')
    .max(1000),
  taskId: z.string().uuid('taskId inválido').nullable().optional(),
  teamMemberId: z.string().uuid('teamMemberId inválido').nullable().optional(),
});

export const updateImpedimentSchema = z.object({
  description: z.string().trim().min(3).max(1000).optional(),
  status: impedimentStatusSchema.optional(),
});

export const completeSprintSchema = z
  .object({
    carryOverDestination: z
      .enum(['BACKLOG', 'NEXT_SPRINT'])
      .default('BACKLOG'),
    targetSprintId: z.string().uuid('targetSprintId inválido').nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.carryOverDestination === 'NEXT_SPRINT' && !data.targetSprintId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetSprintId'],
        message:
          'Selecione a próxima sprint em Planejamento para mover as tasks pendentes',
      });
    }
  });

export const createRetroCardSchema = z.object({
  category: retroCategorySchema,
  content: z
    .string()
    .trim()
    .min(2, 'O conteúdo deve ter pelo menos 2 caracteres')
    .max(1000),
  assigneeId: z.string().uuid('assigneeId inválido').nullable().optional(),
});

export const updateRetroCardSchema = z.object({
  content: z.string().trim().min(2).max(1000).optional(),
  assigneeId: z.string().uuid('assigneeId inválido').nullable().optional(),
  isCompleted: z.boolean().optional(),
});

export type CreateImpedimentInput = z.infer<typeof createImpedimentSchema>;
export type UpdateImpedimentInput = z.infer<typeof updateImpedimentSchema>;
export type CompleteSprintInput = z.infer<typeof completeSprintSchema>;
export type CreateRetroCardInput = z.infer<typeof createRetroCardSchema>;
export type UpdateRetroCardInput = z.infer<typeof updateRetroCardSchema>;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeDaysRemaining(
  endDate: Date,
  referenceDate: Date = new Date(),
): number {
  const endUtc = Date.UTC(
    endDate.getUTCFullYear(),
    endDate.getUTCMonth(),
    endDate.getUTCDate(),
  );
  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );
  const diffDays = Math.ceil((endUtc - refUtc) / (24 * 60 * 60 * 1000));
  return Math.max(0, diffDays);
}

export function computeReviewMetrics(params: {
  initialCapacityPoints: number | null;
  initialCapacityHours: number | null;
  plannedPointsSnapshot: number | null;
  deliveredPointsRecorded: number | null;
  sprintStatus: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  tasks: SprintTaskEffortInput[];
}) {
  const currentScopePoints = round1(
    params.tasks.reduce((sum, task) => sum + (task.effortPoints ?? 0), 0),
  );
  const calculatedDelivered = calculateDeliveredVelocity(params.tasks);
  const deliveredPoints =
    params.sprintStatus === 'COMPLETED' && params.deliveredPointsRecorded !== null
      ? params.deliveredPointsRecorded
      : calculatedDelivered;

  const plannedBase = params.plannedPointsSnapshot ?? currentScopePoints;
  const deliveryRateVsPlannedPercent =
    plannedBase > 0 ? round1((deliveredPoints / plannedBase) * 100) : 0;
  const deliveryRateVsScopePercent =
    currentScopePoints > 0
      ? round1((deliveredPoints / currentScopePoints) * 100)
      : 0;

  return {
    initialCapacityPoints: params.initialCapacityPoints,
    initialCapacityHours: params.initialCapacityHours,
    plannedPointsSnapshot: params.plannedPointsSnapshot,
    currentScopePoints,
    deliveredPoints,
    deliveryRateVsPlannedPercent,
    deliveryRateVsScopePercent,
  };
}

export const CeremonyModel = {
  async getDailyBoard(userId: string, workspaceId: string, sprintId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [sprint, tasks, impediments, members] = await Promise.all([
      prisma.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: {
          memberCapacities: {
            select: {
              calculatedHours: true,
              calculatedPoints: true,
              manualPointsOverride: true,
            },
          },
        },
      }),
      prisma.task.findMany({
        where: { workspaceId, sprintId },
        include: {
          assignee: { select: { id: true, name: true, roleTitle: true } },
        },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.impediment.findMany({
        where: { sprintId, sprint: { workspaceId } },
        include: {
          task: { select: { id: true, title: true } },
          teamMember: { select: { id: true, name: true, roleTitle: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.teamMember.findMany({
        where: { workspaceId, isActive: true },
        select: { id: true, name: true, roleTitle: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    return { sprint, tasks, impediments, members };
  },

  async createImpediment(
    userId: string,
    workspaceId: string,
    sprintId: string,
    input: CreateImpedimentInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const sprint = await prisma.sprint.findFirst({
      where: { id: sprintId, workspaceId },
      select: { id: true, status: true },
    });
    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }
    if (sprint.status === 'COMPLETED') {
      throw new AppError(
        409,
        'SPRINT_COMPLETED',
        'Não é possível registrar impedimentos em uma sprint concluída',
      );
    }

    if (input.taskId) {
      const task = await prisma.task.findFirst({
        where: { id: input.taskId, workspaceId, sprintId },
        select: { id: true },
      });
      if (!task) {
        throw new AppError(404, 'TASK_NOT_FOUND', 'Task não encontrada na sprint');
      }
    }

    if (input.teamMemberId) {
      const member = await prisma.teamMember.findFirst({
        where: { id: input.teamMemberId, workspaceId },
        select: { id: true },
      });
      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado');
      }
    }

    return prisma.impediment.create({
      data: {
        sprintId,
        description: input.description,
        taskId: input.taskId ?? null,
        teamMemberId: input.teamMemberId ?? null,
        status: 'OPEN',
      },
      include: {
        task: { select: { id: true, title: true } },
        teamMember: { select: { id: true, name: true, roleTitle: true } },
      },
    });
  },

  async updateImpediment(
    userId: string,
    workspaceId: string,
    sprintId: string,
    impedimentId: string,
    input: UpdateImpedimentInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.impediment.findFirst({
      where: { id: impedimentId, sprintId, sprint: { workspaceId } },
      include: { sprint: { select: { status: true } } },
    });
    if (!existing) {
      throw new AppError(
        404,
        'IMPEDIMENT_NOT_FOUND',
        'Impedimento não encontrado',
      );
    }
    if (existing.sprint.status === 'COMPLETED') {
      throw new AppError(
        409,
        'SPRINT_COMPLETED',
        'Não é possível alterar impedimentos de uma sprint concluída',
      );
    }

    const resolvedAt =
      input.status === 'RESOLVED'
        ? new Date()
        : input.status === 'OPEN'
          ? null
          : undefined;

    return prisma.impediment.update({
      where: { id: impedimentId },
      data: {
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(resolvedAt !== undefined ? { resolvedAt } : {}),
      },
      include: {
        task: { select: { id: true, title: true } },
        teamMember: { select: { id: true, name: true, roleTitle: true } },
      },
    });
  },

  async deleteImpediment(
    userId: string,
    workspaceId: string,
    sprintId: string,
    impedimentId: string,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.impediment.findFirst({
      where: { id: impedimentId, sprintId, sprint: { workspaceId } },
      include: { sprint: { select: { status: true } } },
    });
    if (!existing) {
      throw new AppError(
        404,
        'IMPEDIMENT_NOT_FOUND',
        'Impedimento não encontrado',
      );
    }
    if (existing.sprint.status === 'COMPLETED') {
      throw new AppError(
        409,
        'SPRINT_COMPLETED',
        'Não é possível remover impedimentos de uma sprint concluída',
      );
    }

    await prisma.impediment.delete({ where: { id: impedimentId } });
    return { deletedId: impedimentId };
  },

  async getReviewSummary(userId: string, workspaceId: string, sprintId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [sprint, tasks, planningSprints] = await Promise.all([
      prisma.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: {
          memberCapacities: {
            select: {
              calculatedHours: true,
              calculatedPoints: true,
              manualPointsOverride: true,
            },
          },
        },
      }),
      prisma.task.findMany({
        where: { workspaceId, sprintId },
        include: {
          assignee: { select: { id: true, name: true, roleTitle: true } },
        },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.sprint.findMany({
        where: { workspaceId, status: 'PLANNING', id: { not: sprintId } },
        select: { id: true, name: true, startDate: true, endDate: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    return { sprint, tasks, planningSprints };
  },

  async completeSprintWithCarryOver(
    userId: string,
    workspaceId: string,
    sprintId: string,
    input: CompleteSprintInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    return prisma.$transaction(async (tx) => {
      const sprint = await tx.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: { tasks: true },
      });

      if (!sprint) {
        throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
      }

      if (sprint.status !== 'ACTIVE') {
        throw new AppError(
          409,
          'SPRINT_NOT_ACTIVE',
          'Apenas sprints com status Ativa podem ser encerradas',
        );
      }

      const deliveredPoints = calculateDeliveredVelocity(
        sprint.tasks.map((task) => ({
          id: task.id,
          assigneeId: task.assigneeId,
          effortPoints:
            task.effortPoints !== null ? Number(task.effortPoints) : null,
          status: task.status,
        })),
      );

      const pendingTaskIds = sprint.tasks
        .filter((task) => task.status !== 'DONE')
        .map((task) => task.id);

      let targetSprintId: string | null = null;

      if (pendingTaskIds.length > 0 && input.carryOverDestination === 'NEXT_SPRINT') {
        const target = await tx.sprint.findFirst({
          where: {
            id: input.targetSprintId!,
            workspaceId,
            status: 'PLANNING',
          },
          select: { id: true },
        });
        if (!target) {
          throw new AppError(
            404,
            'TARGET_SPRINT_NOT_FOUND',
            'A sprint de destino selecionada não está em Planejamento',
          );
        }
        targetSprintId = target.id;
      }

      if (pendingTaskIds.length > 0) {
        await tx.task.updateMany({
          where: { id: { in: pendingTaskIds } },
          data: { sprintId: targetSprintId },
        });
      }

      const completedSprint = await tx.sprint.update({
        where: { id: sprintId },
        data: {
          status: 'COMPLETED',
          deliveredPoints,
          completedAt: new Date(),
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

      return {
        sprint: completedSprint,
        movedPendingCount: pendingTaskIds.length,
        carryOverDestination: input.carryOverDestination,
        targetSprintId,
      };
    });
  },

  async getRetrospectiveBoard(
    userId: string,
    workspaceId: string,
    sprintId: string,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const [sprint, cards, members] = await Promise.all([
      prisma.sprint.findFirst({
        where: { id: sprintId, workspaceId },
        include: {
          memberCapacities: {
            select: {
              calculatedHours: true,
              calculatedPoints: true,
              manualPointsOverride: true,
            },
          },
        },
      }),
      prisma.retroCard.findMany({
        where: { sprintId, sprint: { workspaceId } },
        include: {
          assignee: { select: { id: true, name: true, roleTitle: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.teamMember.findMany({
        where: { workspaceId, isActive: true },
        select: { id: true, name: true, roleTitle: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    // US-12: Busca a sprint imediatamente anterior no workspace para trazer itens de ação pendentes
    const previousSprint = await prisma.sprint.findFirst({
      where: {
        workspaceId,
        id: { not: sprintId },
        createdAt: { lt: sprint.createdAt },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true },
    });

    const previousPendingActions = previousSprint
      ? await prisma.retroCard.findMany({
          where: {
            sprintId: previousSprint.id,
            category: 'ACTION_ITEM',
            isCompleted: false,
          },
          include: {
            assignee: { select: { id: true, name: true, roleTitle: true } },
          },
          orderBy: { createdAt: 'asc' },
        })
      : [];

    return {
      sprint,
      cards,
      members,
      previousSprint,
      previousPendingActions,
    };
  },

  async createRetroCard(
    userId: string,
    workspaceId: string,
    sprintId: string,
    input: CreateRetroCardInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const sprint = await prisma.sprint.findFirst({
      where: { id: sprintId, workspaceId },
      select: { id: true },
    });
    if (!sprint) {
      throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
    }

    if (input.assigneeId) {
      const member = await prisma.teamMember.findFirst({
        where: { id: input.assigneeId, workspaceId },
        select: { id: true },
      });
      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado');
      }
    }

    return prisma.retroCard.create({
      data: {
        sprintId,
        category: input.category,
        content: input.content,
        assigneeId:
          input.category === 'ACTION_ITEM' ? (input.assigneeId ?? null) : null,
      },
      include: {
        assignee: { select: { id: true, name: true, roleTitle: true } },
      },
    });
  },

  async updateRetroCard(
    userId: string,
    workspaceId: string,
    cardId: string,
    input: UpdateRetroCardInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.retroCard.findFirst({
      where: { id: cardId, sprint: { workspaceId } },
    });
    if (!existing) {
      throw new AppError(
        404,
        'RETRO_CARD_NOT_FOUND',
        'Cartão da retrospectiva não encontrado',
      );
    }

    if (input.assigneeId) {
      const member = await prisma.teamMember.findFirst({
        where: { id: input.assigneeId, workspaceId },
        select: { id: true },
      });
      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado');
      }
    }

    return prisma.retroCard.update({
      where: { id: cardId },
      data: {
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.isCompleted !== undefined
          ? { isCompleted: input.isCompleted }
          : {}),
      },
      include: {
        assignee: { select: { id: true, name: true, roleTitle: true } },
      },
    });
  },

  async deleteRetroCard(userId: string, workspaceId: string, cardId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.retroCard.findFirst({
      where: { id: cardId, sprint: { workspaceId } },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(
        404,
        'RETRO_CARD_NOT_FOUND',
        'Cartão da retrospectiva não encontrado',
      );
    }

    await prisma.retroCard.delete({ where: { id: cardId } });
    return { deletedId: cardId };
  },
};
