import { apiRequest } from './apiClient';
import type {
  CreateSprintPayload,
  PlanningBoardDetail,
  SprintCapacityDetail,
  SprintCapacityViewModel,
  SprintSummary,
  StartSprintWarning,
  UpsertSprintCapacityPayload,
} from './types';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function fetchWorkspaceSprints(
  workspaceId: string,
): Promise<SprintSummary[]> {
  return apiRequest<SprintSummary[]>(`/workspaces/${workspaceId}/sprints`);
}

export function createWorkspaceSprint(
  workspaceId: string,
  payload: CreateSprintPayload,
): Promise<SprintSummary> {
  return apiRequest<SprintSummary>(`/workspaces/${workspaceId}/sprints`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchSprintCapacity(
  workspaceId: string,
  sprintId: string,
): Promise<SprintCapacityDetail> {
  return apiRequest<SprintCapacityDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/capacity`,
  );
}

export function saveSprintMemberCapacity(
  workspaceId: string,
  sprintId: string,
  memberId: string,
  payload: UpsertSprintCapacityPayload,
): Promise<SprintCapacityDetail> {
  return apiRequest<SprintCapacityDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/capacity/${memberId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
}

export function removeSprintMemberCapacity(
  workspaceId: string,
  sprintId: string,
  memberId: string,
): Promise<SprintCapacityDetail> {
  return apiRequest<SprintCapacityDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/capacity/${memberId}`,
    {
      method: 'DELETE',
    },
  );
}

export function fetchSprintPlanningBoard(
  workspaceId: string,
  sprintId: string,
): Promise<PlanningBoardDetail> {
  return apiRequest<PlanningBoardDetail>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/planning`,
  );
}

export function updateWorkspaceSprint(
  workspaceId: string,
  sprintId: string,
  payload: {
    name?: string;
    goal?: string | null;
    startDate?: string;
    endDate?: string;
    workingDays?: number;
  },
): Promise<SprintSummary> {
  return apiRequest<SprintSummary>(
    `/workspaces/${workspaceId}/sprints/${sprintId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export function startWorkspaceSprint(
  workspaceId: string,
  sprintId: string,
  payload: { goal?: string | null },
): Promise<SprintSummary> {
  return apiRequest<SprintSummary>(
    `/workspaces/${workspaceId}/sprints/${sprintId}/start`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function buildClientStartWarnings(
  summary: SprintCapacityViewModel,
): StartSprintWarning[] {
  const warnings: StartSprintWarning[] = [];

  if (summary.status === 'OVERLOADED') {
    warnings.push({
      code: 'SPRINT_OVERLOADED',
      message: `A sprint está acima da capacidade total (${summary.committedPoints}/${summary.totalCapacityPoints} pts · ${summary.utilizationPercent}%).`,
    });
  }

  const overloadedMembers = summary.memberLoads.filter(
    (m) => m.status === 'OVERLOADED',
  );
  if (overloadedMembers.length > 0) {
    warnings.push({
      code: 'MEMBER_OVERLOADED',
      message: `Membro(s) acima da capacidade individual: ${overloadedMembers
        .map((m) => `${m.memberName} (${m.utilizationPercent}%)`)
        .join(', ')}.`,
    });
  }

  if (summary.unestimatedTaskCount > 0) {
    warnings.push({
      code: 'UNESTIMATED_TASKS',
      message: `Há ${summary.unestimatedTaskCount} task(s) sem estimativa de Story Points.`,
    });
  }

  if (summary.unassignedTaskCount > 0) {
    warnings.push({
      code: 'UNASSIGNED_TASKS',
      message: `Há ${summary.unassignedTaskCount} task(s) sem responsável atribuído (${summary.unassignedPoints} pts).`,
    });
  }

  return warnings;
}

export function countBusinessDaysIso(startIso: string, endIso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(endIso)) {
    return 0;
  }

  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const start = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));

  if (end < start) return 0;

  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

export function previewSprintMemberRow(params: {
  availableDays: number;
  hoursPerDay: number;
  focusFactor: number;
  hoursPerStoryPoint: number;
  manualPointsOverride: number | null;
}) {
  const rawHours = round2(Math.max(0, params.availableDays * params.hoursPerDay));
  const focusedHours = round2(
    rawHours * Math.min(1, Math.max(0.1, params.focusFactor)),
  );
  const calculatedPoints = round1(
    focusedHours / Math.max(0.5, params.hoursPerStoryPoint),
  );
  const effectivePoints =
    params.manualPointsOverride !== null
      ? round1(Math.max(0, params.manualPointsOverride))
      : calculatedPoints;

  return { rawHours, focusedHours, calculatedPoints, effectivePoints };
}
