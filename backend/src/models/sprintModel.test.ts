import { describe, expect, it } from 'vitest';
import { SprintView } from '../views/sprintView';
import {
  buildStartSprintWarnings,
  countBusinessDays,
  createSprintSchema,
  parseIsoDateUtc,
  upsertSprintMemberCapacitySchema,
} from './sprintModel';

describe('sprintModel & SprintView (US-04 / US-05)', () => {
  it('calcula dias úteis ignorando sábados e domingos', () => {
    // 2026-12-07 (segunda) até 2026-12-18 (sexta) = 10 dias úteis
    const start = parseIsoDateUtc('2026-12-07');
    const end = parseIsoDateUtc('2026-12-18');
    expect(countBusinessDays(start, end)).toBe(10);

    // Mesmo final de semana: 2026-12-05 (sáb) até 2026-12-06 (dom) = 0 dias úteis
    expect(
      countBusinessDays(parseIsoDateUtc('2026-12-05'), parseIsoDateUtc('2026-12-06')),
    ).toBe(0);
  });

  it('rejeita sprint com endDate menor ou igual a startDate', () => {
    const invalid = createSprintSchema.safeParse({
      name: 'Sprint 01',
      startDate: '2026-12-14',
      endDate: '2026-12-14',
    });
    expect(invalid.success).toBe(false);

    const valid = createSprintSchema.parse({
      name: 'Sprint 01',
      goal: 'Entregar cadastro de membros',
      startDate: '2026-12-07',
      endDate: '2026-12-18',
    });
    expect(valid.name).toBe('Sprint 01');
  });

  it('valida payload de ajuste de capacidade individual na sprint', () => {
    const parsed = upsertSprintMemberCapacitySchema.parse({
      availableDays: 7.5,
      hoursPerDay: 8,
      focusFactor: 0.7,
      manualPointsOverride: null,
    });
    expect(parsed.availableDays).toBe(7.5);

    const invalid = upsertSprintMemberCapacitySchema.safeParse({
      availableDays: -1,
      hoursPerDay: 8,
      focusFactor: 0.7,
    });
    expect(invalid.success).toBe(false);
  });

  it('SprintView.capacityDetail consolida horas brutas, focadas e override manual', () => {
    const detail = SprintView.capacityDetail(
      {
        id: 'sp-1',
        workspaceId: 'ws-1',
        name: 'Sprint 12',
        goal: 'Capacidade real',
        startDate: parseIsoDateUtc('2026-12-07'),
        endDate: parseIsoDateUtc('2026-12-18'),
        workingDays: 10,
        status: 'PLANNING',
        plannedPointsSnapshot: null,
        initialCapacityPointsSnapshot: null,
        initialCapacityHoursSnapshot: null,
        deliveredPoints: null,
        startedAt: null,
        completedAt: null,
        createdAt: new Date('2026-12-01T12:00:00.000Z'),
        memberCapacities: [
          {
            id: 'cap-1',
            teamMemberId: 'm1',
            availableDays: '10.00',
            hoursPerDay: '8.00',
            focusFactor: '0.70',
            calculatedHours: '56.00',
            calculatedPoints: '14.00',
            manualPointsOverride: null,
            teamMember: {
              id: 'm1',
              name: 'Ana',
              roleTitle: 'Backend',
              isActive: true,
            },
          },
          {
            id: 'cap-2',
            teamMemberId: 'm2',
            availableDays: '5.00',
            hoursPerDay: '8.00',
            focusFactor: '0.75',
            calculatedHours: '30.00',
            calculatedPoints: '7.50',
            manualPointsOverride: '6.00',
            teamMember: {
              id: 'm2',
              name: 'Bruno',
              roleTitle: 'Frontend',
              isActive: true,
            },
          },
        ],
      },
      { defaultFocusFactor: '0.70', hoursPerStoryPoint: '4.00' },
      [
        {
          id: 'm3',
          name: 'Carla',
          roleTitle: 'QA',
          defaultHoursPerDay: '8.00',
          defaultFocusFactor: null,
        },
      ],
    );

    expect(detail.isEditable).toBe(true);
    expect(detail.totals).toEqual({
      rawHours: 120,
      focusedHours: 86,
      capacityPoints: 20, // 14 + 6 (override)
    });
    expect(detail.availableMembersToAdd).toHaveLength(1);
    expect(detail.availableMembersToAdd[0]?.effectiveFocusFactor).toBe(0.7);
  });

  it('buildStartSprintWarnings e SprintView.planningBoard reportam sobrecarga e pendências (RN-04)', () => {
    const now = new Date('2026-12-01T12:00:00.000Z');
    const board = SprintView.planningBoard(
      {
        id: 'sp-2',
        workspaceId: 'ws-1',
        name: 'Sprint 13',
        goal: 'Entregar Planning',
        startDate: parseIsoDateUtc('2026-12-07'),
        endDate: parseIsoDateUtc('2026-12-18'),
        workingDays: 10,
        status: 'PLANNING',
        plannedPointsSnapshot: null,
        initialCapacityPointsSnapshot: null,
        initialCapacityHoursSnapshot: null,
        deliveredPoints: null,
        startedAt: null,
        completedAt: null,
        createdAt: now,
        memberCapacities: [
          {
            id: 'cap-1',
            teamMemberId: 'm1',
            availableDays: '5.00',
            hoursPerDay: '8.00',
            focusFactor: '0.70', // 28h -> 7 pts
            calculatedHours: '28.00',
            calculatedPoints: '7.00',
            manualPointsOverride: null,
            teamMember: { id: 'm1', name: 'Ana', roleTitle: 'Dev', isActive: true },
          },
        ],
      },
      {
        defaultFocusFactor: '0.70',
        hoursPerStoryPoint: '4.00',
        effortBaselines: [{ storyPoints: '8.00', estimatedHours: '20.00' }],
      },
      [],
      [
        {
          id: 't1',
          workspaceId: 'ws-1',
          sprintId: 'sp-2',
          assigneeId: 'm1',
          title: 'Task grande',
          description: null,
          effortPoints: '8.00',
          estimatedHours: '20.00',
          priority: 'HIGH',
          status: 'TODO',
          orderIndex: 0,
          createdAt: now,
          updatedAt: now,
          assignee: { id: 'm1', name: 'Ana', roleTitle: 'Dev' },
        },
        {
          id: 't2',
          workspaceId: 'ws-1',
          sprintId: 'sp-2',
          assigneeId: null,
          title: 'Task sem dono nem pontos',
          description: null,
          effortPoints: null,
          estimatedHours: null,
          priority: 'MEDIUM',
          status: 'TODO',
          orderIndex: 1,
          createdAt: now,
          updatedAt: now,
          assignee: null,
        },
      ],
    );

    const codes = board.startWarnings.map((w) => w.code);
    expect(codes).toContain('SPRINT_OVERLOADED');
    expect(codes).toContain('MEMBER_OVERLOADED');
    expect(codes).toContain('UNESTIMATED_TASKS');
    expect(codes).toContain('UNASSIGNED_TASKS');
    expect(buildStartSprintWarnings(board.capacitySummary)).toHaveLength(4);
  });
});
