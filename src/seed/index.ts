import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedSuperAdmin } from './adminSeeder';
import { seedCategories } from './categorySeeder';
import { seedDemoContent } from './demoContentSeeder';
import { seedSiteSettings } from './siteSettingsSeeder';

export async function runSeeders(): Promise<void> {
  await seedSuperAdmin();
  await seedCategories();
  await seedSiteSettings();
  await seedDemoContent();
}

if (require.main === module) {
  (async () => {
    try {
      await connectDatabase();
      await runSeeders();
      console.log('[Seed] All seeders completed successfully');
    } catch (err) {
      console.error('[Seed] Error running seeders:', err);
      process.exitCode = 1;
    } finally {
      await disconnectDatabase();
    }
  })();
}
