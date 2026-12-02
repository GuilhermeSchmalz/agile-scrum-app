import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { HttpView } from '../views/httpView';

export const HealthController = {
  async check(_req: Request, res: Response) {
    let database: 'connected' | 'disconnected' = 'disconnected';

    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    return HttpView.ok(res, {
      service: 'agile-scrum-backend',
      status: 'ok',
      database,
      timestamp: new Date().toISOString(),
    });
  },
};
