import { Router } from 'express';
import { BaselineController } from '../controllers/baselineController';
import { CeremonyController } from '../controllers/ceremonyController';
import { MemberController } from '../controllers/memberController';
import { SprintController } from '../controllers/sprintController';
import { TaskController } from '../controllers/taskController';
import { requireAuth } from '../middlewares/authMiddleware';

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

// US-02: Baseline & Fator de Foco
workspaceRouter.get('/:workspaceId/baseline', BaselineController.get);
workspaceRouter.put('/:workspaceId/baseline', BaselineController.update);
workspaceRouter.post('/:workspaceId/baseline/reset', BaselineController.reset);

// US-03: Membros do Time
workspaceRouter.get('/:workspaceId/members', MemberController.list);
workspaceRouter.post('/:workspaceId/members', MemberController.create);
workspaceRouter.patch('/:workspaceId/members/:memberId', MemberController.update);

// US-04 & US-05: Sprints e Capacidade por Sprint
workspaceRouter.get('/:workspaceId/sprints', SprintController.list);
workspaceRouter.post('/:workspaceId/sprints', SprintController.create);
workspaceRouter.patch('/:workspaceId/sprints/:sprintId', SprintController.update);
workspaceRouter.get(
  '/:workspaceId/sprints/:sprintId/capacity',
  SprintController.getCapacity,
);
workspaceRouter.put(
  '/:workspaceId/sprints/:sprintId/capacity/:memberId',
  SprintController.upsertMemberCapacity,
);
workspaceRouter.delete(
  '/:workspaceId/sprints/:sprintId/capacity/:memberId',
  SprintController.removeMemberCapacity,
);

// US-07, US-08 & US-09: Sprint Planning & Iniciar Sprint
workspaceRouter.get(
  '/:workspaceId/sprints/:sprintId/planning',
  SprintController.getPlanning,
);
workspaceRouter.post(
  '/:workspaceId/sprints/:sprintId/start',
  SprintController.start,
);

// US-10: Daily Scrum & Impedimentos
workspaceRouter.get(
  '/:workspaceId/sprints/:sprintId/daily',
  CeremonyController.getDaily,
);
workspaceRouter.post(
  '/:workspaceId/sprints/:sprintId/impediments',
  CeremonyController.createImpediment,
);
workspaceRouter.patch(
  '/:workspaceId/sprints/:sprintId/impediments/:impedimentId',
  CeremonyController.updateImpediment,
);
workspaceRouter.delete(
  '/:workspaceId/sprints/:sprintId/impediments/:impedimentId',
  CeremonyController.deleteImpediment,
);

// US-11: Sprint Review & Encerramento com Carry-over
workspaceRouter.get(
  '/:workspaceId/sprints/:sprintId/review',
  CeremonyController.getReview,
);
workspaceRouter.post(
  '/:workspaceId/sprints/:sprintId/complete',
  CeremonyController.completeSprint,
);

// US-12: Retrospectiva
workspaceRouter.get(
  '/:workspaceId/sprints/:sprintId/retrospective',
  CeremonyController.getRetrospective,
);
workspaceRouter.post(
  '/:workspaceId/sprints/:sprintId/retrospective/cards',
  CeremonyController.createRetroCard,
);
workspaceRouter.patch(
  '/:workspaceId/retrospective/cards/:cardId',
  CeremonyController.updateRetroCard,
);
workspaceRouter.delete(
  '/:workspaceId/retrospective/cards/:cardId',
  CeremonyController.deleteRetroCard,
);

// US-06: Backlog & Tasks
workspaceRouter.get('/:workspaceId/tasks', TaskController.list);
workspaceRouter.post('/:workspaceId/tasks', TaskController.create);
workspaceRouter.put('/:workspaceId/tasks/reorder', TaskController.reorder);
workspaceRouter.patch('/:workspaceId/tasks/:taskId', TaskController.update);
workspaceRouter.delete('/:workspaceId/tasks/:taskId', TaskController.remove);
