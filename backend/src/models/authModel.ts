import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { AppError } from '../middlewares/errorHandler';
import { DEFAULT_EFFORT_BASELINE } from './capacityCalculator';

export const AUTH_COOKIE_NAME = 'agile_scrum_token';
export const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres')
    .max(120, 'O nome deve ter no máximo 120 caracteres'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido')
    .max(255),
  password: z
    .string()
    .min(8, 'A senha deve ter pelo menos 8 caracteres')
    .max(128, 'A senha deve ter no máximo 128 caracteres'),
  workspaceName: z
    .string()
    .trim()
    .min(2, 'O nome do time deve ter pelo menos 2 caracteres')
    .max(120, 'O nome do time deve ter no máximo 120 caracteres')
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido'),
  password: z.string().min(1, 'Informe sua senha'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export interface AuthTokenPayload {
  userId: string;
  email: string;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as Record<string, unknown>).userId !== 'string' ||
      typeof (decoded as Record<string, unknown>).email !== 'string'
    ) {
      throw new AppError(401, 'UNAUTHORIZED', 'Sessão inválida');
    }

    return {
      userId: (decoded as AuthTokenPayload).userId,
      email: (decoded as AuthTokenPayload).email,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'UNAUTHORIZED', 'Sessão expirada ou inválida');
  }
}

export const AuthModel = {
  async registerUserWithDefaultWorkspace(input: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existing) {
      throw new AppError(
        409,
        'EMAIL_ALREADY_IN_USE',
        'Já existe uma conta cadastrada com este e-mail',
      );
    }

    const passwordHash = await hashPassword(input.password);
    const workspaceName = input.workspaceName ?? 'Meu Time Scrum';

    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: workspaceName,
          memberships: {
            create: {
              userId: user.id,
              role: 'OWNER',
            },
          },
          effortBaselines: {
            create: DEFAULT_EFFORT_BASELINE.map((entry) => ({
              storyPoints: entry.storyPoints,
              estimatedHours: entry.estimatedHours,
            })),
          },
        },
      });

      return {
        user,
        memberships: [{ role: 'OWNER' as const, workspace }],
      };
    });
  },

  async authenticateUser(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: {
        memberships: {
          include: { workspace: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user || !user.passwordHash) {
      throw new AppError(
        401,
        'INVALID_CREDENTIALS',
        'E-mail ou senha inválidos',
      );
    }

    const isValid = await verifyPassword(input.password, user.passwordHash);
    if (!isValid) {
      throw new AppError(
        401,
        'INVALID_CREDENTIALS',
        'E-mail ou senha inválidos',
      );
    }

    return {
      user,
      memberships: user.memberships,
    };
  },

  async getUserSessionById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: { workspace: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Usuário não encontrado');
    }

    return {
      user,
      memberships: user.memberships,
    };
  },
};
