import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { loadEnv } from './config/env';
import { runSeeders } from './seed';

async function bootstrap(): Promise<void> {
  const env = loadEnv();

  await connectDatabase();
  console.log('[DB] Connected to MongoDB');

  await runSeeders();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[Server] HDFB API running on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}. Closing gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      console.log('[Server] Shutdown complete.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
  process.exit(1);
});

