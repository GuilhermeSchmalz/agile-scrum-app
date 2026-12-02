export type SprintStatus = 'PLANNING' | 'ACTIVE' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type LoadStatus = 'UNDER' | 'OPTIMAL' | 'OVERLOADED';

export interface EffortBaselineEntry {
  storyPoints: number;
  estimatedHours: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  role: 'OWNER' | 'MEMBER';
  defaultSprintDays: number;
  defaultHoursPerDay: number;
  defaultFocusFactor: number;
  hoursPerStoryPoint: number;
}

export interface AuthSession {
  user: AuthUser;
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
}

export interface DefaultMemberCapacityPreview {
  rawHours: number;
  focusedHours: number;
  capacityPoints: number;
}

export interface BaselineDetail {
  workspaceId: string;
  workspaceName: string;
  defaultSprintDays: number;
  defaultHoursPerDay: number;
  defaultFocusFactor: number;
  hoursPerStoryPoint: number;
  effortBaselines: EffortBaselineEntry[];
  defaultMemberPreview: DefaultMemberCapacityPreview;
}

export interface UpdateBaselinePayload {
  workspaceName?: string;
  defaultSprintDays: number;
  defaultHoursPerDay: number;
  defaultFocusFactor: number;
  hoursPerStoryPoint: number;
  effortBaselines: EffortBaselineEntry[];
}

export interface SprintMemberAllocation {
  teamMemberId: string;
  memberName: string;
  roleTitle: string;
  availableDays: number;
  hoursPerDay: number;
  focusFactor: number;
  manualPointsOverride?: number | null;
}

export interface TaskAssigneeSummary {
  id: string;
  name: string;
  roleTitle: string;
}

export interface ScrumTask {
  id: string;
  sprintId: string | null;
  assigneeId: string | null;
  assignee?: TaskAssigneeSummary | null;
  title: string;
  description?: string | null;
  effortPoints: number | null;
  estimatedHours?: number | null;
  isUnestimated?: boolean;
  priority: TaskPriority;
  status: TaskStatus;
  orderIndex: number;
  createdAt?: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  effortPoints?: number | null;
  priority: TaskPriority;
  assigneeId?: string | null;
  sprintId?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  effortPoints?: number | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigneeId?: string | null;
  sprintId?: string | null;
}

export interface StartSprintWarning {
  code:
    | 'SPRINT_OVERLOADED'
    | 'MEMBER_OVERLOADED'
    | 'UNESTIMATED_TASKS'
    | 'UNASSIGNED_TASKS';
  message: string;
}

export interface PlanningBoardDetail {
  sprint: SprintSummary;
  baseline: {
    hoursPerStoryPoint: number;
    effortBaselines: EffortBaselineEntry[];
  };
  members: SprintMemberAllocation[];
  backlogTasks: ScrumTask[];
  sprintTasks: ScrumTask[];
  capacitySummary: SprintCapacityViewModel;
  startWarnings: StartSprintWarning[];
}

