import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AppError } from '../middlewares/errorHandler';
import {
  TaskModel,
  createTaskSchema,
  listTasksQuerySchema,
  reorderTasksSchema,
  updateTaskSchema,
} from '../models/taskModel';
import { HttpView } from '../views/httpView';
import { TaskView } from '../views/taskView';

const uuidSchema = z.string().uuid('Identificador inválido');

export const TaskController = {
  async list(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const filters = listTasksQuerySchema.parse(req.query);
    const tasks = await TaskModel.listTasks(req.auth.userId, workspaceId, filters);

    return HttpView.ok(res, TaskView.list(tasks));
  },

  async create(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const input = createTaskSchema.parse(req.body);
    const task = await TaskModel.createTask(req.auth.userId, workspaceId, input);

    return HttpView.created(res, TaskView.item(task));
  },

  async update(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const taskId = uuidSchema.parse(req.params.taskId);
    const input = updateTaskSchema.parse(req.body);
    const task = await TaskModel.updateTask(
      req.auth.userId,
      workspaceId,
      taskId,
      input,
    );

    return HttpView.ok(res, TaskView.item(task));
  },

  async reorder(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const { taskIds } = reorderTasksSchema.parse(req.body);
    const result = await TaskModel.reorderTasks(
      req.auth.userId,
      workspaceId,
      taskIds,
    );

    return HttpView.ok(res, result);
  },

  async remove(req: AuthenticatedRequest, res: Response) {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Autenticação obrigatória');
    }

    const workspaceId = uuidSchema.parse(req.params.workspaceId);
    const taskId = uuidSchema.parse(req.params.taskId);
    const result = await TaskModel.deleteTask(req.auth.userId, workspaceId, taskId);

    return HttpView.ok(res, result);
  },
};
