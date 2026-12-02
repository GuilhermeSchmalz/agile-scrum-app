import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  createWorkspaceMember,
  fetchWorkspaceMembers,
  previewMemberDefaultCapacity,
  updateWorkspaceMember,
} from '../models/memberModel';
import type { TeamMemberItem } from '../models/types';
import {
  getReadableErrorMessage,
  useAuthController,
} from './useAuthController';

export function useTeamController() {
  const queryClient = useQueryClient();
  const { activeWorkspace, activeWorkspaceId } = useAuthController();

  const [includeInactive, setIncludeInactive] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [defaultHoursPerDay, setDefaultHoursPerDay] = useState(
    activeWorkspace?.defaultHoursPerDay ?? 8,
  );
  const [useCustomFocus, setUseCustomFocus] = useState(false);
  const [customFocusFactor, setCustomFocusFactor] = useState(
    activeWorkspace?.defaultFocusFactor ?? 0.7,
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const membersQuery = useQuery({
    queryKey: ['workspace-members', activeWorkspaceId, includeInactive],
    queryFn: () => fetchWorkspaceMembers(activeWorkspaceId!, includeInactive),
    enabled: Boolean(activeWorkspaceId),
  });

  const workspaceFocus = activeWorkspace?.defaultFocusFactor ?? 0.7;
  const workspaceSprintDays = activeWorkspace?.defaultSprintDays ?? 10;
  const hoursPerStoryPoint = activeWorkspace?.hoursPerStoryPoint ?? 4;

  const formPreview = useMemo(
    () =>
      previewMemberDefaultCapacity({
        sprintDays: workspaceSprintDays,
        hoursPerDay: defaultHoursPerDay,
        focusFactor: useCustomFocus ? customFocusFactor : workspaceFocus,
        hoursPerStoryPoint,
      }),
    [
      workspaceSprintDays,
      defaultHoursPerDay,
      useCustomFocus,
      customFocusFactor,
      workspaceFocus,
      hoursPerStoryPoint,
    ],
  );

  function resetForm() {
    setEditingMemberId(null);
    setName('');
    setRoleTitle('');
    setDefaultHoursPerDay(activeWorkspace?.defaultHoursPerDay ?? 8);
    setUseCustomFocus(false);
    setCustomFocusFactor(workspaceFocus);
  }

  function startEditing(member: TeamMemberItem) {
    setFeedback(null);
    setEditingMemberId(member.id);
    setName(member.name);
    setRoleTitle(member.roleTitle);
    setDefaultHoursPerDay(member.defaultHoursPerDay);
    setUseCustomFocus(!member.inheritsWorkspaceFocus);
    setCustomFocusFactor(member.effectiveFocusFactor);
  }

  const createMutation = useMutation({
    mutationFn: () =>
      createWorkspaceMember(activeWorkspaceId!, {
        name: name.trim(),
        roleTitle: roleTitle.trim(),
        defaultHoursPerDay,
        defaultFocusFactor: useCustomFocus ? customFocusFactor : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-capacity'] });
      resetForm();
      setFeedback({ type: 'success', message: 'Membro cadastrado com sucesso.' });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao cadastrar membro.'),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (params: {
      memberId: string;
      payload: Parameters<typeof updateWorkspaceMember>[2];
    }) => updateWorkspaceMember(activeWorkspaceId!, params.memberId, params.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
      queryClient.invalidateQueries({ queryKey: ['sprint-capacity'] });
      resetForm();
      setFeedback({ type: 'success', message: 'Membro atualizado com sucesso.' });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(error, 'Erro ao atualizar membro.'),
      });
    },
  });

  async function handleSubmit() {
    setFeedback(null);
    if (editingMemberId) {
      await updateMutation.mutateAsync({
        memberId: editingMemberId,
        payload: {
          name: name.trim(),
          roleTitle: roleTitle.trim(),
          defaultHoursPerDay,
          defaultFocusFactor: useCustomFocus ? customFocusFactor : null,
        },
      });
    } else {
      await createMutation.mutateAsync();
    }
  }

  async function toggleMemberActive(member: TeamMemberItem) {
    setFeedback(null);
    await updateMutation.mutateAsync({
      memberId: member.id,
      payload: { isActive: !member.isActive },
    });
  }

  return {
    members: membersQuery.data ?? [],
    isLoading: membersQuery.isLoading,
    loadError: membersQuery.error
      ? getReadableErrorMessage(membersQuery.error, 'Erro ao listar membros.')
      : null,
    includeInactive,
    setIncludeInactive,
    editingMemberId,
    name,
    setName,
    roleTitle,
    setRoleTitle,
    defaultHoursPerDay,
    setDefaultHoursPerDay,
    useCustomFocus,
    setUseCustomFocus,
    customFocusFactor,
    setCustomFocusFactor,
    workspaceFocus,
    workspaceSprintDays,
    formPreview,
    feedback,
    isSubmitting: createMutation.isPending || updateMutation.isPending,
    startEditing,
    resetForm,
    handleSubmit,
    toggleMemberActive,
  };
}
