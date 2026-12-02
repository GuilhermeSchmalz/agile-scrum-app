import { describe, expect, it } from 'vitest';
import { filterBacklogTasks } from './taskModel';
import type { ScrumTask } from './types';

const SAMPLE_TASKS: ScrumTask[] = [
  {
    id: '1',
    sprintId: null,
    assigneeId: null,
    title: 'Criar tela de login',
    description: 'Cookie HttpOnly',
    effortPoints: 5,
    priority: 'HIGH',
    status: 'TODO',
    orderIndex: 0,
  },
  {
    id: '2',
    sprintId: null,
    assigneeId: null,
    title: 'Definir arquitetura Aurora',
    description: null,
    effortPoints: null,
    priority: 'MEDIUM',
    status: 'TODO',
    orderIndex: 1,
  },
];

describe('taskModel (Frontend US-06 Helpers)', () => {
  it('filtra tasks por texto, prioridade e ausência de estimativa', () => {
    expect(
      filterBacklogTasks(SAMPLE_TASKS, {
        search: 'aurora',
        priority: 'ALL',
        onlyUnestimated: false,
      }),
    ).toHaveLength(1);

    expect(
      filterBacklogTasks(SAMPLE_TASKS, {
        search: '',
        priority: 'ALL',
        onlyUnestimated: true,
      }).map((t) => t.id),
    ).toEqual(['2']);

    expect(
      filterBacklogTasks(SAMPLE_TASKS, {
        search: '',
        priority: 'HIGH',
        onlyUnestimated: false,
      }).map((t) => t.id),
    ).toEqual(['1']);
  });
});
