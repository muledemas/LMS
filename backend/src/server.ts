import 'dotenv/config';
import { createApp }             from './app';
import { runMigrations }         from '@infrastructure/database/migrate';
import { startEscalationJob }    from '@infrastructure/jobs/EscalationJob';
import { startAccrualJob }       from '@infrastructure/jobs/AccrualJob';
import { startCarryOverJob }     from '@infrastructure/jobs/CarryOverJob';

async function main() {
  await runMigrations();

  const { app, escalate, processMonthlyAccrual, processYearEndCarryOver } = createApp();
  startEscalationJob(escalate);
  startAccrualJob(processMonthlyAccrual);
  startCarryOverJob(processYearEndCarryOver);

  const port = process.env.PORT ?? 3001;
  app.listen(port, () => console.log(`[server] listening on port ${port}`));
}

main().catch(err => {
  console.error('[server] fatal startup error:', err);
  process.exit(1);
});
