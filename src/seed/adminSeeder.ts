import bcrypt from 'bcryptjs';
import { loadEnv } from '../config/env';
import { Admin } from '../models/Admin';

export async function seedSuperAdmin(): Promise<void> {
  const env = loadEnv();
  const existing = await Admin.findOne({ email: env.SEED_ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    if ((existing.role as string) !== 'superadmin') {
      await Admin.updateOne({ _id: existing._id }, { $set: { role: 'superadmin' } });
    }
    return;
  }

  const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);
  await Admin.create({
    name: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL.toLowerCase(),
    passwordHash,
    role: 'superadmin',
  });
  console.log(`[Seed] Created Super Admin: ${env.SEED_ADMIN_EMAIL}`);
}

