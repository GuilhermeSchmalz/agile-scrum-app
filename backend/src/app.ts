import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { apiRouter } from './routes';
import { HttpView } from './views/httpView';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  app.use('/api/v1', apiRouter);

  app.use((_req, res) => {
    return HttpView.error(res, 404, 'NOT_FOUND', 'Rota não encontrada');
  });

  app.use(errorHandler);

  return app;
}
