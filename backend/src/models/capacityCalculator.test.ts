import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EFFORT_BASELINE,
  calculateDeliveredVelocity,
  calculateMemberCapacity,
  calculateSprintCapacitySummary,
  pointsToHours,
} from './capacityCalculator';

describe('capacityCalculator (Model Domain Rules RN-01..RN-06)', () => {
  it('calcula horas brutas, horas focadas e capacidade em pontos corretamente (RN-01)', () => {
    const result = calculateMemberCapacity(
      {
        teamMemberId: 'm1',
        memberName: 'Ana',
        roleTitle: 'Backend',
        availableDays: 10,
        hoursPerDay: 8,
        focusFactor: 0.7,
      },
      4,
    );

    expect(result.rawHours).toBe(80);
    expect(result.focusedHours).toBe(56);
    expect(result.calculatedPoints).toBe(14);
    expect(result.effectivePoints).toBe(14);
    expect(result.isManualOverride).toBe(false);
  });

  it('aplica manualPointsOverride quando informado sem alterar horas focadas', () => {
    const result = calculateMemberCapacity(
      {
        teamMemberId: 'm2',
        memberName: 'Bruno',
        roleTitle: 'Frontend',
        availableDays: 8,
        hoursPerDay: 8,
        focusFactor: 0.75,
        manualPointsOverride: 10,
      },
      4,
    );

    expect(result.focusedHours).toBe(48);
    expect(result.calculatedPoints).toBe(12);
    expect(result.effectivePoints).toBe(10);
    expect(result.isManualOverride).toBe(true);
  });

  it('converte pontos para horas usando tabela de baseline exata com fallback linear (RN-02)', () => {
    expect(pointsToHours(5, 4, DEFAULT_EFFORT_BASELINE)).toBe(12);
    expect(pointsToHours(8, 4, DEFAULT_EFFORT_BASELINE)).toBe(20);
    // 4 não está na tabela Fibonacci -> fallback linear 4 * 4 = 16h
    expect(pointsToHours(4, 4, DEFAULT_EFFORT_BASELINE)).toBe(16);
    expect(pointsToHours(null, 4, DEFAULT_EFFORT_BASELINE)).toBe(0);
  });

  it('calcula capacidade total da sprint e barras individuais por membro sinalizando sobrecarga (RF-15/RF-16/RN-04)', () => {
    const summary = calculateSprintCapacitySummary(
      [
        {
          teamMemberId: 'm1',
          memberName: 'Ana',
          roleTitle: 'Backend',
          availableDays: 10,
          hoursPerDay: 8,
          focusFactor: 0.7, // 56h -> 14 pts
        },
        {
          teamMemberId: 'm2',
          memberName: 'Bruno',
          roleTitle: 'Frontend',
          availableDays: 5,
          hoursPerDay: 8,
          focusFactor: 0.8, // 32h -> 8 pts
        },
      ],
      [
        { id: 't1', assigneeId: 'm1', effortPoints: 8, status: 'IN_PROGRESS' },
        { id: 't2', assigneeId: 'm1', effortPoints: 5, status: 'TODO' }, // Ana = 13/14 (92.9% OPTIMAL)
        { id: 't3', assigneeId: 'm2', effortPoints: 8, status: 'DONE' },
        { id: 't4', assigneeId: 'm2', effortPoints: 2, status: 'TODO' }, // Bruno = 10/8 (125% OVERLOADED)
        { id: 't5', assigneeId: null, effortPoints: null, status: 'TODO' }, // Sem responsável e sem estimativa
      ],
      4,
      DEFAULT_EFFORT_BASELINE,
    );

    expect(summary.totalCapacityPoints).toBe(22);
    expect(summary.totalCapacityHours).toBe(88);
    expect(summary.committedPoints).toBe(23);
    expect(summary.remainingPoints).toBe(-1);
    expect(summary.status).toBe('OVERLOADED');
    expect(summary.unassignedTaskCount).toBe(1);
    expect(summary.unestimatedTaskCount).toBe(1);

    const ana = summary.memberLoads.find((m) => m.teamMemberId === 'm1');
    const bruno = summary.memberLoads.find((m) => m.teamMemberId === 'm2');

    expect(ana?.assignedPoints).toBe(13);
    expect(ana?.status).toBe('OPTIMAL');
    expect(bruno?.assignedPoints).toBe(10);
    expect(bruno?.utilizationPercent).toBe(125);
    expect(bruno?.status).toBe('OVERLOADED');
  });

  it('calcula velocity considerando apenas tasks DONE (RN-06)', () => {
    const velocity = calculateDeliveredVelocity([
      { id: 't1', assigneeId: 'm1', effortPoints: 5, status: 'DONE' },
      { id: 't2', assigneeId: 'm1', effortPoints: 8, status: 'IN_PROGRESS' },
      { id: 't3', assigneeId: 'm2', effortPoints: 3, status: 'DONE' },
      { id: 't4', assigneeId: 'm2', effortPoints: null, status: 'DONE' },
    ]);

    expect(velocity).toBe(8);
  });

  it('rejeita coeficiente de foco fora do intervalo 0.10..1.00', () => {
    expect(() =>
      calculateMemberCapacity(
        {
          teamMemberId: 'm1',
          memberName: 'Ana',
          roleTitle: 'Dev',
          availableDays: 10,
          hoursPerDay: 8,
          focusFactor: 1.2,
        },
        4,
      ),
    ).toThrow(RangeError);
  });
});
