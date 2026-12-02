import { calculateMemberCapacity } from '../models/capacityCalculator';

interface RawWorkspaceDefaults {
  defaultSprintDays: number;
  defaultFocusFactor: unknown;
  hoursPerStoryPoint: unknown;
}

interface RawTeamMember {
  id: string;
  workspaceId: string;
  name: string;
  roleTitle: string;
  defaultHoursPerDay: unknown;
  defaultFocusFactor: unknown | null;
  isActive: boolean;
  createdAt: Date;
}

export const MemberView = {
  item(member: RawTeamMember, workspace: RawWorkspaceDefaults) {
    const defaultHoursPerDay = Number(member.defaultHoursPerDay);
    const workspaceFocusFactor = Number(workspace.defaultFocusFactor);
    const hoursPerStoryPoint = Number(workspace.hoursPerStoryPoint);
    const hasCustomFocus =
      member.defaultFocusFactor !== null && member.defaultFocusFactor !== undefined;
    const effectiveFocusFactor = hasCustomFocus
      ? Number(member.defaultFocusFactor)
      : workspaceFocusFactor;

    const preview = calculateMemberCapacity(
      {
        teamMemberId: member.id,
        memberName: member.name,
        roleTitle: member.roleTitle,
        availableDays: workspace.defaultSprintDays,
        hoursPerDay: defaultHoursPerDay,
        focusFactor: effectiveFocusFactor,
      },
      hoursPerStoryPoint,
    );

    return {
      id: member.id,
      workspaceId: member.workspaceId,
      name: member.name,
      roleTitle: member.roleTitle,
      defaultHoursPerDay,
      defaultFocusFactor: hasCustomFocus ? Number(member.defaultFocusFactor) : null,
      effectiveFocusFactor,
      inheritsWorkspaceFocus: !hasCustomFocus,
      isActive: member.isActive,
      createdAt: member.createdAt.toISOString(),
      defaultCapacity: {
        rawHours: preview.rawHours,
        focusedHours: preview.focusedHours,
        points: preview.effectivePoints,
      },
    };
  },

  list(members: RawTeamMember[], workspace: RawWorkspaceDefaults) {
    return members.map((member) => MemberView.item(member, workspace));
  },
};
