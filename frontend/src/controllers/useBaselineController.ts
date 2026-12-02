import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchWorkspaceBaseline,
  resetWorkspaceBaseline,
  saveWorkspaceBaseline,
  simulateDefaultMemberCapacity,
  validateBaselineEntries,
} from '../models/baselineModel';
import type { EffortBaselineEntry } from '../models/types';
import {
  AUTH_QUERY_KEY,
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

export function useBaselineController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const [workspaceName, setWorkspaceName] = useState('');
  const [defaultSprintDays, setDefaultSprintDays] = useState(10);
  const [defaultHoursPerDay, setDefaultHoursPerDay] = useState(8);
  const [defaultFocusFactor, setDefaultFocusFactor] = useState(0.7);
  const [hoursPerStoryPoint, setHoursPerStoryPoint] = useState(4);
  const [effortBaselines, setEffortBaselines] = useState<EffortBaselineEntry[]>([]);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const baselineQuery = useQuery({
    queryKey: ['workspace-baseline', activeWorkspaceId],
    queryFn: () => fetchWorkspaceBaseline(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  useEffect(() => {
    if (!baselineQuery.data) return;
    setWorkspaceName(baselineQuery.data.workspaceName);
    setDefaultSprintDays(baselineQuery.data.defaultSprintDays);
    setDefaultHoursPerDay(baselineQuery.data.defaultHoursPerDay);
    setDefaultFocusFactor(baselineQuery.data.defaultFocusFactor);
    setHoursPerStoryPoint(baselineQuery.data.hoursPerStoryPoint);
    setEffortBaselines(baselineQuery.data.effortBaselines);
  }, [baselineQuery.data]);

  const livePreview = useMemo(
    () =>
      simulateDefaultMemberCapacity({
        defaultSprintDays,
        defaultHoursPerDay,
        defaultFocusFactor,
        hoursPerStoryPoint,
      }),
    [defaultSprintDays, defaultHoursPerDay, defaultFocusFactor, hoursPerStoryPoint],
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      saveWorkspaceBaseline(activeWorkspaceId!, {
        workspaceName: workspaceName.trim() || undefined,
        defaultSprintDays,
        defaultHoursPerDay,
        defaultFocusFactor,
        hoursPerStoryPoint,
        effortBaselines,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['workspace-baseline', activeWorkspaceId], updated);
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      setFeedback({
        type: 'success',
        message:
          'Baseline e coeficientes de foco salvos. Sprints em Planejamento e Backlog foram atualizados.',
      });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(
          error,
          'Não foi possível salvar a configuração de baseline.',
        ),
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => resetWorkspaceBaseline(activeWorkspaceId!),
    onSuccess: (updated) => {
      queryClient.setQueryData(['workspace-baseline', activeWorkspaceId], updated);
      setFeedback({
        type: 'success',
        message: 'Tabela de equivalência restaurada para o padrão Fibonacci.',
      });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(
          error,
          'Não foi possível restaurar a tabela padrão.',
        ),
      });
    },
  });

  function updateEntry(
    index: number,
    field: keyof EffortBaselineEntry,
    value: number,
  ) {
    setFeedback(null);
    setEffortBaselines((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  }

  function addEntry() {
    setFeedback(null);
    const maxPoints = effortBaselines.reduce(
      (max, item) => Math.max(max, item.storyPoints),
      0,
    );
    const nextPoints = maxPoints > 0 ? maxPoints + 1 : 1;
    setEffortBaselines((prev) => [
      ...prev,
      {
        storyPoints: nextPoints,
        estimatedHours: Math.round(nextPoints * hoursPerStoryPoint * 10) / 10,
      },
    ]);
  }

  function removeEntry(index: number) {
    setFeedback(null);
    setEffortBaselines((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave() {
    setFeedback(null);
    const validationError = validateBaselineEntries(effortBaselines);
    if (validationError) {
      setFeedback({ type: 'error', message: validationError });
      return;
    }
    await saveMutation.mutateAsync();
  }

  async function handleReset() {
    setFeedback(null);
    await resetMutation.mutateAsync();
  }

  return {
    workspaceName,
    setWorkspaceName,
    defaultSprintDays,
    setDefaultSprintDays,
    defaultHoursPerDay,
    setDefaultHoursPerDay,
    defaultFocusFactor,
    setDefaultFocusFactor,
    hoursPerStoryPoint,
    setHoursPerStoryPoint,
    effortBaselines,
    livePreview,
    feedback,
    isLoading: baselineQuery.isLoading,
    loadError: baselineQuery.error
      ? getReadableErrorMessage(
          baselineQuery.error,
          'Erro ao carregar configurações de baseline.',
        )
      : null,
    isSaving: saveMutation.isPending,
    isResetting: resetMutation.isPending,
    updateEntry,
    addEntry,
    removeEntry,
    handleSave,
    handleReset,
  };
}
