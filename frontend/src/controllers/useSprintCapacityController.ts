import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  countBusinessDaysIso,
  createWorkspaceSprint,
  fetchSprintCapacity,
  fetchWorkspaceSprints,
  removeSprintMemberCapacity,
  saveSprintMemberCapacity,
} from '../models/sprintModel';
import type {
  AvailableMemberToAdd,
  UpsertSprintCapacityPayload,
} from '../models/types';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultSprintDates() {
  const start = new Date();
  const end = new Date(start.getTime());
  end.setDate(start.getDate() + 13);
  return {
    startDate: formatIsoDate(start),
    endDate: formatIsoDate(end),
  };
}

export function useSprintCapacityController() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useAuthController();

  const defaults = getDefaultSprintDates();
  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSprintName, setNewSprintName] = useState('');
  const [newSprintGoal, setNewSprintGoal] = useState('');
  const [newStartDate, setNewStartDate] = useState(defaults.startDate);
  const [newEndDate, setNewEndDate] = useState(defaults.endDate);
  const [newWorkingDays, setNewWorkingDays] = useState(
    Math.max(1, countBusinessDaysIso(defaults.startDate, defaults.endDate)),
  );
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
      const planning = list.find((s) => s.status === 'PLANNING');
      setSelectedSprintId(planning?.id ?? list[0].id);
    }
  }, [sprintsQuery.data, selectedSprintId]);

  const capacityQuery = useQuery({
    queryKey: ['sprint-capacity', activeWorkspaceId, selectedSprintId],
    queryFn: () => fetchSprintCapacity(activeWorkspaceId!, selectedSprintId!),
    enabled: Boolean(activeWorkspaceId && selectedSprintId),
  });

  function handleDateChange(nextStart: string, nextEnd: string) {
    setNewStartDate(nextStart);
    setNewEndDate(nextEnd);
    const businessDays = countBusinessDaysIso(nextStart, nextEnd);
    if (businessDays > 0) {
      setNewWorkingDays(businessDays);
    }
  }

  const createSprintMutation = useMutation({
    mutationFn: () =>
      createWorkspaceSprint(activeWorkspaceId!, {
        name: newSprintName.trim(),
        goal: newSprintGoal.trim() || null,
        startDate: newStartDate,
        endDate: newEndDate,
        workingDays: newWorkingDays,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['workspace-sprints'] });
      setSelectedSprintId(created.id);
      setShowCreateForm(false);
      setNewSprintName('');
      setNewSprintGoal('');
      setFeedback({
        type: 'success',
        message: `Sprint "${created.name}" criada com ${created.memberCount} membro(s) ativo(s) pré-alocado(s).`,
      });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao criar sprint.'),
      });
    },
  });

  const saveCapacityMutation = useMutation({
    mutationFn: (params: {
      memberId: string;
      payload: UpsertSprintCapacityPayload;
    }) =>
      saveSprintMemberCapacity(
        activeWorkspaceId!,
        selectedSprintId!,
        params.memberId,
        params.payload,
      ),
    onSuccess: (updatedDetail) => {
      queryClient.setQueryData(
        ['sprint-capacity', activeWorkspaceId, selectedSprintId],
        updatedDetail,
      );
      queryClient.invalidateQueries({ queryKey: ['workspace-sprints'] });
      setFeedback({
        type: 'success',
        message: 'Capacidade do membro na sprint atualizada.',
      });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao salvar capacidade.'),
      });
    },
  });

  const removeCapacityMutation = useMutation({
    mutationFn: (memberId: string) =>
      removeSprintMemberCapacity(activeWorkspaceId!, selectedSprintId!, memberId),
    onSuccess: (updatedDetail) => {
      queryClient.setQueryData(
        ['sprint-capacity', activeWorkspaceId, selectedSprintId],
        updatedDetail,
      );
      queryClient.invalidateQueries({ queryKey: ['workspace-sprints'] });
      setFeedback({
        type: 'success',
        message: 'Membro removido desta sprint.',
      });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao remover membro.'),
      });
    },
  });

  async function addMemberToSprint(member: AvailableMemberToAdd) {
    if (!capacityQuery.data) return;
    setFeedback(null);
    await saveCapacityMutation.mutateAsync({
      memberId: member.id,
      payload: {
        availableDays: capacityQuery.data.sprint.workingDays,
        hoursPerDay: member.defaultHoursPerDay,
        focusFactor: member.effectiveFocusFactor,
        manualPointsOverride: null,
      },
    });
  }

  return {
    sprints: sprintsQuery.data ?? [],
    isLoadingSprints: sprintsQuery.isLoading,
    selectedSprintId,
    setSelectedSprintId,
    capacityDetail: capacityQuery.data ?? null,
    isLoadingCapacity: capacityQuery.isLoading,
    showCreateForm,
    setShowCreateForm,
    newSprintName,
    setNewSprintName,
    newSprintGoal,
    setNewSprintGoal,
    newStartDate,
    newEndDate,
    newWorkingDays,
    setNewWorkingDays,
    handleDateChange,
    feedback,
    isCreatingSprint: createSprintMutation.isPending,
    isUpdatingCapacity:
      saveCapacityMutation.isPending || removeCapacityMutation.isPending,
    createSprint: () => createSprintMutation.mutateAsync(),
    saveMemberCapacity: (memberId: string, payload: UpsertSprintCapacityPayload) =>
      saveCapacityMutation.mutateAsync({ memberId, payload }),
    removeMemberFromSprint: (memberId: string) =>
      removeCapacityMutation.mutateAsync(memberId),
    addMemberToSprint,
  };
}
