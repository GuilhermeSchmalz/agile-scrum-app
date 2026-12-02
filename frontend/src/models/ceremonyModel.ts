import { apiRequest } from './apiClient';
import type {
  CompleteSprintPayload,
  CompleteSprintResponse,
  DailyBoardDetail,
  ImpedimentItem,
  ImpedimentStatus,
  RetroCardItem,
  RetroCategory,
  RetrospectiveDetail,
  ReviewSummaryDetail,
  ScrumTask,
  TaskAssigneeSummary,
} from './types';

export function fetchDailyBoard(
  workspaceId: string,
  sprintId: string,
): Promise<DailyBoardDetail> {
  return apiRequest<DailyBoardDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/daily`,
  );
}

export function createSprintImpediment(
  workspaceId: string,
  sprintId: string,
  payload: {
    description: string;
    taskId?: string | null;
    teamMemberId?: string | null;
  },
): Promise<ImpedimentItem> {
  return apiRequest<ImpedimentItem>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/impediments`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function updateSprintImpediment(
  workspaceId: string,
  sprintId: string,
  impedimentId: string,
  payload: { description?: string; status?: ImpedimentStatus },
): Promise<ImpedimentItem> {
  return apiRequest<ImpedimentItem>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/impediments/${impedimentId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export function deleteSprintImpediment(
  workspaceId: string,
  sprintId: string,
  impedimentId: string,
): Promise<{ deletedId: string }> {
  return apiRequest<{ deletedId: string }>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/impediments/${impedimentId}`,
    {
      method: 'DELETE',
    },
  );
}

export function fetchReviewSummary(
  workspaceId: string,
  sprintId: string,
): Promise<ReviewSummaryDetail> {
  return apiRequest<ReviewSummaryDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/review`,
  );
}

export function completeSprintWithCarryOver(
  workspaceId: string,
  sprintId: string,
  payload: CompleteSprintPayload,
): Promise<CompleteSprintResponse> {
  return apiRequest<CompleteSprintResponse>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/complete`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function fetchRetrospectiveBoard(
  workspaceId: string,
  sprintId: string,
): Promise<RetrospectiveDetail> {
  return apiRequest<RetrospectiveDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/retrospective`,
  );
}

export function createRetroCard(
  workspaceId: string,
  sprintId: string,
  payload: {
    category: RetroCategory;
    content: string;
    assigneeId?: string | null;
  },
): Promise<RetroCardItem> {
  return apiRequest<RetroCardItem>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/retrospective/cards`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function updateRetroCard(
  workspaceId: string,
  cardId: string,
  payload: {
    content?: string;
    assigneeId?: string | null;
    isCompleted?: boolean;
  },
): Promise<RetroCardItem> {
  return apiRequest<RetroCardItem>(
    `/workspaces/${workspaceId}/retrospective/cards/${cardId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export function deleteRetroCard(
  workspaceId: string,
  cardId: string,
): Promise<{ deletedId: string }> {
  return apiRequest<{ deletedId: string }>(
    `/workspaces/${workspaceId}/retrospective/cards/${cardId}`,
    {
      method: 'DELETE',
    },
  );
}

export function formatCountdownSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export interface MemberTaskGroup {
  key: string;
  label: string;
  subtitle?: string;
  tasks: ScrumTask[];
}

export function groupTasksByMember(
  tasks: ScrumTask[],
  members: TaskAssigneeSummary[],
): MemberTaskGroup[] {
  const byMember = new Map<string, ScrumTask[]>();
  const unassigned: ScrumTask[] = [];

  for (const task of tasks) {
    if (!task.assigneeId) {
      unassigned.push(task);
    } else {
      const list = byMember.get(task.assigneeId) ?? [];
      list.push(task);
      byMember.set(task.assigneeId, list);
    }
  }

  const groups: MemberTaskGroup[] = members
    .map((member) => ({
      key: member.id,
      label: member.name,
      subtitle: member.roleTitle,
      tasks: byMember.get(member.id) ?? [],
    }))
    .filter((group) => group.tasks.length > 0);

  // Inclui eventuais membros inativos que ainda possuem tasks na sprint
  for (const [assigneeId, memberTasks] of byMember.entries()) {
    if (!members.some((m) => m.id === assigneeId)) {
      const assignee = memberTasks[0]?.assignee;
      groups.push({
        key: assigneeId,
        label: assignee?.name ?? 'Membro',
        subtitle: assignee?.roleTitle,
        tasks: memberTasks,
      });
    }
  }

  if (unassigned.length > 0) {
    groups.push({
      key: 'unassigned',
      label: 'Sem responsável',
      subtitle: 'Aguardando atribuição',
      tasks: unassigned,
    });
  }

  return groups;
}
