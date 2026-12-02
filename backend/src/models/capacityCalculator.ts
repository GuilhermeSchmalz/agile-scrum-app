export type LoadStatus = 'UNDER' | 'OPTIMAL' | 'OVERLOADED';

export interface EffortBaselineEntry {
  storyPoints: number;
  estimatedHours: number;
}

export interface MemberCapacityInput {
  teamMemberId: string;
  memberName: string;
  roleTitle: string;
  availableDays: number;
  hoursPerDay: number;
  focusFactor: number;
  manualPointsOverride?: number | null;
}

export interface SprintTaskEffortInput {
  id: string;
  assigneeId: string | null;
  effortPoints: number | null;
  estimatedHours?: number | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
}

export interface CalculatedMemberCapacity {
  teamMemberId: string;
  memberName: string;
  roleTitle: string;
  rawHours: number;
  focusedHours: number;
  calculatedPoints: number;
  effectivePoints: number;
  isManualOverride: boolean;
}

export interface MemberLoadBar {
  teamMemberId: string;
  memberName: string;
  roleTitle: string;
  capacityPoints: number;
  capacityHours: number;
  assignedPoints: number;
  assignedHours: number;
  remainingPoints: number;
  utilizationPercent: number;
  status: LoadStatus;
}

export interface SprintCapacitySummary {
  totalCapacityPoints: number;
  totalCapacityHours: number;
  committedPoints: number;
  committedHours: number;
  remainingPoints: number;
  utilizationPercent: number;
  status: LoadStatus;
  unassignedPoints: number;
  unassignedTaskCount: number;
  unestimatedTaskCount: number;
  memberLoads: MemberLoadBar[];
}

