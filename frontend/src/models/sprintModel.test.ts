import { describe, expect, it } from 'vitest';
import {
  buildClientStartWarnings,
  countBusinessDaysIso,
  previewSprintMemberRow,
} from './sprintModel';

describe('sprintModel (Frontend US-04 / US-05 Helpers)', () => {
  it('conta dias úteis entre duas datas ISO ignorando finais de semana', () => {
    expect(countBusinessDaysIso('2026-12-07', '2026-12-18')).toBe(10);
    expect(countBusinessDaysIso('2026-12-18', '2026-12-07')).toBe(0);
    expect(countBusinessDaysIso('invalida', '2026-12-18')).toBe(0);
  });

  it('calcula prévia de linha de capacidade com e sem override manual', () => {
    const auto = previewSprintMemberRow({
      availableDays: 8,
      hoursPerDay: 8,
      focusFactor: 0.75,
      hoursPerStoryPoint: 4,
      manualPointsOverride: null,
    });
    expect(auto).toEqual({
      rawHours: 64,
      focusedHours: 48,
      calculatedPoints: 12,
      effectivePoints: 12,
    });

    const override = previewSprintMemberRow({
      availableDays: 8,
      hoursPerDay: 8,
      focusFactor: 0.75,
      hoursPerStoryPoint: 4,
      manualPointsOverride: 9,
    });
    expect(override.calculatedPoints).toBe(12);
    expect(override.effectivePoints).toBe(9);
  });

  it('gera alertas de início de sprint para sobrecarga total, individual e pendências', () => {
    const warnings = buildClientStartWarnings({
      totalCapacityPoints: 10,
      totalCapacityHours: 40,
      committedPoints: 12,
      committedHours: 48,
      remainingPoints: -2,
      utilizationPercent: 120,
      status: 'OVERLOADED',
      unassignedPoints: 3,
      unassignedTaskCount: 1,
      unestimatedTaskCount: 1,
      memberLoads: [
        {
          teamMemberId: 'm1',
          memberName: 'Ana',
          roleTitle: 'Dev',
          capacityPoints: 10,
          capacityHours: 40,
          assignedPoints: 12,
          assignedHours: 48,
          remainingPoints: -2,
          utilizationPercent: 120,
          status: 'OVERLOADED',
        },
      ],
    });

    expect(warnings.map((w) => w.code)).toEqual([
      'SPRINT_OVERLOADED',
      'MEMBER_OVERLOADED',
      'UNESTIMATED_TASKS',
      'UNASSIGNED_TASKS',
    ]);
  });
});
