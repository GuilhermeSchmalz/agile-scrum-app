import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import {
  createSprintImpediment,
  deleteSprintImpediment,
  fetchDailyBoard,
  groupTasksByMember,
  updateSprintImpediment,
} from '../models/ceremonyModel';
import { fetchWorkspaceSprints } from '../models/sprintModel';
import { updateWorkspaceTask } from '../models/taskModel';
import type {
  DailyBoardDetail,
  ImpedimentStatus,
  TaskStatus,
} from '../models/types';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

const DAILY_TIMER_DEFAULT_SECONDS = 15 * 60;

export function useDailyController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<'status' | 'member'>('status');

  // Timer regressivo 15 min
  const [timerSeconds, setTimerSeconds] = useState(DAILY_TIMER_DEFAULT_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Novo impedimento
  const [impedimentDesc, setImpedimentDesc] = useState('');
  const [impedimentTaskId, setImpedimentTaskId] = useState('');
  const [impedimentMemberId, setImpedimentMemberId] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning]);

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
        list.find((s) => s.status === 'ACTIVE') ??
        list.find((s) => s.status === 'PLANNING') ??
        list[0];
      setSelectedSprintId(preferred.id);
    }
  }, [sprintsQuery.data, selectedSprintId]);

  const dailyQueryKey = useMemo(
    () => ['sprint-daily', activeWorkspaceId, selectedSprintId] as const,
    [activeWorkspaceId, selectedSprintId],
  );

  const dailyQuery = useQuery({
    queryKey: dailyQueryKey,
    queryFn: () => fetchDailyBoard(activeWorkspaceId!, selectedSprintId!),
    enabled: Boolean(activeWorkspaceId && selectedSprintId),
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: (params: { taskId: string; status: TaskStatus }) =>
      updateWorkspaceTask(activeWorkspaceId!, params.taskId, {
        status: params.status,
      }),
    onMutate: async ({ taskId, status }) => {
      setFeedback(null);
      await queryClient.cancelQueries({ queryKey: dailyQueryKey });
      const previous = queryClient.getQueryData<DailyBoardDetail>(dailyQueryKey);
      if (previous) {
        const nextTasks = previous.tasks.map((t) =>
          t.id === taskId ? { ...t, status } : t,
        );
        const totalPoints = nextTasks.reduce(
          (sum, t) => sum + (t.effortPoints ?? 0),
          0,
        );
        const deliveredPoints = nextTasks
          .filter((t) => t.status === 'DONE')
          .reduce((sum, t) => sum + (t.effortPoints ?? 0), 0);
        const inProgressPoints = nextTasks
          .filter((t) => t.status === 'IN_PROGRESS')
          .reduce((sum, t) => sum + (t.effortPoints ?? 0), 0);
        const todoPoints = nextTasks
          .filter((t) => t.status === 'TODO')
          .reduce((sum, t) => sum + (t.effortPoints ?? 0), 0);
        const completionPercent =
          totalPoints > 0
            ? Math.round((deliveredPoints / totalPoints) * 1000) / 10
            : 0;

        queryClient.setQueryData<DailyBoardDetail>(dailyQueryKey, {
          ...previous,
          tasks: nextTasks,
          progress: {
            totalPoints,
            deliveredPoints,
            inProgressPoints,
            todoPoints,
            completionPercent,
          },
        });
      }
      return { previous };
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(dailyQueryKey, ctx.previous);
      }
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(
          error,
          'Não foi possível atualizar o status da task.',
        ),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: dailyQueryKey });
      queryClient.invalidateQueries({ queryKey: ['sprint-review'] });
    },
  });

  const createImpedimentMutation = useMutation({
    mutationFn: () =>
      createSprintImpediment(activeWorkspaceId!, selectedSprintId!, {
        description: impedimentDesc.trim(),
        taskId: impedimentTaskId || null,
        teamMemberId: impedimentMemberId || null,
      }),
    onSuccess: () => {
      setImpedimentDesc('');
      setImpedimentTaskId('');
      setImpedimentMemberId('');
      queryClient.invalidateQueries({ queryKey: dailyQueryKey });
      setFeedback({ type: 'success', message: 'Impedimento registrado.' });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao registrar impedimento.'),
      });
    },
  });

  const toggleImpedimentMutation = useMutation({
    mutationFn: (params: { id: string; status: ImpedimentStatus }) =>
      updateSprintImpediment(
        activeWorkspaceId!,
        selectedSprintId!,
        params.id,
        { status: params.status },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dailyQueryKey });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao atualizar impedimento.'),
      });
    },
  });

  const deleteImpedimentMutation = useMutation({
    mutationFn: (impedimentId: string) =>
      deleteSprintImpediment(
        activeWorkspaceId!,
        selectedSprintId!,
        impedimentId,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dailyQueryKey });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao excluir impedimento.'),
      });
    },
  });

  const board = dailyQuery.data ?? null;

  const memberGroups = useMemo(
    () =>
      board ? groupTasksByMember(board.tasks, board.members) : [],
    [board],
  );

  return {
    sprints: sprintsQuery.data ?? [],
    selectedSprintId,
    setSelectedSprintId,
    board,
    memberGroups,
    groupBy,
    setGroupBy,
    isLoading: sprintsQuery.isLoading || dailyQuery.isLoading,
    timerSeconds,
    isTimerRunning,
    toggleTimer: () => setIsTimerRunning((prev) => !prev),
    resetTimer: () => {
      setIsTimerRunning(false);
      setTimerSeconds(DAILY_TIMER_DEFAULT_SECONDS);
    },
    impedimentDesc,
    setImpedimentDesc,
    impedimentTaskId,
    setImpedimentTaskId,
    impedimentMemberId,
    setImpedimentMemberId,
    feedback,
    isCreatingImpediment: createImpedimentMutation.isPending,
    updateTaskStatus: (taskId: string, status: TaskStatus) =>
      updateTaskStatusMutation.mutate({ taskId, status }),
    createImpediment: () => createImpedimentMutation.mutateAsync(),
    toggleImpedimentStatus: (id: string, current: ImpedimentStatus) =>
      toggleImpedimentMutation.mutateAsync({
        id,
        status: current === 'OPEN' ? 'RESOLVED' : 'OPEN',
      }),
    deleteImpediment: (id: string) => deleteImpedimentMutation.mutateAsync(id),
  };
}
