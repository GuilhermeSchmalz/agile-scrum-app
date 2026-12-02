import { apiRequest } from './apiClient';
import type {
  BaselineDetail,
  DefaultMemberCapacityPreview,
  EffortBaselineEntry,
  UpdateBaselinePayload,
} from './types';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function fetchWorkspaceBaseline(workspaceId: string): Promise<BaselineDetail> {
  return apiRequest<BaselineDetail>(`/workspaces/${workspaceId}/baseline`);
}

export function saveWorkspaceBaseline(
  workspaceId: string,
  payload: UpdateBaselinePayload,
): Promise<BaselineDetail> {
  return apiRequest<BaselineDetail>(`/workspaces/${workspaceId}/baseline`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function resetWorkspaceBaseline(workspaceId: string): Promise<BaselineDetail> {
  return apiRequest<BaselineDetail>(`/workspaces/${workspaceId}/baseline/reset`, {
    method: 'POST',
  });
}

export function simulateDefaultMemberCapacity(params: {
  defaultSprintDays: number;
  defaultHoursPerDay: number;
  defaultFocusFactor: number;
  hoursPerStoryPoint: number;
}): DefaultMemberCapacityPreview {
  const safeDays = Math.max(0, params.defaultSprintDays || 0);
  const safeHours = Math.max(0, params.defaultHoursPerDay || 0);
  const safeFocus = Math.min(1, Math.max(0.1, params.defaultFocusFactor || 0.1));
  const safeRatio = Math.max(0.5, params.hoursPerStoryPoint || 0.5);

  const rawHours = round2(safeDays * safeHours);
  const focusedHours = round2(rawHours * safeFocus);
  const capacityPoints = round1(focusedHours / safeRatio);

  return {
    rawHours,
    focusedHours,
    capacityPoints,
  };
}

export function validateBaselineEntries(
  entries: EffortBaselineEntry[],
): string | null {
  if (entries.length === 0) {
    return 'Inclua pelo menos uma entrada na tabela de baseline.';
  }

  const seen = new Set<number>();
  for (const entry of entries) {
    if (!Number.isFinite(entry.storyPoints) || entry.storyPoints <= 0) {
      return 'Todos os valores de Story Points devem ser maiores que zero.';
    }
    if (!Number.isFinite(entry.estimatedHours) || entry.estimatedHours <= 0) {
      return 'Todos os valores de horas estimadas devem ser maiores que zero.';
    }
    const normalized = Math.round(entry.storyPoints * 100) / 100;
    if (seen.has(normalized)) {
      return `Pontuação duplicada na tabela: ${entry.storyPoints} pts.`;
    }
    seen.add(normalized);
  }

  return null;
}
