import {
  computeDaysRemaining,
  computeReviewMetrics,
} from '../models/ceremonyModel';
import { SprintView } from './sprintView';
import { RawTask, TaskView } from './taskView';

interface RawImpediment {
  id: string;
  sprintId: string;
  taskId: string | null;
  teamMemberId: string | null;
  description: string;
  status: 'OPEN' | 'RESOLVED';
  createdAt: Date;
  resolvedAt: Date | null;
  task?: { id: string; title: string } | null;
  teamMember?: { id: string; name: string; roleTitle: string } | null;
}

interface RawRetroCard {
  id: string;
  sprintId: string;
  assigneeId: string | null;
  category: 'WENT_WELL' | 'TO_IMPROVE' | 'ACTION_ITEM';
  content: string;
  isCompleted: boolean;
  createdAt: Date;
  assignee?: { id: string; name: string; roleTitle: string } | null;
}

interface RawMemberBrief {
  id: string;
  name: string;
  roleTitle: string;
}

type RawSprintForSummary = Parameters<typeof SprintView.summary>[0];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export const CeremonyView = {
  impediment(impediment: RawImpediment) {
    return {
      id: impediment.id,
      sprintId: impediment.sprintId,
      taskId: impediment.taskId,
      teamMemberId: impediment.teamMemberId,
      description: impediment.description,
      status: impediment.status,
      task: impediment.task ?? null,
      teamMember: impediment.teamMember ?? null,
      createdAt: impediment.createdAt.toISOString(),
      resolvedAt: impediment.resolvedAt
        ? impediment.resolvedAt.toISOString()
        : null,
    };
  },

  daily(params: {
    sprint: RawSprintForSummary;
    tasks: RawTask[];
    impediments: RawImpediment[];
    members: RawMemberBrief[];
  }) {
    const formattedTasks = TaskView.list(params.tasks);
    const totalPoints = round1(
      formattedTasks.reduce((sum, t) => sum + (t.effortPoints ?? 0), 0),
    );
    const deliveredPoints = round1(
      formattedTasks
        .filter((t) => t.status === 'DONE')
        .reduce((sum, t) => sum + (t.effortPoints ?? 0), 0),
    );
    const inProgressPoints = round1(
      formattedTasks
        .filter((t) => t.status === 'IN_PROGRESS')
        .reduce((sum, t) => sum + (t.effortPoints ?? 0), 0),
    );
    const todoPoints = round1(
      formattedTasks
        .filter((t) => t.status === 'TODO')
        .reduce((sum, t) => sum + (t.effortPoints ?? 0), 0),
    );

    const completionPercent =
      totalPoints > 0 ? round1((deliveredPoints / totalPoints) * 100) : 0;

    return {
      sprint: SprintView.summary(params.sprint),
      daysRemaining: computeDaysRemaining(params.sprint.endDate),
      isEditable: params.sprint.status !== 'COMPLETED',
      progress: {
        totalPoints,
        deliveredPoints,
        inProgressPoints,
        todoPoints,
        completionPercent,
      },
      members: params.members,
      tasks: formattedTasks,
      impediments: params.impediments.map((imp) => CeremonyView.impediment(imp)),
    };
  },

  review(params: {
    sprint: RawSprintForSummary;
    tasks: RawTask[];
    planningSprints: Array<{
      id: string;
      name: string;
      startDate: Date;
      endDate: Date;
    }>;
  }) {
    const formattedTasks = TaskView.list(params.tasks);
    const metrics = computeReviewMetrics({
      initialCapacityPoints:
        params.sprint.initialCapacityPointsSnapshot !== null
          ? Number(params.sprint.initialCapacityPointsSnapshot)
          : null,
      initialCapacityHours:
        params.sprint.initialCapacityHoursSnapshot !== null
          ? Number(params.sprint.initialCapacityHoursSnapshot)
          : null,
      plannedPointsSnapshot:
        params.sprint.plannedPointsSnapshot !== null
          ? Number(params.sprint.plannedPointsSnapshot)
          : null,
      deliveredPointsRecorded:
        params.sprint.deliveredPoints !== null
          ? Number(params.sprint.deliveredPoints)
          : null,
      sprintStatus: params.sprint.status,
      tasks: formattedTasks.map((t) => ({
        id: t.id,
        assigneeId: t.assigneeId,
        effortPoints: t.effortPoints,
        status: t.status,
      })),
    });

    return {
      sprint: SprintView.summary(params.sprint),
      canComplete: params.sprint.status === 'ACTIVE',
      metrics,
      deliveredTasks: formattedTasks.filter((t) => t.status === 'DONE'),
      pendingTasks: formattedTasks.filter((t) => t.status !== 'DONE'),
      planningSprintsAvailable: params.planningSprints.map((s) => ({
        id: s.id,
        name: s.name,
        startDate: s.startDate.toISOString().slice(0, 10),
        endDate: s.endDate.toISOString().slice(0, 10),
      })),
    };
  },

  retroCard(card: RawRetroCard) {
    return {
      id: card.id,
      sprintId: card.sprintId,
      assigneeId: card.assigneeId,
      assignee: card.assignee ?? null,
      category: card.category,
      content: card.content,
      isCompleted: card.isCompleted,
      createdAt: card.createdAt.toISOString(),
    };
  },

  retrospective(params: {
    sprint: RawSprintForSummary;
    cards: RawRetroCard[];
    members: RawMemberBrief[];
    previousSprint: { id: string; name: string } | null;
    previousPendingActions: RawRetroCard[];
  }) {
    const formatted = params.cards.map((card) => CeremonyView.retroCard(card));

    return {
      sprint: SprintView.summary(params.sprint),
      members: params.members,
      columns: {
        WENT_WELL: formatted.filter((c) => c.category === 'WENT_WELL'),
        TO_IMPROVE: formatted.filter((c) => c.category === 'TO_IMPROVE'),
        ACTION_ITEM: formatted.filter((c) => c.category === 'ACTION_ITEM'),
      },
      previousSprint: params.previousSprint,
      previousPendingActions: params.previousPendingActions.map((card) =>
        CeremonyView.retroCard(card),
      ),
    };
  },
};
