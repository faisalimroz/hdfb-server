import mongoose from 'mongoose';
import { loadEnv } from './env';

export async function connectDatabase(uri?: string): Promise<typeof mongoose> {
  const env = loadEnv();
  const targetUri = uri ?? env.MONGODB_URI;

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database');
  });

  const conn = await mongoose.connect(targetUri, {
    autoIndex: env.NODE_ENV !== 'production',
  });

  return conn;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

