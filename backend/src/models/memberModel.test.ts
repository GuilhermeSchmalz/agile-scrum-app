import { describe, expect, it } from 'vitest';
import { MemberView } from '../views/memberView';
import { createMemberSchema, updateMemberSchema } from './memberModel';

describe('memberModel & MemberView (US-03)', () => {
  it('valida cadastro de membro com foco herdado (null) e com foco individual', () => {
    const inherited = createMemberSchema.parse({
      name: '  Ana Silva  ',
      roleTitle: 'Backend',
      defaultHoursPerDay: 8,
    });
    expect(inherited.name).toBe('Ana Silva');
    expect(inherited.defaultFocusFactor).toBeUndefined();

    const custom = createMemberSchema.parse({
      name: 'Bruno',
      roleTitle: 'Tech Lead',
      defaultHoursPerDay: 8,
      defaultFocusFactor: 0.55,
    });
    expect(custom.defaultFocusFactor).toBe(0.55);

    const invalidFocus = updateMemberSchema.safeParse({
      defaultFocusFactor: 0.05,
    });
    expect(invalidFocus.success).toBe(false);
  });

  it('MemberView calcula capacidade padrão herdando ou sobrescrevendo foco do workspace', () => {
    const workspace = {
      defaultSprintDays: 10,
      defaultFocusFactor: '0.70',
      hoursPerStoryPoint: '4.00',
    };

    const inheritedView = MemberView.item(
      {
        id: 'm1',
        workspaceId: 'ws1',
        name: 'Ana',
        roleTitle: 'Backend',
        defaultHoursPerDay: '8.00',
        defaultFocusFactor: null,
        isActive: true,
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
      },
      workspace,
    );

    expect(inheritedView.inheritsWorkspaceFocus).toBe(true);
    expect(inheritedView.effectiveFocusFactor).toBe(0.7);
    expect(inheritedView.defaultCapacity).toEqual({
      rawHours: 80,
      focusedHours: 56,
      points: 14,
    });

    const customView = MemberView.item(
      {
        id: 'm2',
        workspaceId: 'ws1',
        name: 'Bruno',
        roleTitle: 'Tech Lead',
        defaultHoursPerDay: '8.00',
        defaultFocusFactor: '0.50',
        isActive: true,
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
      },
      workspace,
    );

    expect(customView.inheritsWorkspaceFocus).toBe(false);
    expect(customView.effectiveFocusFactor).toBe(0.5);
    expect(customView.defaultCapacity).toEqual({
      rawHours: 80,
      focusedHours: 40,
      points: 10,
    });
  });
});
