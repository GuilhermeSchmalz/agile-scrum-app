import { describe, expect, it } from 'vitest';
import { CeremonyView } from '../views/ceremonyView';
import {
  completeSprintSchema,
  computeDaysRemaining,
  computeReviewMetrics,
  createImpedimentSchema,
  createRetroCardSchema,
} from './ceremonyModel';
import { parseIsoDateUtc } from './sprintModel';

describe('ceremonyModel & CeremonyView (US-10, US-11, US-12)', () => {
  it('calcula dias restantes até o fim da sprint sem ficar negativo', () => {
    const end = parseIsoDateUtc('2026-12-18');
    expect(computeDaysRemaining(end, parseIsoDateUtc('2026-12-10'))).toBe(8);
    expect(computeDaysRemaining(end, parseIsoDateUtc('2026-12-22'))).toBe(0);
  });

  it('valida schemas de impedimento, retrospectiva e encerramento com carry-over', () => {
    expect(
      createImpedimentSchema.parse({ description: 'Aguardando acesso AWS' })
        .description,
    ).toBe('Aguardando acesso AWS');

    expect(
      createRetroCardSchema.parse({
        category: 'ACTION_ITEM',
        content: 'Automatizar deploy de staging',
      }).category,
    ).toBe('ACTION_ITEM');

    expect(
      completeSprintSchema.safeParse({
        carryOverDestination: 'NEXT_SPRINT',
      }).success,
    ).toBe(false);

    expect(
      completeSprintSchema.safeParse({
        carryOverDestination: 'NEXT_SPRINT',
        targetSprintId: '11111111-1111-4111-8111-111111111111',
      }).success,
    ).toBe(true);
  });

  it('calcula métricas da Sprint Review (Planejado vs Entregue — RN-06)', () => {
    const metrics = computeReviewMetrics({
      initialCapacityPoints: 24,
      initialCapacityHours: 96,
      plannedPointsSnapshot: 20,
      deliveredPointsRecorded: null,
      sprintStatus: 'ACTIVE',
      tasks: [
        { id: 't1', assigneeId: 'm1', effortPoints: 8, status: 'DONE' },
        { id: 't2', assigneeId: 'm1', effortPoints: 5, status: 'DONE' },
        { id: 't3', assigneeId: 'm2', effortPoints: 8, status: 'IN_PROGRESS' },
      ],
    });

    expect(metrics.currentScopePoints).toBe(21);
    expect(metrics.deliveredPoints).toBe(13);
    expect(metrics.deliveryRateVsPlannedPercent).toBe(65);
    expect(metrics.deliveryRateVsScopePercent).toBe(61.9);
  });

  it('CeremonyView.retrospective agrupa 3 colunas e inclui ações pendentes anteriores', () => {
    const now = new Date('2026-12-02T12:00:00.000Z');
    const retro = CeremonyView.retrospective({
      sprint: {
        id: 'sp-2',
        workspaceId: 'ws-1',
        name: 'Sprint 02',
        goal: null,
        startDate: parseIsoDateUtc('2026-12-07'),
        endDate: parseIsoDateUtc('2026-12-18'),
        workingDays: 10,
        status: 'ACTIVE',
        plannedPointsSnapshot: '20.00',
        initialCapacityPointsSnapshot: '22.00',
        initialCapacityHoursSnapshot: '88.00',
        deliveredPoints: null,
        startedAt: now,
        completedAt: null,
        createdAt: now,
        memberCapacities: [],
      },
      cards: [
        {
          id: 'c1',
          sprintId: 'sp-2',
          assigneeId: null,
          category: 'WENT_WELL',
          content: 'Boa comunicação na Daily',
          isCompleted: false,
          createdAt: now,
        },
        {
          id: 'c2',
          sprintId: 'sp-2',
          assigneeId: 'm1',
          category: 'ACTION_ITEM',
          content: 'Refinar histórias antes da Planning',
          isCompleted: false,
          createdAt: now,
          assignee: { id: 'm1', name: 'Ana', roleTitle: 'PO' },
        },
      ],
      members: [{ id: 'm1', name: 'Ana', roleTitle: 'PO' }],
      previousSprint: { id: 'sp-1', name: 'Sprint 01' },
      previousPendingActions: [
        {
          id: 'c0',
          sprintId: 'sp-1',
          assigneeId: null,
          category: 'ACTION_ITEM',
          content: 'Configurar alertas no CI',
          isCompleted: false,
          createdAt: now,
        },
      ],
    });

    expect(retro.columns.WENT_WELL).toHaveLength(1);
    expect(retro.columns.TO_IMPROVE).toHaveLength(0);
    expect(retro.columns.ACTION_ITEM).toHaveLength(1);
    expect(retro.previousSprint?.name).toBe('Sprint 01');
    expect(retro.previousPendingActions).toHaveLength(1);
  });
});