export const DEFAULT_EFFORT_BASELINE: EffortBaselineEntry[] = [
  { storyPoints: 1, estimatedHours: 2 },
  { storyPoints: 2, estimatedHours: 4 },
  { storyPoints: 3, estimatedHours: 6 },
  { storyPoints: 5, estimatedHours: 12 },
  { storyPoints: 8, estimatedHours: 20 },
  { storyPoints: 13, estimatedHours: 32 },
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function clampFocusFactor(focusFactor: number): number {
  if (focusFactor < 0.1 || focusFactor > 1) {
    throw new RangeError('O coeficiente de foco deve estar entre 0.10 e 1.00');
  }
  return focusFactor;
}

export function resolveLoadStatus(utilizationPercent: number): LoadStatus {
  if (utilizationPercent > 100) return 'OVERLOADED';
  if (utilizationPercent >= 85) return 'OPTIMAL';
  return 'UNDER';
}

/**
 * RN-02: Converte Story Points em horas usando tabela de baseline exata;
 * caso não haja correspondência exata, aplica fallback linear (points * hoursPerStoryPoint).
 */
export function pointsToHours(
  effortPoints: number | null,
  hoursPerStoryPoint: number,
  baselineTable: EffortBaselineEntry[] = [],
): number {
  if (effortPoints === null || effortPoints <= 0) {
    return 0;
  }
  if (hoursPerStoryPoint <= 0) {
    throw new RangeError('hoursPerStoryPoint deve ser maior que zero');
  }

  const exact = baselineTable.find(
    (entry) => Math.abs(entry.storyPoints - effortPoints) < 1e-6,
  );
  if (exact) {
    return round2(exact.estimatedHours);
  }

  return round2(effortPoints * hoursPerStoryPoint);
}

/**
 * RN-01: Calcula horas brutas, horas focadas e capacidade em pontos para um membro na sprint.
 */
export function calculateMemberCapacity(
  input: MemberCapacityInput,
  hoursPerStoryPoint: number,
): CalculatedMemberCapacity {
  if (input.availableDays < 0 || input.hoursPerDay < 0) {
    throw new RangeError('Dias disponíveis e horas por dia não podem ser negativos');
  }
  if (hoursPerStoryPoint <= 0) {
    throw new RangeError('hoursPerStoryPoint deve ser maior que zero');
  }

  const focusFactor = clampFocusFactor(input.focusFactor);
  const rawHours = round2(input.availableDays * input.hoursPerDay);
  const focusedHours = round2(rawHours * focusFactor);
  const calculatedPoints = round1(focusedHours / hoursPerStoryPoint);
  const hasOverride =
    input.manualPointsOverride !== undefined && input.manualPointsOverride !== null;
  const effectivePoints = hasOverride
    ? round1(Math.max(0, input.manualPointsOverride as number))
    : calculatedPoints;

  return {
    teamMemberId: input.teamMemberId,
    memberName: input.memberName,
    roleTitle: input.roleTitle,
    rawHours,
    focusedHours,
    calculatedPoints,
    effectivePoints,
    isManualOverride: hasOverride,
  };
}

/**
 * RF-15 / RF-16 / RN-04: Calcula resumo consolidado da Sprint e barras de carga individuais por membro.
 */
export function calculateSprintCapacitySummary(
  members: MemberCapacityInput[],
  tasks: SprintTaskEffortInput[],
  hoursPerStoryPoint: number,
  baselineTable: EffortBaselineEntry[] = [],
): SprintCapacitySummary {
  const calculatedMembers = members.map((member) =>
    calculateMemberCapacity(member, hoursPerStoryPoint),
  );

  let committedPoints = 0;
  let committedHours = 0;
  let unassignedPoints = 0;
  let unassignedTaskCount = 0;
  let unestimatedTaskCount = 0;

  const assignedByMember = new Map<string, { points: number; hours: number }>();

  for (const task of tasks) {
    const pts = task.effortPoints ?? 0;
    const hrs =
      task.estimatedHours !== undefined && task.estimatedHours !== null
        ? task.estimatedHours
        : pointsToHours(task.effortPoints, hoursPerStoryPoint, baselineTable);

    if (task.effortPoints === null || task.effortPoints <= 0) {
      unestimatedTaskCount += 1;
    }

    committedPoints += pts;
    committedHours += hrs;

    if (!task.assigneeId) {
      unassignedTaskCount += 1;
      unassignedPoints += pts;
    } else {
      const prev = assignedByMember.get(task.assigneeId) ?? { points: 0, hours: 0 };
      assignedByMember.set(task.assigneeId, {
        points: prev.points + pts,
        hours: prev.hours + hrs,
      });
    }
  }

  const memberLoads: MemberLoadBar[] = calculatedMembers.map((member) => {
    const assigned = assignedByMember.get(member.teamMemberId) ?? {
      points: 0,
      hours: 0,
    };
    const assignedPoints = round1(assigned.points);
    const assignedHours = round2(assigned.hours);
    const utilizationPercent =
      member.effectivePoints > 0
        ? round1((assignedPoints / member.effectivePoints) * 100)
        : assignedPoints > 0
          ? 100.1
          : 0;

    return {
      teamMemberId: member.teamMemberId,
      memberName: member.memberName,
      roleTitle: member.roleTitle,
      capacityPoints: member.effectivePoints,
      capacityHours: member.focusedHours,
      assignedPoints,
      assignedHours,
      remainingPoints: round1(member.effectivePoints - assignedPoints),
      utilizationPercent,
      status: resolveLoadStatus(utilizationPercent),
    };
  });

  const totalCapacityPoints = round1(
    calculatedMembers.reduce((sum, m) => sum + m.effectivePoints, 0),
  );
  const totalCapacityHours = round2(
    calculatedMembers.reduce((sum, m) => sum + m.focusedHours, 0),
  );
  const roundedCommittedPoints = round1(committedPoints);
  const roundedCommittedHours = round2(committedHours);
  const utilizationPercent =
    totalCapacityPoints > 0
      ? round1((roundedCommittedPoints / totalCapacityPoints) * 100)
      : roundedCommittedPoints > 0
        ? 100.1
        : 0;

  return {
    totalCapacityPoints,
    totalCapacityHours,
    committedPoints: roundedCommittedPoints,
    committedHours: roundedCommittedHours,
    remainingPoints: round1(totalCapacityPoints - roundedCommittedPoints),
    utilizationPercent,
    status: resolveLoadStatus(utilizationPercent),
    unassignedPoints: round1(unassignedPoints),
    unassignedTaskCount,
    unestimatedTaskCount,
    memberLoads,
  };
}

/**
 * RN-06: Velocity contabiliza apenas o esforço de tasks com status DONE.
 */
export function calculateDeliveredVelocity(tasks: SprintTaskEffortInput[]): number {
  const delivered = tasks
    .filter((task) => task.status === 'DONE')
    .reduce((sum, task) => sum + (task.effortPoints ?? 0), 0);
  return round1(delivered);
}
