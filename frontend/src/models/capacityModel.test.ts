import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BASELINE_ENTRIES,
  computeSprintCapacity,
  convertPointsToHours,
} from './capacityModel';

describe('capacityModel (Frontend Optimistic Calculator)', () => {
  it('converte pontos via tabela baseline e fallback linear', () => {
    expect(convertPointsToHours(3, 4, DEFAULT_BASELINE_ENTRIES)).toBe(6);
    expect(convertPointsToHours(6, 4, DEFAULT_BASELINE_ENTRIES)).toBe(24);
  });

  it('calcula barra consolidada e barras individuais por membro em tempo real', () => {
    const result = computeSprintCapacity(
      [
        {
          teamMemberId: 'dev-1',
          memberName: 'Carla',
          roleTitle: 'Fullstack',
          availableDays: 10,
          hoursPerDay: 8,
          focusFactor: 0.75, // 60h -> 15 pts
        },
        {
          teamMemberId: 'qa-1',
          memberName: 'Diego',
          roleTitle: 'QA',
          availableDays: 8,
          hoursPerDay: 8,
          focusFactor: 0.625, // 40h -> 10 pts
        },
      ],
      [
        {
          id: 't-1',
          sprintId: 's-1',
          assigneeId: 'dev-1',
          title: 'Autenticação e-mail/senha',
          effortPoints: 8,
          priority: 'HIGH',
          status: 'TODO',
          orderIndex: 0,
        },
        {
          id: 't-2',
          sprintId: 's-1',
          assigneeId: 'qa-1',
          title: 'Testes E2E Planning',
          effortPoints: 13,
          priority: 'HIGH',
          status: 'TODO',
          orderIndex: 1,
        },
      ],
      4,
      DEFAULT_BASELINE_ENTRIES,
    );

    expect(result.totalCapacityPoints).toBe(25);
    expect(result.committedPoints).toBe(21);
    expect(result.status).toBe('UNDER');
    expect(result.memberLoads[0]?.status).toBe('UNDER');
    expect(result.memberLoads[1]?.utilizationPercent).toBe(130);
    expect(result.memberLoads[1]?.status).toBe('OVERLOADED');
  });
});
