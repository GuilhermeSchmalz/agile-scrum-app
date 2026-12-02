interface RawUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  passwordHash?: string | null;
}

interface RawWorkspace {
  id: string;
  name: string;
  defaultSprintDays: number;
  defaultHoursPerDay: unknown;
  defaultFocusFactor: unknown;
  hoursPerStoryPoint: unknown;
}

interface RawMembership {
  role: 'OWNER' | 'MEMBER';
  workspace: RawWorkspace;
}

export const AuthView = {
  user(user: RawUser) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  },

  workspace(membership: RawMembership) {
    return {
      id: membership.workspace.id,
      name: membership.workspace.name,
      role: membership.role,
      defaultSprintDays: membership.workspace.defaultSprintDays,
      defaultHoursPerDay: Number(membership.workspace.defaultHoursPerDay),
      defaultFocusFactor: Number(membership.workspace.defaultFocusFactor),
      hoursPerStoryPoint: Number(membership.workspace.hoursPerStoryPoint),
    };
  },

  session(user: RawUser, memberships: RawMembership[]) {
    const workspaces = memberships.map((m) => AuthView.workspace(m));
    return {
      user: AuthView.user(user),
      workspaces,
      activeWorkspaceId: workspaces[0]?.id ?? null,
    };
  },
};
