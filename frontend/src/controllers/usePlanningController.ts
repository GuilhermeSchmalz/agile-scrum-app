import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import {
  computeSprintCapacity,
  convertPointsToHours,
} from '../models/capacityModel';
import {
  buildClientStartWarnings,
  fetchSprintPlanningBoard,
  fetchWorkspaceSprints,
  startWorkspaceSprint,
  updateWorkspaceSprint,
} from '../models/sprintModel';
import { updateWorkspaceTask } from '../models/taskModel';
import type {
  PlanningBoardDetail,
  ScrumTask,
  UpdateTaskPayload,
} from '../models/types';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

function rebuildBoardOptimistically(
  board: PlanningBoardDetail,
  taskId: string,
  payload: UpdateTaskPayload,
): PlanningBoardDetail {
  const { hoursPerStoryPoint, effortBaselines } = board.baseline;
  const allTasks = [...board.backlogTasks, ...board.sprintTasks];
  const target = allTasks.find((t) => t.id === taskId);
  if (!target) return board;

  const nextPoints =
    payload.effortPoints !== undefined ? payload.effortPoints : target.effortPoints;
  const nextEstimatedHours =
    payload.effortPoints !== undefined
      ? nextPoints !== null
        ? convertPointsToHours(nextPoints, hoursPerStoryPoint, effortBaselines)
        : null
      : target.estimatedHours;

  const updatedTask: ScrumTask = {
    ...target,
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
    ...(payload.status !== undefined ? { status: payload.status } : {}),
    ...(payload.assigneeId !== undefined
      ? { assigneeId: payload.assigneeId }
      : {}),
    ...(payload.sprintId !== undefined ? { sprintId: payload.sprintId } : {}),
    effortPoints: nextPoints,
    estimatedHours: nextEstimatedHours,
    isUnestimated: nextPoints === null || nextPoints <= 0,
  };

  const remainingBacklog = board.backlogTasks.filter((t) => t.id !== taskId);
  const remainingSprint = board.sprintTasks.filter((t) => t.id !== taskId);

  const nextBacklogTasks =
    updatedTask.sprintId === null
      ? [...remainingBacklog, updatedTask].sort(
          (a, b) => a.orderIndex - b.orderIndex,
        )
      : remainingBacklog;

  const nextSprintTasks =
    updatedTask.sprintId === board.sprint.id
      ? [...remainingSprint, updatedTask].sort(
          (a, b) => a.orderIndex - b.orderIndex,
        )
      : remainingSprint;

  const capacitySummary = computeSprintCapacity(
    board.members,
    nextSprintTasks,
    hoursPerStoryPoint,
    effortBaselines,
  );

  return {
    ...board,
    backlogTasks: nextBacklogTasks,
    sprintTasks: nextSprintTasks,
    capacitySummary,
    startWarnings: buildClientStartWarnings(capacitySummary),
  };
}

