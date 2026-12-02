import { apiRequest } from './apiClient';
import type {
  CreateMemberPayload,
  TeamMemberItem,
  UpdateMemberPayload,
} from './types';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function fetchWorkspaceMembers(
  workspaceId: string,
  includeInactive: boolean,
): Promise<TeamMemberItem[]> {
  const qs = includeInactive ? '?includeInactive=true' : '';
  return apiRequest<TeamMemberItem[]>(`/workspaces/${workspaceId}/members${qs}`);
}

export function createWorkspaceMember(
  workspaceId: string,
  payload: CreateMemberPayload,
): Promise<TeamMemberItem> {
  return apiRequest<TeamMemberItem>(`/workspaces/${workspaceId}/members`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWorkspaceMember(
  workspaceId: string,
  memberId: string,
  payload: UpdateMemberPayload,
): Promise<TeamMemberItem> {
  return apiRequest<TeamMemberItem>(
    `/workspaces/${workspaceId}/members/${memberId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export function previewMemberDefaultCapacity(params: {
  sprintDays: number;
  hoursPerDay: number;
  focusFactor: number;
  hoursPerStoryPoint: number;
}) {
  const rawHours = round2(Math.max(0, params.sprintDays * params.hoursPerDay));
  const clampedFocus = Math.min(1, Math.max(0.1, params.focusFactor));
  const focusedHours = round2(rawHours * clampedFocus);
  const points = round1(focusedHours / Math.max(0.5, params.hoursPerStoryPoint));
  return { rawHours, focusedHours, points };
}