export interface MemberLoadViewModel {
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

export interface SprintCapacityViewModel {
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
  memberLoads: MemberLoadViewModel[];
}

export interface HealthStatus {
  service: string;
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  timestamp: string;
}

export interface TeamMemberItem {
  id: string;
  workspaceId: string;
  name: string;
  roleTitle: string;
  defaultHoursPerDay: number;
  defaultFocusFactor: number | null;
  effectiveFocusFactor: number;
  inheritsWorkspaceFocus: boolean;
  isActive: boolean;
  createdAt: string;
  defaultCapacity: {
    rawHours: number;
    focusedHours: number;
    points: number;
  };
}

export interface CreateMemberPayload {
  name: string;
  roleTitle: string;
  defaultHoursPerDay: number;
  defaultFocusFactor?: number | null;
}

export interface UpdateMemberPayload {
  name?: string;
  roleTitle?: string;
  defaultHoursPerDay?: number;
  defaultFocusFactor?: number | null;
  isActive?: boolean;
}

export interface SprintSummary {
  id: string;
  workspaceId: string;
  name: string;
  goal: string | null;
  startDate: string;
  endDate: string;
  workingDays: number;
  status: SprintStatus;
  memberCount: number;
  totalCapacityHours: number;
  totalCapacityPoints: number;
  plannedPointsSnapshot: number | null;
  deliveredPoints: number | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface CreateSprintPayload {
  name: string;
  goal?: string | null;
  startDate: string;
  endDate: string;
  workingDays?: number;
}

export interface SprintCapacityMemberItem {
  id: string;
  teamMemberId: string;
  memberName: string;
  roleTitle: string;
  memberIsActive: boolean;
  availableDays: number;
  hoursPerDay: number;
  focusFactor: number;
  rawHours: number;
  focusedHours: number;
  calculatedPoints: number;
  manualPointsOverride: number | null;
  effectivePoints: number;
}

export interface AvailableMemberToAdd {
  id: string;
  name: string;
  roleTitle: string;
  defaultHoursPerDay: number;
  effectiveFocusFactor: number;
}

export interface SprintCapacityDetail {
  sprint: SprintSummary;
  hoursPerStoryPoint: number;
  isEditable: boolean;
  totals: {
    rawHours: number;
    focusedHours: number;
    capacityPoints: number;
  };
  members: SprintCapacityMemberItem[];
  availableMembersToAdd: AvailableMemberToAdd[];
}

export interface UpsertSprintCapacityPayload {
  availableDays: number;
  hoursPerDay: number;
  focusFactor: number;
  manualPointsOverride: number | null;
}

export type ImpedimentStatus = 'OPEN' | 'RESOLVED';
export type RetroCategory = 'WENT_WELL' | 'TO_IMPROVE' | 'ACTION_ITEM';

export interface ImpedimentItem {
  id: string;
  sprintId: string;
  taskId: string | null;
  teamMemberId: string | null;
  description: string;
  status: ImpedimentStatus;
  task: { id: string; title: string } | null;
  teamMember: TaskAssigneeSummary | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface DailyBoardDetail {
  sprint: SprintSummary;
  daysRemaining: number;
  isEditable: boolean;
  progress: {
    totalPoints: number;
    deliveredPoints: number;
    inProgressPoints: number;
    todoPoints: number;
    completionPercent: number;
  };
  members: TaskAssigneeSummary[];
  tasks: ScrumTask[];
  impediments: ImpedimentItem[];
}

export interface ReviewMetrics {
  initialCapacityPoints: number | null;
  initialCapacityHours: number | null;
  plannedPointsSnapshot: number | null;
  currentScopePoints: number;
  deliveredPoints: number;
  deliveryRateVsPlannedPercent: number;
  deliveryRateVsScopePercent: number;
}

export interface ReviewSummaryDetail {
  sprint: SprintSummary;
  canComplete: boolean;
  metrics: ReviewMetrics;
  deliveredTasks: ScrumTask[];
  pendingTasks: ScrumTask[];
  planningSprintsAvailable: Array<{
    id: string;
    name: string;
    startDate: string;
    endDate: string;
  }>;
}

export interface CompleteSprintPayload {
  carryOverDestination: 'BACKLOG' | 'NEXT_SPRINT';
  targetSprintId?: string | null;
}

export interface CompleteSprintResponse {
  sprint: SprintSummary;
  movedPendingCount: number;
  carryOverDestination: 'BACKLOG' | 'NEXT_SPRINT';
  targetSprintId: string | null;
}

export interface RetroCardItem {
  id: string;
  sprintId: string;
  assigneeId: string | null;
  assignee: TaskAssigneeSummary | null;
  category: RetroCategory;
  content: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface RetrospectiveDetail {
  sprint: SprintSummary;
  members: TaskAssigneeSummary[];
  columns: {
    WENT_WELL: RetroCardItem[];
    TO_IMPROVE: RetroCardItem[];
    ACTION_ITEM: RetroCardItem[];
  };
  previousSprint: { id: string; name: string } | null;
  previousPendingActions: RetroCardItem[];
}
