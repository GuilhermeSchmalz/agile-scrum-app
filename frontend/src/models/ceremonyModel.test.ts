import { describe, expect, it } from 'vitest';
import { formatCountdownSeconds, groupTasksByMember } from './ceremonyModel';
import type { ScrumTask } from './types';

describe('ceremonyModel (Frontend US-10..US-12 Helpers)', () => {
  it('formata o cronômetro regressivo de 15 min corretamente', () => {
    expect(formatCountdownSeconds(900)).toBe('15:00');
    expect(formatCountdownSeconds(65)).toBe('01:05');
    expect(formatCountdownSeconds(0)).toBe('00:00');
    expect(formatCountdownSeconds(-10)).toBe('00:00');
  });

  it('agrupa tasks por membro e separa tasks sem responsável', () => {
    const tasks: ScrumTask[] = [
      {
        id: 't1',
        sprintId: 's1',
        assigneeId: 'm1',
        title: 'Task Ana',
        effortPoints: 3,
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        orderIndex: 0,
      },
      {
        id: 't2',
        sprintId: 's1',
        assigneeId: null,
        title: 'Task solta',
        effortPoints: 2,
        priority: 'LOW',
        status: 'TODO',
        orderIndex: 1,
      },
    ];

    const groups = groupTasksByMember(tasks, [
      { id: 'm1', name: 'Ana', roleTitle: 'Backend' },
      { id: 'm2', name: 'Bruno', roleTitle: 'Frontend' },
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]?.label).toBe('Ana');
    expect(groups[1]?.key).toBe('unassigned');
  });
});
