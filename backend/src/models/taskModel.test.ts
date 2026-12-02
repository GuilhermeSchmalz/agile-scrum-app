import { describe, expect, it } from 'vitest';
import { TaskView } from '../views/taskView';
import {
  createTaskSchema,
  listTasksQuerySchema,
  reorderTasksSchema,
  updateTaskSchema,
} from './taskModel';

describe('taskModel & TaskView (US-06)', () => {
  it('valida criação de task com e sem estimativa', () => {
    const estimated = createTaskSchema.parse({
      title: '  Criar endpoint de login  ',
      effortPoints: 5,
      priority: 'HIGH',
    });
    expect(estimated.title).toBe('Criar endpoint de login');
    expect(estimated.effortPoints).toBe(5);

    const unestimated = createTaskSchema.parse({
      title: 'Investigar bug de cache',
    });
    expect(unestimated.effortPoints).toBeUndefined();
    expect(unestimated.priority).toBe('MEDIUM');

    expect(
      updateTaskSchema.safeParse({ effortPoints: 0 }).success,
    ).toBe(false);
  });

  it('valida filtros de listagem e payload de reordenação', () => {
    const query = listTasksQuerySchema.parse({
      scope: 'backlog',
      unestimated: 'true',
      search: 'login',
    });
    expect(query.unestimated).toBe(true);

    expect(reorderTasksSchema.safeParse({ taskIds: [] }).success).toBe(false);
    expect(
      reorderTasksSchema.safeParse({
        taskIds: ['11111111-1111-4111-8111-111111111111'],
      }).success,
    ).toBe(true);
  });

  it('TaskView converte Decimals e sinaliza isUnestimated corretamente', () => {
    const now = new Date('2026-12-02T12:00:00.000Z');
    const estimatedView = TaskView.item({
      id: 't1',
      workspaceId: 'ws1',
      sprintId: null,
      assigneeId: 'm1',
      title: 'Implementar Planning',
      description: null,
      effortPoints: '8.00',
      estimatedHours: '20.00',
      priority: 'HIGH',
      status: 'TODO',
      orderIndex: 0,
      createdAt: now,
      updatedAt: now,
      assignee: { id: 'm1', name: 'Ana', roleTitle: 'Backend' },
    });

    expect(estimatedView.effortPoints).toBe(8);
    expect(estimatedView.estimatedHours).toBe(20);
    expect(estimatedView.isUnestimated).toBe(false);
    expect(estimatedView.assignee?.name).toBe('Ana');

    const unestimatedView = TaskView.item({
      id: 't2',
      workspaceId: 'ws1',
      sprintId: null,
      assigneeId: null,
      title: 'Task sem pontos',
      description: null,
      effortPoints: null,
      estimatedHours: null,
      priority: 'LOW',
      status: 'TODO',
      orderIndex: 1,
      createdAt: now,
      updatedAt: now,
      assignee: null,
    });

    expect(unestimatedView.isUnestimated).toBe(true);
    expect(unestimatedView.effortPoints).toBeNull();
  });
});
