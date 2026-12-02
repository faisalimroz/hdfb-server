import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { loadEnv } from '../config/env';
import { AppError, FieldError } from '../utils/AppError';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const env = loadEnv();

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const errors: FieldError[] = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors: FieldError[] = Object.entries(err.errors).map(([field, val]) => ({
      field,
      message: val.message,
    }));
    res.status(400).json({
      success: false,
      message: 'Database validation failed',
      errors,
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
      errors: [{ field: err.path, message: 'Invalid identifier format' }],
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue ?? {};
    const fields = Object.keys(keyValue);
    res.status(409).json({
      success: false,
      message: `Duplicate value for ${fields.join(', ') || 'unique field'}`,
      errors: fields.map((field) => ({
        field,
        message: `${field} already exists`,
      })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({
      success: false,
      message: err.message,
      errors: [{ field: err.field || 'file', message: err.message }],
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  if (env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  res.status(500).json({
    success: false,
    message: env.NODE_ENV === 'production' ? 'Internal server error' : message,
  });
}

