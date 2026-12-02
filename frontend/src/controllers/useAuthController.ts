import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiClientError } from '../models/apiClient';
import {
  fetchCurrentSession,
  loginWithEmail,
  logoutSession,
  registerWithEmail,
  type LoginPayload,
  type RegisterPayload,
} from '../models/authModel';
import type { AuthSession } from '../models/types';

export const AUTH_QUERY_KEY = ['auth-session'] as const;

export function getReadableErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function useAuthController() {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery<AuthSession | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        return await fetchCurrentSession();
      } catch (error) {
        if (error instanceof ApiClientError && error.statusCode === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => loginWithEmail(payload),
    onSuccess: (session) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, session);
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => registerWithEmail(payload),
    onSuccess: (session) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, session);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => logoutSession(),
    onSuccess: () => {
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.removeQueries({ queryKey: ['workspace-baseline'] });
    },
  });

  const session = sessionQuery.data ?? null;
  const activeWorkspace =
    session?.workspaces.find((ws) => ws.id === session.activeWorkspaceId) ??
    session?.workspaces[0] ??
    null;

  return {
    session,
    user: session?.user ?? null,
    activeWorkspace,
    activeWorkspaceId: activeWorkspace?.id ?? null,
    isAuthenticated: Boolean(session?.user),
    isLoadingSession: sessionQuery.isLoading,
    sessionError: sessionQuery.error
      ? getReadableErrorMessage(
          sessionQuery.error,
          'Não foi possível conectar ao servidor de autenticação.',
        )
      : null,
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    isSubmittingAuth: loginMutation.isPending || registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
  };
}
