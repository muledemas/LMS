import cron from 'node-cron';
import { ProcessYearEndCarryOverUseCase } from '@application/use-cases/ProcessYearEndCarryOver';

export function startCarryOverJob(processYearEndCarryOver: ProcessYearEndCarryOverUseCase): void {
  // Runs at 00:30 on January 1st every year
  cron.schedule('30 0 1 1 *', async () => {
    try {
      await processYearEndCarryOver.execute();
    } catch (err) {
      console.error('[CarryOverJob] year-end carry-over failed:', err);
    }
  });
}
