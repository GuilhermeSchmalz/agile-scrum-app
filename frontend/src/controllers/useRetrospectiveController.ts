import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import {
  createRetroCard,
  deleteRetroCard,
  fetchRetrospectiveBoard,
  updateRetroCard,
} from '../models/ceremonyModel';
import { fetchWorkspaceSprints } from '../models/sprintModel';
import type { RetroCategory } from '../models/types';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

export function useRetrospectiveController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<RetroCategory, string>>({
    WENT_WELL: '',
    TO_IMPROVE: '',
    ACTION_ITEM: '',
  });
  const [actionAssigneeId, setActionAssigneeId] = useState('');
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

  const retroQueryKey = useMemo(
    () => ['sprint-retro', activeWorkspaceId, selectedSprintId] as const,
    [activeWorkspaceId, selectedSprintId],
  );

  const retroQuery = useQuery({
    queryKey: retroQueryKey,
    queryFn: () => fetchRetrospectiveBoard(activeWorkspaceId!, selectedSprintId!),
    enabled: Boolean(activeWorkspaceId && selectedSprintId),
  });

  const createMutation = useMutation({
    mutationFn: (category: RetroCategory) =>
      createRetroCard(activeWorkspaceId!, selectedSprintId!, {
        category,
        content: drafts[category].trim(),
        assigneeId:
          category === 'ACTION_ITEM' ? actionAssigneeId || null : null,
      }),
    onSuccess: (_created, category) => {
      setDrafts((prev) => ({ ...prev, [category]: '' }));
      if (category === 'ACTION_ITEM') {
        setActionAssigneeId('');
      }
      queryClient.invalidateQueries({ queryKey: retroQueryKey });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao criar cartão.'),
      });
    },
  });

  const toggleCompletedMutation = useMutation({
    mutationFn: (params: { cardId: string; isCompleted: boolean }) =>
      updateRetroCard(activeWorkspaceId!, params.cardId, {
        isCompleted: params.isCompleted,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprint-retro'] });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao atualizar ação.'),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (cardId: string) => deleteRetroCard(activeWorkspaceId!, cardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprint-retro'] });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao excluir cartão.'),
      });
    },
  });

  return {
    sprints: sprintsQuery.data ?? [],
    selectedSprintId,
    setSelectedSprintId,
    retro: retroQuery.data ?? null,
    isLoading: sprintsQuery.isLoading || retroQuery.isLoading,
    drafts,
    setDraft: (category: RetroCategory, value: string) =>
      setDrafts((prev) => ({ ...prev, [category]: value })),
    actionAssigneeId,
    setActionAssigneeId,
    feedback,
    isSubmitting: createMutation.isPending,
    addCard: (category: RetroCategory) => createMutation.mutateAsync(category),
    toggleActionCompleted: (cardId: string, current: boolean) =>
      toggleCompletedMutation.mutateAsync({ cardId, isCompleted: !current }),
    deleteCard: (cardId: string) => deleteMutation.mutateAsync(cardId),
  };
}
