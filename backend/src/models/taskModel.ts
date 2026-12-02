import { z } from 'zod';
import { prisma } from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { BaselineModel } from './baselineModel';
import { pointsToHours } from './capacityCalculator';

export const taskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const taskStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'O título da task deve ter pelo menos 2 caracteres')
    .max(200, 'O título da task deve ter no máximo 200 caracteres'),
  description: z.string().trim().max(4000).nullable().optional(),
  effortPoints: z
    .number()
    .positive('Os Story Points devem ser maiores que zero')
    .max(999)
    .nullable()
    .optional(),
  priority: taskPrioritySchema.default('MEDIUM'),
  assigneeId: z.string().uuid('assigneeId inválido').nullable().optional(),
  sprintId: z.string().uuid('sprintId inválido').nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  effortPoints: z.number().positive().max(999).nullable().optional(),
  estimatedHours: z.number().min(0).max(9999).nullable().optional(),
  priority: taskPrioritySchema.optional(),
  status: taskStatusSchema.optional(),
  assigneeId: z.string().uuid('assigneeId inválido').nullable().optional(),
  sprintId: z.string().uuid('sprintId inválido').nullable().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const reorderTasksSchema = z.object({
  taskIds: z
    .array(z.string().uuid('taskId inválido'))
    .min(1, 'Informe pelo menos uma task para reordenar'),
});

export const listTasksQuerySchema = z.object({
  scope: z.enum(['backlog', 'all']).optional(),
  sprintId: z.string().uuid().optional(),
  search: z.string().trim().max(200).optional(),
  priority: taskPrioritySchema.optional(),
  status: taskStatusSchema.optional(),
  assigneeId: z.string().uuid().optional(),
  unestimated: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksFilters = z.infer<typeof listTasksQuerySchema>;

async function loadWorkspaceBaselineConfig(workspaceId: string) {
  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    include: { effortBaselines: true },
  });

  return {
    hoursPerStoryPoint: Number(workspace.hoursPerStoryPoint),
    baselineTable: workspace.effortBaselines.map((entry) => ({
      storyPoints: Number(entry.storyPoints),
      estimatedHours: Number(entry.estimatedHours),
    })),
  };
}

