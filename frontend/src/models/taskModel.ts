import { apiRequest } from './apiClient';
import type {
  CreateTaskPayload,
  ScrumTask,
  TaskPriority,
  UpdateTaskPayload,
} from './types';

export function fetchWorkspaceTasks(
  workspaceId: string,
  params?: { scope?: 'backlog' | 'all'; sprintId?: string },
): Promise<ScrumTask[]> {
  const qs = new URLSearchParams();
  if (params?.scope) qs.set('scope', params.scope);
  if (params?.sprintId) qs.set('sprintId', params.sprintId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<ScrumTask[]>(`/workspaces/${workspaceId}/tasks${suffix}`);
}

export function createWorkspaceTask(
  workspaceId: string,
  payload: CreateTaskPayload,
): Promise<ScrumTask> {
  return apiRequest<ScrumTask>(`/workspaces/${workspaceId}/tasks`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWorkspaceTask(
  workspaceId: string,
  taskId: string,
  payload: UpdateTaskPayload,
): Promise<ScrumTask> {
  return apiRequest<ScrumTask>(`/workspaces/${workspaceId}/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function reorderWorkspaceTasks(
  workspaceId: string,
  taskIds: string[],
): Promise<{ reorderedCount: number }> {
  return apiRequest<{ reorderedCount: number }>(
    `/workspaces/${workspaceId}/tasks/reorder`,
    {
      method: 'PUT',
      body: JSON.stringify({ taskIds }),
    },
  );
}

export function deleteWorkspaceTask(
  workspaceId: string,
  taskId: string,
): Promise<{ deletedId: string }> {
  return apiRequest<{ deletedId: string }>(
    `/workspaces/${workspaceId}/tasks/${taskId}`,
    {
      method: 'DELETE',
    },
  );
}

export function filterBacklogTasks(
  tasks: ScrumTask[],
  filters: {
    search: string;
    priority: TaskPriority | 'ALL';
    onlyUnestimated: boolean;
  },
): ScrumTask[] {
  const normalizedSearch = filters.search.trim().toLowerCase();

  return tasks.filter((task) => {
    if (
      filters.onlyUnestimated &&
      task.effortPoints !== null &&
      task.effortPoints > 0
    ) {
      return false;
    }
    if (filters.priority !== 'ALL' && task.priority !== filters.priority) {
      return false;
    }
    if (normalizedSearch) {
      const hay = `${task.title} ${task.description ?? ''}`.toLowerCase();
      if (!hay.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });
}
