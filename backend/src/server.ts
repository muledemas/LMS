import 'dotenv/config';
import { createApp }         from './app';
import { runMigrations }     from '@infrastructure/database/migrate';
import { startEscalationJob } from '@infrastructure/jobs/EscalationJob';

async function main() {
  await runMigrations();

  const { app, escalate } = createApp();
  startEscalationJob(escalate);

  const port = process.env.PORT ?? 3001;
  app.listen(port, () => console.log(`[server] listening on port ${port}`));
}

main().catch(err => {
  console.error('[server] fatal startup error:', err);
  process.exit(1);
});
