import { calculateMemberCapacity } from '../models/capacityCalculator';

interface RawEffortBaseline {
  id?: string;
  storyPoints: unknown;
  estimatedHours: unknown;
}

interface RawWorkspaceWithBaseline {
  id: string;
  name: string;
  defaultSprintDays: number;
  defaultHoursPerDay: unknown;
  defaultFocusFactor: unknown;
  hoursPerStoryPoint: unknown;
  effortBaselines: RawEffortBaseline[];
}

export const BaselineView = {
  detail(workspace: RawWorkspaceWithBaseline) {
    const defaultHoursPerDay = Number(workspace.defaultHoursPerDay);
    const defaultFocusFactor = Number(workspace.defaultFocusFactor);
    const hoursPerStoryPoint = Number(workspace.hoursPerStoryPoint);

    const preview = calculateMemberCapacity(
      {
        teamMemberId: 'default-preview',
        memberName: 'Membro Padrão',
        roleTitle: 'Time',
        availableDays: workspace.defaultSprintDays,
        hoursPerDay: defaultHoursPerDay,
        focusFactor: defaultFocusFactor,
      },
      hoursPerStoryPoint,
    );

    const effortBaselines = workspace.effortBaselines
      .map((entry) => ({
        storyPoints: Number(entry.storyPoints),
        estimatedHours: Number(entry.estimatedHours),
      }))
      .sort((a, b) => a.storyPoints - b.storyPoints);

    return {
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      defaultSprintDays: workspace.defaultSprintDays,
      defaultHoursPerDay,
      defaultFocusFactor,
      hoursPerStoryPoint,
      effortBaselines,
      defaultMemberPreview: {
        rawHours: preview.rawHours,
        focusedHours: preview.focusedHours,
        capacityPoints: preview.effectivePoints,
      },
    };
  },
};
