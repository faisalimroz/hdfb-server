import { NextFunction, Request, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { loadEnv } from '../config/env';
import { Admin, AdminRole } from '../models/Admin';
import { AppError } from '../utils/AppError';

export const ADMIN_TOKEN_TTL_SECONDS = 3600; // Strict 1-hour session

export interface AdminTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  role: AdminRole;
}

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

export function signAdminToken(admin: {
  _id: { toString(): string };
  email: string;
  role: AdminRole;
}): { token: string; expiresIn: number } {
  const env = loadEnv();
  const token = jwt.sign(
    {
      sub: admin._id.toString(),
      email: admin.email,
      role: admin.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: '1h',
    }
  );
  return { token, expiresIn: ADMIN_TOKEN_TTL_SECONDS };
}

export async function requireAdminAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Unauthorized: Missing or invalid Authorization header', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Unauthorized: Empty bearer token', 401);
    }

    const env = loadEnv();
    let decoded: AdminTokenPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET, {
        maxAge: '1h',
      }) as AdminTokenPayload;
    } catch {
      throw new AppError('Unauthorized: Invalid or expired session token (1-hour limit)', 401);
    }

    if (!decoded.sub || typeof decoded.exp !== 'number' || typeof decoded.iat !== 'number') {
      throw new AppError('Unauthorized: Malformed token claims', 401);
    }

    // Enforce strict <= 3600s session lifetime even on externally forged/long-lived tokens
    if (decoded.exp - decoded.iat > ADMIN_TOKEN_TTL_SECONDS) {
      throw new AppError('Unauthorized: Token exceeds strict 1-hour session lifetime', 401);
    }

    const admin = await Admin.findById(decoded.sub).lean();
    if (!admin) {
      throw new AppError('Unauthorized: Admin account no longer exists', 401);
    }

    req.admin = {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      next(new AppError('Unauthorized', 401));
      return;
    }

    if (!allowedRoles.includes(req.admin.role)) {
      next(new AppError('Forbidden: Insufficient permissions for this action', 403));
      return;
    }

    next();
  };
}