export function usePlanningController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null);
  const [sprintGoal, setSprintGoal] = useState('');
  const [showStartModal, setShowStartModal] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const sprintsQuery = useQuery({
    queryKey: ['workspace-sprints', activeWorkspaceId],
    queryFn: () => fetchWorkspaceSprints(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  useEffect(() => {
    const list = sprintsQuery.data ?? [];
    if (list.length === 0) {
      setSelectedSprintId(null);
      return;
    }
    if (!selectedSprintId || !list.some((s) => s.id === selectedSprintId)) {
      const preferred =
        list.find((s) => s.status === 'PLANNING') ??
        list.find((s) => s.status === 'ACTIVE') ??
        list[0];
      setSelectedSprintId(preferred.id);
    }
  }, [sprintsQuery.data, selectedSprintId]);

  const boardQueryKey = useMemo(
    () => ['sprint-planning', activeWorkspaceId, selectedSprintId] as const,
    [activeWorkspaceId, selectedSprintId],
  );

  const boardQuery = useQuery({
    queryKey: boardQueryKey,
    queryFn: () => fetchSprintPlanningBoard(activeWorkspaceId!, selectedSprintId!),
    enabled: Boolean(activeWorkspaceId && selectedSprintId),
  });

  useEffect(() => {
    if (boardQuery.data) {
      setSprintGoal(boardQuery.data.sprint.goal ?? '');
    }
  }, [boardQuery.data?.sprint.id, boardQuery.data?.sprint.goal]);

  const mutateTask = useMutation({
    mutationFn: (params: { taskId: string; payload: UpdateTaskPayload }) =>
      updateWorkspaceTask(activeWorkspaceId!, params.taskId, params.payload),
    onMutate: async ({ taskId, payload }) => {
      setFeedback(null);
      await queryClient.cancelQueries({ queryKey: boardQueryKey });
      const previous =
        queryClient.getQueryData<PlanningBoardDetail>(boardQueryKey);

      if (previous) {
        queryClient.setQueryData(
          boardQueryKey,
          rebuildBoardOptimistically(previous, taskId, payload),
        );
      }

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(boardQueryKey, context.previous);
      }
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(
          error,
          'Não foi possível atualizar a task. Alteração revertida.',
        ),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: boardQueryKey });
      queryClient.invalidateQueries({ queryKey: ['workspace-tasks'] });
    },
  });

  const saveGoalMutation = useMutation({
    mutationFn: () =>
      updateWorkspaceSprint(activeWorkspaceId!, selectedSprintId!, {
        goal: sprintGoal.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: boardQueryKey });
      queryClient.invalidateQueries({ queryKey: ['workspace-sprints'] });
      setFeedback({ type: 'success', message: 'Sprint Goal salvo.' });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao salvar Sprint Goal.'),
      });
    },
  });

  const startSprintMutation = useMutation({
    mutationFn: () =>
      startWorkspaceSprint(activeWorkspaceId!, selectedSprintId!, {
        goal: sprintGoal.trim() || null,
      }),
    onSuccess: (started) => {
      setShowStartModal(false);
      queryClient.invalidateQueries({ queryKey: boardQueryKey });
      queryClient.invalidateQueries({ queryKey: ['workspace-sprints'] });
      setFeedback({
        type: 'success',
        message: `Sprint "${started.name}" iniciada! Snapshot congelado em ${started.plannedPointsSnapshot ?? 0} pts.`,
      });
    },
    onError: (error) => {
      setShowStartModal(false);
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao iniciar a sprint.'),
      });
    },
  });

  const board = boardQuery.data ?? null;
  const canEditBoard = board ? board.sprint.status !== 'COMPLETED' : false;
  const canStartSprint = board ? board.sprint.status === 'PLANNING' : false;

  function moveTaskToSprint(taskId: string) {
    if (!selectedSprintId || !canEditBoard) return;
    mutateTask.mutate({ taskId, payload: { sprintId: selectedSprintId } });
  }

  function moveTaskToBacklog(taskId: string) {
    if (!canEditBoard) return;
    mutateTask.mutate({ taskId, payload: { sprintId: null } });
  }

  function assignTaskMember(taskId: string, assigneeId: string | null) {
    if (!canEditBoard) return;
    mutateTask.mutate({ taskId, payload: { assigneeId } });
  }

  function updateTaskPoints(taskId: string, effortPoints: number | null) {
    if (!canEditBoard) return;
    mutateTask.mutate({ taskId, payload: { effortPoints } });
  }

  function getEstimatedHours(points: number | null) {
    if (!board) return 0;
    return convertPointsToHours(
      points,
      board.baseline.hoursPerStoryPoint,
      board.baseline.effortBaselines,
    );
  }

  return {
    sprints: sprintsQuery.data ?? [],
    selectedSprintId,
    setSelectedSprintId,
    board,
    sprintGoal,
    setSprintGoal,
    isGoalDirty: (board?.sprint.goal ?? '') !== sprintGoal,
    canEditBoard,
    canStartSprint,
    isLoading: sprintsQuery.isLoading || boardQuery.isLoading,
    loadError: boardQuery.error
      ? getReadableErrorMessage(boardQuery.error, 'Erro ao carregar Planning.')
      : null,
    feedback,
    showStartModal,
    setShowStartModal,
    isSavingGoal: saveGoalMutation.isPending,
    isStartingSprint: startSprintMutation.isPending,
    moveTaskToSprint,
    moveTaskToBacklog,
    assignTaskMember,
    updateTaskPoints,
    getEstimatedHours,
    baselinePresets:
      board?.baseline.effortBaselines.map((e) => e.storyPoints) ?? [],
    saveSprintGoal: () => saveGoalMutation.mutateAsync(),
    confirmStartSprint: () => startSprintMutation.mutateAsync(),
  };
}
