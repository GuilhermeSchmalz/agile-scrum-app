import { describe, expect, it } from 'vitest';
import {
  simulateDefaultMemberCapacity,
  validateBaselineEntries,
} from './baselineModel';

describe('baselineModel (Frontend US-02 Helpers)', () => {
  it('simula horas brutas, horas focadas e pontos do membro padrão em tempo real', () => {
    const preview = simulateDefaultMemberCapacity({
      defaultSprintDays: 10,
      defaultHoursPerDay: 8,
      defaultFocusFactor: 0.7,
      hoursPerStoryPoint: 4,
    });

    expect(preview).toEqual({
      rawHours: 80,
      focusedHours: 56,
      capacityPoints: 14,
    });
  });

  it('valida entradas da tabela de baseline detectando duplicatas e valores inválidos', () => {
    expect(
      validateBaselineEntries([
        { storyPoints: 1, estimatedHours: 2 },
        { storyPoints: 3, estimatedHours: 6 },
      ]),
    ).toBeNull();

    expect(
      validateBaselineEntries([
        { storyPoints: 2, estimatedHours: 4 },
        { storyPoints: 2, estimatedHours: 5 },
      ]),
    ).toContain('duplicada');

    expect(
      validateBaselineEntries([{ storyPoints: 0, estimatedHours: 2 }]),
    ).toContain('maiores que zero');

    expect(validateBaselineEntries([])).toContain('pelo menos uma entrada');
  });
});
