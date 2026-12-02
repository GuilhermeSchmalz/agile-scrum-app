import { calculateSprintCapacitySummary } from '../models/capacityCalculator';
import { buildStartSprintWarnings } from '../models/sprintModel';
import { RawTask, TaskView } from './taskView';

interface RawCapacityNumbers {
  calculatedHours: unknown;
  calculatedPoints: unknown;
  manualPointsOverride: unknown | null;
}

interface RawSprintBase {
  id: string;
  workspaceId: string;
  name: string;
  goal: string | null;
  startDate: Date;
  endDate: Date;
  workingDays: number;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  plannedPointsSnapshot: unknown | null;
  initialCapacityPointsSnapshot: unknown | null;
  initialCapacityHoursSnapshot: unknown | null;
  deliveredPoints: unknown | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

interface RawSprintSummary extends RawSprintBase {
  memberCapacities: RawCapacityNumbers[];
}

interface RawSprintMemberCapacityItem extends RawCapacityNumbers {
  id: string;
  teamMemberId: string;
  availableDays: unknown;
  hoursPerDay: unknown;
  focusFactor: unknown;
  teamMember: {
    id: string;
    name: string;
    roleTitle: string;
    isActive: boolean;
  };
}

interface RawSprintWithMembers extends RawSprintBase {
  memberCapacities: RawSprintMemberCapacityItem[];
}

interface RawAvailableMember {
  id: string;
  name: string;
  roleTitle: string;
  defaultHoursPerDay: unknown;
  defaultFocusFactor: unknown | null;
}

interface RawWorkspaceFocus {
  defaultFocusFactor: unknown;
  hoursPerStoryPoint: unknown;
}

interface RawWorkspacePlanning extends RawWorkspaceFocus {
  effortBaselines: Array<{
    storyPoints: unknown;
    estimatedHours: unknown;
  }>;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const SprintView = {
  summary(sprint: RawSprintSummary) {
    const totalCapacityHours = round2(
      sprint.memberCapacities.reduce(
        (sum, cap) => sum + Number(cap.calculatedHours),
        0,
      ),
    );
    const totalCapacityPoints = round1(
      sprint.memberCapacities.reduce(
        (sum, cap) =>
          sum +
          (cap.manualPointsOverride !== null
            ? Number(cap.manualPointsOverride)
            : Number(cap.calculatedPoints)),
        0,
      ),
    );

    return {
      id: sprint.id,
      workspaceId: sprint.workspaceId,
      name: sprint.name,
      goal: sprint.goal,
      startDate: formatDateOnly(sprint.startDate),
      endDate: formatDateOnly(sprint.endDate),
      workingDays: sprint.workingDays,
      status: sprint.status,
      memberCount: sprint.memberCapacities.length,
      totalCapacityHours,
      totalCapacityPoints,
      plannedPointsSnapshot:
        sprint.plannedPointsSnapshot !== null
          ? Number(sprint.plannedPointsSnapshot)
          : null,
      deliveredPoints:
        sprint.deliveredPoints !== null ? Number(sprint.deliveredPoints) : null,
      startedAt: sprint.startedAt ? sprint.startedAt.toISOString() : null,
      completedAt: sprint.completedAt ? sprint.completedAt.toISOString() : null,
      createdAt: sprint.createdAt.toISOString(),
    };
  },

  list(sprints: RawSprintSummary[]) {
    return sprints.map((sprint) => SprintView.summary(sprint));
  },

  capacityDetail(
    sprint: RawSprintWithMembers,
    workspace: RawWorkspaceFocus,
    unallocatedActiveMembers: RawAvailableMember[],
  ) {
    const workspaceFocus = Number(workspace.defaultFocusFactor);

    const members = sprint.memberCapacities.map((cap) => {
      const availableDays = Number(cap.availableDays);
      const hoursPerDay = Number(cap.hoursPerDay);
      const focusFactor = Number(cap.focusFactor);
      const rawHours = round2(availableDays * hoursPerDay);
      const focusedHours = Number(cap.calculatedHours);
      const calculatedPoints = Number(cap.calculatedPoints);
      const manualPointsOverride =
        cap.manualPointsOverride !== null
          ? Number(cap.manualPointsOverride)
          : null;
      const effectivePoints =
        manualPointsOverride !== null ? manualPointsOverride : calculatedPoints;

      return {
        id: cap.id,
        teamMemberId: cap.teamMemberId,
        memberName: cap.teamMember.name,
        roleTitle: cap.teamMember.roleTitle,
        memberIsActive: cap.teamMember.isActive,
        availableDays,
        hoursPerDay,
        focusFactor,
        rawHours,
        focusedHours,
        calculatedPoints,
        manualPointsOverride,
        effectivePoints,
      };
    });

    const totals = {
      rawHours: round2(members.reduce((sum, m) => sum + m.rawHours, 0)),
      focusedHours: round2(members.reduce((sum, m) => sum + m.focusedHours, 0)),
      capacityPoints: round1(
        members.reduce((sum, m) => sum + m.effectivePoints, 0),
      ),
    };

    return {
      sprint: SprintView.summary(sprint),
      hoursPerStoryPoint: Number(workspace.hoursPerStoryPoint),
      isEditable: sprint.status === 'PLANNING',
      totals,
      members,
      availableMembersToAdd: unallocatedActiveMembers.map((member) => ({
        id: member.id,
        name: member.name,
        roleTitle: member.roleTitle,
        defaultHoursPerDay: Number(member.defaultHoursPerDay),
        effectiveFocusFactor:
          member.defaultFocusFactor !== null
            ? Number(member.defaultFocusFactor)
            : workspaceFocus,
      })),
    };
  },

  planningBoard(
    sprint: RawSprintWithMembers,
    workspace: RawWorkspacePlanning,
    backlogTasks: RawTask[],
    sprintTasks: RawTask[],
  ) {
    const hoursPerStoryPoint = Number(workspace.hoursPerStoryPoint);
    const effortBaselines = workspace.effortBaselines
      .map((entry) => ({
        storyPoints: Number(entry.storyPoints),
        estimatedHours: Number(entry.estimatedHours),
      }))
      .sort((a, b) => a.storyPoints - b.storyPoints);

    const members = sprint.memberCapacities.map((cap) => ({
      teamMemberId: cap.teamMemberId,
      memberName: cap.teamMember.name,
      roleTitle: cap.teamMember.roleTitle,
      availableDays: Number(cap.availableDays),
      hoursPerDay: Number(cap.hoursPerDay),
      focusFactor: Number(cap.focusFactor),
      manualPointsOverride:
        cap.manualPointsOverride !== null
          ? Number(cap.manualPointsOverride)
          : null,
    }));

    const formattedSprintTasks = TaskView.list(sprintTasks);
    const formattedBacklogTasks = TaskView.list(backlogTasks);

    const capacitySummary = calculateSprintCapacitySummary(
      members,
      formattedSprintTasks.map((task) => ({
        id: task.id,
        assigneeId: task.assigneeId,
        effortPoints: task.effortPoints,
        estimatedHours: task.estimatedHours,
        status: task.status,
      })),
      hoursPerStoryPoint,
      effortBaselines,
    );

    return {
      sprint: SprintView.summary(sprint),
      baseline: {
        hoursPerStoryPoint,
        effortBaselines,
      },
      members,
      backlogTasks: formattedBacklogTasks,
      sprintTasks: formattedSprintTasks,
      capacitySummary,
      startWarnings: buildStartSprintWarnings(capacitySummary),
    };
  },
};
