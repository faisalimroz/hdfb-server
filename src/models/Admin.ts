import mongoose, { Document, Schema } from 'mongoose';

export type AdminRole = 'superadmin';

export interface IAdmin extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  createdAt: Date;
}

const adminSchema = new Schema<IAdmin>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['superadmin'],
      default: 'superadmin',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        const obj = ret as unknown as Record<string, unknown>;
        delete obj.passwordHash;
        return obj;
      },
    },
  }
);

export const Admin = mongoose.model<IAdmin>('Admin', adminSchema);
