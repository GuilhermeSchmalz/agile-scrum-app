import { Response } from 'express';

export interface ApiSuccessBody<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export const HttpView = {
  ok<T>(res: Response, data: T, meta?: Record<string, unknown>) {
    const payload: ApiSuccessBody<T> = meta
      ? { success: true, data, meta }
      : { success: true, data };
    return res.status(200).json(payload);
  },

  created<T>(res: Response, data: T) {
    const payload: ApiSuccessBody<T> = { success: true, data };
    return res.status(201).json(payload);
  },

  error(
    res: Response,
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    const payload: ApiErrorBody = {
      success: false,
      error: details !== undefined ? { code, message, details } : { code, message },
    };
    return res.status(statusCode).json(payload);
  },
};
