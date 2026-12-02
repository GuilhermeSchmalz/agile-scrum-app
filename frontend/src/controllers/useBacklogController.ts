import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { fetchWorkspaceBaseline } from '../models/baselineModel';
import {
  DEFAULT_BASELINE_ENTRIES,
  convertPointsToHours,
} from '../models/capacityModel';
import { fetchWorkspaceMembers } from '../models/memberModel';
import {
  createWorkspaceTask,
  deleteWorkspaceTask,
  fetchWorkspaceTasks,
  filterBacklogTasks,
  reorderWorkspaceTasks,
  updateWorkspaceTask,
} from '../models/taskModel';
import type { TaskPriority, UpdateTaskPayload } from '../models/types';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

export function useBacklogController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [effortPointsText, setEffortPointsText] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [assigneeId, setAssigneeId] = useState<string>('');

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>(
    'ALL',
  );
  const [onlyUnestimated, setOnlyUnestimated] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['workspace-tasks', activeWorkspaceId, 'backlog'],
    queryFn: () => fetchWorkspaceTasks(activeWorkspaceId!, { scope: 'backlog' }),
    enabled: Boolean(activeWorkspaceId),
  });

  const membersQuery = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId, false],
    queryFn: () => fetchWorkspaceMembers(activeWorkspaceId!, false),
    enabled: Boolean(activeWorkspaceId),
  });

  const baselineQuery = useQuery({
    queryKey: ['workspace-baseline', activeWorkspaceId],
    queryFn: () => fetchWorkspaceBaseline(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const hoursPerStoryPoint = baselineQuery.data?.hoursPerStoryPoint ?? 4;
  const effortBaselines =
    baselineQuery.data?.effortBaselines ?? DEFAULT_BASELINE_ENTRIES;

  const allBacklogTasks = tasksQuery.data ?? [];
  const filteredTasks = useMemo(
    () =>
      filterBacklogTasks(allBacklogTasks, {
        search,
        priority: priorityFilter,
        onlyUnestimated,
      }),
    [allBacklogTasks, search, priorityFilter, onlyUnestimated],
  );

  const createMutation = useMutation({
    mutationFn: () => {
      const parsedPoints =
        effortPointsText.trim() === '' ? null : Number(effortPointsText.trim());
      return createWorkspaceTask(activeWorkspaceId!, {
        title: title.trim(),
        description: description.trim() || null,
        effortPoints:
          parsedPoints !== null && Number.isFinite(parsedPoints) && parsedPoints > 0
            ? parsedPoints
            : null,
        priority,
        assigneeId: assigneeId || null,
        sprintId: null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-planning'] });
      setTitle('');
      setDescription('');
      setEffortPointsText('');
      setPriority('MEDIUM');
      setAssigneeId('');
      setFeedback({ type: 'success', message: 'Task adicionada ao Backlog.' });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao criar task.'),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (params: { taskId: string; payload: UpdateTaskPayload }) =>
      updateWorkspaceTask(activeWorkspaceId!, params.taskId, params.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-planning'] });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao atualizar task.'),
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (taskIds: string[]) =>
      reorderWorkspaceTasks(activeWorkspaceId!, taskIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-planning'] });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao reordenar backlog.'),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) =>
      deleteWorkspaceTask(activeWorkspaceId!, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-planning'] });
      setFeedback({ type: 'success', message: 'Task removida do Backlog.' });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao excluir task.'),
      });
    },
  });

  async function moveTaskOrder(taskId: string, direction: 'up' | 'down') {
    const ids = allBacklogTasks.map((t) => t.id);
    const index = ids.indexOf(taskId);
    if (index === -1) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= ids.length) return;

    const nextIds = [...ids];
    [nextIds[index], nextIds[swapIndex]] = [nextIds[swapIndex], nextIds[index]];
    await reorderMutation.mutateAsync(nextIds);
  }

  function getEstimatedHours(points: number | null) {
    return convertPointsToHours(points, hoursPerStoryPoint, effortBaselines);
  }

  return {
    tasks: filteredTasks,
    totalBacklogCount: allBacklogTasks.length,
    unestimatedCount: allBacklogTasks.filter(
      (t) => t.effortPoints === null || t.effortPoints <= 0,
    ).length,
    members: membersQuery.data ?? [],
    baselinePresets: effortBaselines.map((e) => e.storyPoints),
    getEstimatedHours,
    isLoading: tasksQuery.isLoading,
    title,
    setTitle,
    description,
    setDescription,
    effortPointsText,
    setEffortPointsText,
    priority,
    setPriority,
    assigneeId,
    setAssigneeId,
    search,
    setSearch,
    priorityFilter,
    setPriorityFilter,
    onlyUnestimated,
    setOnlyUnestimated,
    feedback,
    isCreating: createMutation.isPending,
    isMutating:
      updateMutation.isPending ||
      reorderMutation.isPending ||
      deleteMutation.isPending,
    createTask: () => createMutation.mutateAsync(),
    updateTask: (taskId: string, payload: UpdateTaskPayload) =>
      updateMutation.mutateAsync({ taskId, payload }),
    moveTaskOrder,
    deleteTask: (taskId: string) => deleteMutation.mutateAsync(taskId),
  };
}
