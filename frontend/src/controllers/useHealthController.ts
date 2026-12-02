import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../models/apiClient';
import type { HealthStatus } from '../models/types';

export function useHealthController() {
  return useQuery({
    queryKey: ['api-health'],
    queryFn: () => apiRequest<HealthStatus>('/health'),
    retry: false,
    refetchInterval: 30_000,
  });
}
