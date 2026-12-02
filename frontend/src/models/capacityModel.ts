import type {
  EffortBaselineEntry,
  LoadStatus,
  MemberLoadViewModel,
  ScrumTask,
  SprintCapacityViewModel,
  SprintMemberAllocation,
} from './types';

export const DEFAULT_BASELINE_ENTRIES: EffortBaselineEntry[] = [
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

export function resolveLoadStatus(utilizationPercent: number): LoadStatus {
  if (utilizationPercent > 100) return 'OVERLOADED';
  if (utilizationPercent >= 85) return 'OPTIMAL';
  return 'UNDER';
}

export function convertPointsToHours(
  effortPoints: number | null,
  hoursPerStoryPoint: number,
  baseline: EffortBaselineEntry[] = DEFAULT_BASELINE_ENTRIES,
): number {
  if (effortPoints === null || effortPoints <= 0) return 0;
  const exact = baseline.find((item) => Math.abs(item.storyPoints - effortPoints) < 1e-6);
  if (exact) return round2(exact.estimatedHours);
  return round2(effortPoints * hoursPerStoryPoint);
}

export function computeSprintCapacity(
  members: SprintMemberAllocation[],
  sprintTasks: ScrumTask[],
  hoursPerStoryPoint: number,
  baseline: EffortBaselineEntry[] = DEFAULT_BASELINE_ENTRIES,
): SprintCapacityViewModel {
  const assignedByMember = new Map<string, { points: number; hours: number }>();

  let committedPoints = 0;
  let committedHours = 0;
  let unassignedPoints = 0;
  let unassignedTaskCount = 0;
  let unestimatedTaskCount = 0;

  for (const task of sprintTasks) {
    const pts = task.effortPoints ?? 0;
    const hrs =
      task.estimatedHours !== undefined && task.estimatedHours !== null
        ? task.estimatedHours
        : convertPointsToHours(task.effortPoints, hoursPerStoryPoint, baseline);

    if (task.effortPoints === null || task.effortPoints <= 0) {
      unestimatedTaskCount += 1;
    }

    committedPoints += pts;
    committedHours += hrs;

    if (!task.assigneeId) {
      unassignedTaskCount += 1;
      unassignedPoints += pts;
    } else {
      const current = assignedByMember.get(task.assigneeId) ?? { points: 0, hours: 0 };
      assignedByMember.set(task.assigneeId, {
        points: current.points + pts,
        hours: current.hours + hrs,
      });
    }
  }

  let totalCapacityPoints = 0;
  let totalCapacityHours = 0;

  const memberLoads: MemberLoadViewModel[] = members.map((member) => {
    const focusedHours = round2(
      member.availableDays * member.hoursPerDay * member.focusFactor,
    );
    const calculatedPoints = round1(focusedHours / hoursPerStoryPoint);
    const capacityPoints =
      member.manualPointsOverride !== undefined && member.manualPointsOverride !== null
        ? round1(Math.max(0, member.manualPointsOverride))
        : calculatedPoints;

    totalCapacityPoints += capacityPoints;
    totalCapacityHours += focusedHours;

    const assigned = assignedByMember.get(member.teamMemberId) ?? { points: 0, hours: 0 };
    const assignedPoints = round1(assigned.points);
    const assignedHours = round2(assigned.hours);
    const utilizationPercent =
      capacityPoints > 0
        ? round1((assignedPoints / capacityPoints) * 100)
        : assignedPoints > 0
          ? 100.1
          : 0;

    return {
      teamMemberId: member.teamMemberId,
      memberName: member.memberName,
      roleTitle: member.roleTitle,
      capacityPoints,
      capacityHours: focusedHours,
      assignedPoints,
      assignedHours,
      remainingPoints: round1(capacityPoints - assignedPoints),
      utilizationPercent,
      status: resolveLoadStatus(utilizationPercent),
    };
  });

  const roundedTotalPoints = round1(totalCapacityPoints);
  const roundedCommittedPoints = round1(committedPoints);
  const utilizationPercent =
    roundedTotalPoints > 0
      ? round1((roundedCommittedPoints / roundedTotalPoints) * 100)
      : roundedCommittedPoints > 0
        ? 100.1
        : 0;

  return {
    totalCapacityPoints: roundedTotalPoints,
    totalCapacityHours: round2(totalCapacityHours),
    committedPoints: roundedCommittedPoints,
    committedHours: round2(committedHours),
    remainingPoints: round1(roundedTotalPoints - roundedCommittedPoints),
    utilizationPercent,
    status: resolveLoadStatus(utilizationPercent),
    unassignedPoints: round1(unassignedPoints),
    unassignedTaskCount,
    unestimatedTaskCount,
    memberLoads,
  };
}
