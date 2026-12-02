import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { signAdminToken } from '../middlewares/auth';
import { Admin } from '../models/Admin';
import { AppError } from '../utils/AppError';

export async function loginAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body as { email: string; password: string };

    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!admin) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    const { token, expiresIn } = signAdminToken(admin);

    res.status(200).json({
      success: true,
      message: 'Admin login successful',
      data: {
        token,
        expiresIn,
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          createdAt: admin.createdAt,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.status(200).json({
      success: true,
      data: req.admin,
    });
  } catch (err) {
    next(err);
  }
}

export async function createAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, email, password } = req.body as {
      name: string;
      email: string;
      password: string;
    };

    const existing = await Admin.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new AppError('An admin with this email already exists', 409, [
        { field: 'email', message: 'Email is already registered' },
      ]);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await Admin.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'superadmin',
    });

    res.status(201).json({
      success: true,
      message: 'Superadmin account created successfully',
      data: {
        id: created._id,
        name: created.name,
        email: created.email,
        role: created.role,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdmins(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const admins = await Admin.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({
      success: true,
      data: admins,
    });
  } catch (err) {
    next(err);
  }
}

export async function changeOwnPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Unauthorized', 401);
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const admin = await Admin.findById(req.admin.id).select('+passwordHash');
    if (!admin) {
      throw new AppError('Admin account not found', 404);
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400, [
        { field: 'currentPassword', message: 'Current password is incorrect' },
      ]);
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const targetId = String(req.params.id);
    if (!mongoose.isValidObjectId(targetId)) {
      throw new AppError('Invalid admin user ID', 400);
    }

    const { newPassword } = req.body as { newPassword: string };

    const admin = await Admin.findById(targetId).select('+passwordHash');
    if (!admin) {
      throw new AppError('Admin account not found', 404);
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();

    res.status(200).json({
      success: true,
      message: `Password updated for ${admin.email}`,
    });
  } catch (err) {
    next(err);
  }
}
