import { Router } from 'express';
import { HealthController } from '../controllers/healthController';
import { authRouter } from './authRoutes';
import { workspaceRouter } from './workspaceRoutes';

export const apiRouter = Router();

apiRouter.get('/health', HealthController.check);
apiRouter.use('/auth', authRouter);
apiRouter.use('/workspaces', workspaceRouter);
