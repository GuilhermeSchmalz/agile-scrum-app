import { describe, expect, it } from 'vitest';
import { AppError } from '../middlewares/errorHandler';
import { AuthView } from '../views/authView';
import {
  hashPassword,
  loginSchema,
  registerSchema,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './authModel';

describe('authModel & AuthView (US-01)', () => {
  it('normaliza e valida payload de cadastro com senha mínima de 8 caracteres', () => {
    const parsed = registerSchema.parse({
      name: '  Guilherme  ',
      email: '  GUI@Empresa.COM ',
      password: 'MinhaSenhaForte123',
      workspaceName: '  Squad Pagamentos  ',
    });

    expect(parsed.name).toBe('Guilherme');
    expect(parsed.email).toBe('gui@empresa.com');
    expect(parsed.workspaceName).toBe('Squad Pagamentos');

    const weakPassword = registerSchema.safeParse({
      name: 'Gui',
      email: 'gui@empresa.com',
      password: '123',
    });
    expect(weakPassword.success).toBe(false);
  });

  it('valida payload de login', () => {
    const parsed = loginSchema.parse({
      email: 'USER@TEST.COM',
      password: 'secret',
    });
    expect(parsed.email).toBe('user@test.com');
  });

  it('gera hash seguro com bcryptjs e valida senha correta vs incorreta', async () => {
    const hash = await hashPassword('SenhaSegura!2026');
    expect(hash).not.toBe('SenhaSegura!2026');
    expect(await verifyPassword('SenhaSegura!2026', hash)).toBe(true);
    expect(await verifyPassword('OutraSenha', hash)).toBe(false);
  });

  it('assina e verifica JWT corretamente e rejeita token inválido', () => {
    const token = signAuthToken({
      userId: '11111111-1111-4111-8111-111111111111',
      email: 'scrum@empresa.com',
    });
    const decoded = verifyAuthToken(token);
    expect(decoded.userId).toBe('11111111-1111-4111-8111-111111111111');
    expect(decoded.email).toBe('scrum@empresa.com');

    expect(() => verifyAuthToken('token.invalido.aqui')).toThrow(AppError);
  });

  it('AuthView.session nunca expõe passwordHash e retorna activeWorkspaceId', () => {
    const view = AuthView.session(
      {
        id: 'u-1',
        name: 'Ana',
        email: 'ana@empresa.com',
        passwordHash: '$2b$10$hash-secreto',
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
      },
      [
        {
          role: 'OWNER',
          workspace: {
            id: 'ws-1',
            name: 'Squad Core',
            defaultSprintDays: 10,
            defaultHoursPerDay: '8.00',
            defaultFocusFactor: '0.70',
            hoursPerStoryPoint: '4.00',
          },
        },
      ],
    );

    expect('passwordHash' in view.user).toBe(false);
    expect(view.activeWorkspaceId).toBe('ws-1');
    expect(view.workspaces[0]?.defaultFocusFactor).toBe(0.7);
  });
});
