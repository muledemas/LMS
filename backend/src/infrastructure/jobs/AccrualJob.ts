import cron from 'node-cron';
import { ProcessMonthlyAccrualUseCase } from '@application/use-cases/ProcessMonthlyAccrual';

export function startAccrualJob(processMonthlyAccrual: ProcessMonthlyAccrualUseCase): void {
  // Runs at 00:05 on the 1st of every month — within MAT-11's ≤1h window
  cron.schedule('5 0 1 * *', async () => {
    try {
      await processMonthlyAccrual.execute();
    } catch (err) {
      console.error('[AccrualJob] monthly accrual failed:', err);
    }
  });
}
