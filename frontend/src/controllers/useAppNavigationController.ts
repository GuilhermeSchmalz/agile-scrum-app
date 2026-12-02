export interface NavItem {
  path: string;
  label: string;
  section: 'Cerimônias' | 'Planejamento & Time';
}

export function useAppNavigationController() {
  const navItems: NavItem[] = [
    { path: '/planning', label: 'Sprint Planning', section: 'Cerimônias' },
    { path: '/daily', label: 'Daily Scrum', section: 'Cerimônias' },
    { path: '/review', label: 'Sprint Review', section: 'Cerimônias' },
    { path: '/retrospective', label: 'Retrospectiva', section: 'Cerimônias' },
    { path: '/backlog', label: 'Backlog & Tasks', section: 'Planejamento & Time' },
    { path: '/team', label: 'Time & Capacidade', section: 'Planejamento & Time' },
    { path: '/baseline', label: 'Baseline & Foco', section: 'Planejamento & Time' },
  ];

  return { navItems };
}