export const TaskModel = {
  async listTasks(
    userId: string,
    workspaceId: string,
    filters: ListTasksFilters,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    return prisma.task.findMany({
      where: {
        workspaceId,
        ...(filters.sprintId
          ? { sprintId: filters.sprintId }
          : filters.scope === 'backlog'
            ? { sprintId: null }
            : {}),
        ...(filters.priority ? { priority: filters.priority } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
        ...(filters.unestimated ? { effortPoints: null } : {}),
        ...(filters.search
          ? {
              OR: [
                { title: { contains: filters.search, mode: 'insensitive' } },
                {
                  description: {
                    contains: filters.search,
                    mode: 'insensitive',
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        assignee: {
          select: { id: true, name: true, roleTitle: true },
        },
      },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    });
  },

  async createTask(
    userId: string,
    workspaceId: string,
    input: CreateTaskInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    if (input.assigneeId) {
      const member = await prisma.teamMember.findFirst({
        where: { id: input.assigneeId, workspaceId },
        select: { id: true },
      });
      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Responsável não encontrado');
      }
    }

    if (input.sprintId) {
      const sprint = await prisma.sprint.findFirst({
        where: { id: input.sprintId, workspaceId },
        select: { id: true, status: true },
      });
      if (!sprint) {
        throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint não encontrada');
      }
      if (sprint.status === 'COMPLETED') {
        throw new AppError(
          409,
          'SPRINT_COMPLETED',
          'Não é possível adicionar tasks a uma sprint já concluída',
        );
      }
    }

    const [{ hoursPerStoryPoint, baselineTable }, maxOrder] = await Promise.all([
      loadWorkspaceBaselineConfig(workspaceId),
      prisma.task.aggregate({
        where: { workspaceId, sprintId: input.sprintId ?? null },
        _max: { orderIndex: true },
      }),
    ]);

    const effortPoints = input.effortPoints ?? null;
    const estimatedHours =
      effortPoints !== null
        ? pointsToHours(effortPoints, hoursPerStoryPoint, baselineTable)
        : null;

    return prisma.task.create({
      data: {
        workspaceId,
        sprintId: input.sprintId ?? null,
        assigneeId: input.assigneeId ?? null,
        title: input.title,
        description: input.description ?? null,
        effortPoints,
        estimatedHours,
        priority: input.priority,
        status: 'TODO',
        orderIndex: (maxOrder._max.orderIndex ?? -1) + 1,
      },
      include: {
        assignee: {
          select: { id: true, name: true, roleTitle: true },
        },
      },
    });
  },

  async updateTask(
    userId: string,
    workspaceId: string,
    taskId: string,
    input: UpdateTaskInput,
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.task.findFirst({
      where: { id: taskId, workspaceId },
      include: { sprint: { select: { status: true } } },
    });

    if (!existing) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Task não encontrada');
    }

    if (existing.sprint?.status === 'COMPLETED') {
      throw new AppError(
        409,
        'SPRINT_COMPLETED',
        'Não é possível editar tasks de uma sprint já concluída',
      );
    }

    if (input.assigneeId) {
      const member = await prisma.teamMember.findFirst({
        where: { id: input.assigneeId, workspaceId },
        select: { id: true },
      });
      if (!member) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Responsável não encontrado');
      }
    }

    if (input.sprintId) {
      const targetSprint = await prisma.sprint.findFirst({
        where: { id: input.sprintId, workspaceId },
        select: { id: true, status: true },
      });
      if (!targetSprint) {
        throw new AppError(404, 'SPRINT_NOT_FOUND', 'Sprint de destino não encontrada');
      }
      if (targetSprint.status === 'COMPLETED') {
        throw new AppError(
          409,
          'SPRINT_COMPLETED',
          'Não é possível mover tasks para uma sprint já concluída',
        );
      }
    }

    let nextEstimatedHours: number | null | undefined = input.estimatedHours;

    if (input.effortPoints !== undefined && input.estimatedHours === undefined) {
      if (input.effortPoints === null) {
        nextEstimatedHours = null;
      } else {
        const { hoursPerStoryPoint, baselineTable } =
          await loadWorkspaceBaselineConfig(workspaceId);
        nextEstimatedHours = pointsToHours(
          input.effortPoints,
          hoursPerStoryPoint,
          baselineTable,
        );
      }
    }

    return prisma.task.update({
      where: { id: taskId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.effortPoints !== undefined
          ? { effortPoints: input.effortPoints }
          : {}),
        ...(nextEstimatedHours !== undefined
          ? { estimatedHours: nextEstimatedHours }
          : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.sprintId !== undefined ? { sprintId: input.sprintId } : {}),
        ...(input.orderIndex !== undefined ? { orderIndex: input.orderIndex } : {}),
      },
      include: {
        assignee: {
          select: { id: true, name: true, roleTitle: true },
        },
      },
    });
  },

  async reorderTasks(
    userId: string,
    workspaceId: string,
    taskIds: string[],
  ) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.task.findMany({
      where: { workspaceId, id: { in: taskIds } },
      select: { id: true },
    });

    if (existing.length !== taskIds.length) {
      throw new AppError(
        404,
        'TASK_NOT_FOUND',
        'Uma ou mais tasks informadas não pertencem a este workspace',
      );
    }

    await prisma.$transaction(
      taskIds.map((id, index) =>
        prisma.task.update({
          where: { id },
          data: { orderIndex: index },
        }),
      ),
    );

    return { reorderedCount: taskIds.length };
  },

  async deleteTask(userId: string, workspaceId: string, taskId: string) {
    await BaselineModel.assertWorkspaceMember(userId, workspaceId);

    const existing = await prisma.task.findFirst({
      where: { id: taskId, workspaceId },
      include: { sprint: { select: { status: true } } },
    });

    if (!existing) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Task não encontrada');
    }

    if (existing.sprint?.status === 'COMPLETED') {
      throw new AppError(
        409,
        'SPRINT_COMPLETED',
        'Não é possível excluir tasks de uma sprint já concluída',
      );
    }

    await prisma.task.delete({ where: { id: taskId } });
    return { deletedId: taskId };
  },
};
