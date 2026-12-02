import { describe, expect, it } from 'vitest';
import { BaselineView } from '../views/baselineView';
import { updateBaselineSchema } from './baselineModel';

describe('baselineModel & BaselineView (US-02)', () => {
  it('aceita configuração válida de baseline e fator de foco', () => {
    const parsed = updateBaselineSchema.parse({
      defaultSprintDays: 10,
      defaultHoursPerDay: 8,
      defaultFocusFactor: 0.75,
      hoursPerStoryPoint: 4,
      effortBaselines: [
        { storyPoints: 1, estimatedHours: 2 },
        { storyPoints: 2, estimatedHours: 4 },
        { storyPoints: 5, estimatedHours: 12 },
      ],
    });

    expect(parsed.defaultFocusFactor).toBe(0.75);
    expect(parsed.effortBaselines).toHaveLength(3);
  });

  it('rejeita storyPoints duplicados na tabela de baseline', () => {
    const result = updateBaselineSchema.safeParse({
      defaultSprintDays: 10,
      defaultHoursPerDay: 8,
      defaultFocusFactor: 0.7,
      hoursPerStoryPoint: 4,
      effortBaselines: [
        { storyPoints: 3, estimatedHours: 6 },
        { storyPoints: 3, estimatedHours: 8 },
      ],
    });

    expect(result.success).toBe(false);
  });

  it('rejeita coeficiente de foco fora do intervalo 0.10..1.00', () => {
    const tooLow = updateBaselineSchema.safeParse({
      defaultSprintDays: 10,
      defaultHoursPerDay: 8,
      defaultFocusFactor: 0.05,
      hoursPerStoryPoint: 4,
      effortBaselines: [{ storyPoints: 1, estimatedHours: 2 }],
    });
    const tooHigh = updateBaselineSchema.safeParse({
      defaultSprintDays: 10,
      defaultHoursPerDay: 8,
      defaultFocusFactor: 1.1,
      hoursPerStoryPoint: 4,
      effortBaselines: [{ storyPoints: 1, estimatedHours: 2 }],
    });

    expect(tooLow.success).toBe(false);
    expect(tooHigh.success).toBe(false);
  });

  it('BaselineView.detail ordena baseline por pontos e calcula preview do membro padrão', () => {
    const detail = BaselineView.detail({
      id: 'ws-1',
      name: 'Time Alfa',
      defaultSprintDays: 10,
      defaultHoursPerDay: '8.00',
      defaultFocusFactor: '0.75',
      hoursPerStoryPoint: '4.00',
      effortBaselines: [
        { storyPoints: '8.00', estimatedHours: '20.00' },
        { storyPoints: '1.00', estimatedHours: '2.00' },
        { storyPoints: '3.00', estimatedHours: '6.00' },
      ],
    });

    expect(detail.effortBaselines.map((e) => e.storyPoints)).toEqual([1, 3, 8]);
    expect(detail.defaultMemberPreview).toEqual({
      rawHours: 80,
      focusedHours: 60,
      capacityPoints: 15,
    });
  });
});
