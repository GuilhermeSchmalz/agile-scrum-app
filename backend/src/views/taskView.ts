interface RawTaskAssignee {
  id: string;
  name: string;
  roleTitle: string;
}

export interface RawTask {
  id: string;
  workspaceId: string;
  sprintId: string | null;
  assigneeId: string | null;
  title: string;
  description: string | null;
  effortPoints: unknown | null;
  estimatedHours: unknown | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  orderIndex: number;
  createdAt: Date;
  updatedAt: Date;
  assignee?: RawTaskAssignee | null;
}

export const TaskView = {
  item(task: RawTask) {
    const effortPoints =
      task.effortPoints !== null && task.effortPoints !== undefined
        ? Number(task.effortPoints)
        : null;
    const estimatedHours =
      task.estimatedHours !== null && task.estimatedHours !== undefined
        ? Number(task.estimatedHours)
        : null;

    return {
      id: task.id,
      workspaceId: task.workspaceId,
      sprintId: task.sprintId,
      assigneeId: task.assigneeId,
      assignee: task.assignee
        ? {
            id: task.assignee.id,
            name: task.assignee.name,
            roleTitle: task.assignee.roleTitle,
          }
        : null,
      title: task.title,
      description: task.description,
      effortPoints,
      estimatedHours,
      isUnestimated: effortPoints === null || effortPoints <= 0,
      priority: task.priority,
      status: task.status,
      orderIndex: task.orderIndex,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  },

  list(tasks: RawTask[]) {
    return tasks.map((task) => TaskView.item(task));
  },
};
