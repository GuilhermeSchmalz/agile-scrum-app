import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import {
  completeSprintWithCarryOver,
  fetchReviewSummary,
} from '../models/ceremonyModel';
import { fetchWorkspaceSprints } from '../models/sprintModel';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

export function useReviewController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [carryOverDestination, setCarryOverDestination] = useState<
    'BACKLOG' | 'NEXT_SPRINT'
  >('BACKLOG');
  const [targetSprintId, setTargetSprintId] = useState<string>('');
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
        list.find((s) => s.status === 'ACTIVE') ??
        list.find((s) => s.status === 'COMPLETED') ??
        list[0];
      setSelectedSprintId(preferred.id);
    }
  }, [sprintsQuery.data, selectedSprintId]);

  const reviewQueryKey = useMemo(
    () => ['sprint-review', activeWorkspaceId, selectedSprintId] as const,
    [activeWorkspaceId, selectedSprintId],
  );

  const reviewQuery = useQuery({
    queryKey: reviewQueryKey,
    queryFn: () => fetchReviewSummary(activeWorkspaceId!, selectedSprintId!),
    enabled: Boolean(activeWorkspaceId && selectedSprintId),
  });

  useEffect(() => {
    const firstPlanning = reviewQuery.data?.planningSprintsAvailable[0];
    if (firstPlanning && !targetSprintId) {
      setTargetSprintId(firstPlanning.id);
    }
  }, [reviewQuery.data, targetSprintId]);

  const completeMutation = useMutation({
    mutationFn: () =>
      completeSprintWithCarryOver(activeWorkspaceId!, selectedSprintId!, {
        carryOverDestination,
        targetSprintId:
          carryOverDestination === 'NEXT_SPRINT' ? targetSprintId : null,
      }),
    onSuccess: (result) => {
      setShowCompleteModal(false);
      queryClient.invalidateQueries({ queryKey: reviewQueryKey });
      queryClient.invalidateQueries({ queryKey: ['workspace-sprints'] });
      queryClient.invalidateQueries({ queryKey: ['workspace-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-planning'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-daily'] });
      setFeedback({
        type: 'success',
        message: `Sprint "${result.sprint.name}" encerrada! Velocity registrada: ${result.sprint.deliveredPoints ?? 0} pts. Pendências movidas: ${result.movedPendingCount}.`,
      });
    },
    onError: (error) => {
      setShowCompleteModal(false);
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao encerrar a sprint.'),
      });
    },
  });

  return {
    sprints: sprintsQuery.data ?? [],
    selectedSprintId,
    setSelectedSprintId,
    review: reviewQuery.data ?? null,
    isLoading: sprintsQuery.isLoading || reviewQuery.isLoading,
    showCompleteModal,
    setShowCompleteModal,
    carryOverDestination,
    setCarryOverDestination,
    targetSprintId,
    setTargetSprintId,
    feedback,
    isCompleting: completeMutation.isPending,
    confirmCompleteSprint: () => completeMutation.mutateAsync(),
  };
}
