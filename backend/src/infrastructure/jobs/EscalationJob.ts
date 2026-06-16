import cron from 'node-cron';
import { EscalateLeaveRequestUseCase } from '@application/use-cases/EscalateLeaveRequest';

export function startEscalationJob(useCase: EscalateLeaveRequestUseCase): void {
  // Runs every 15 minutes
  cron.schedule('*/15 * * * *', async () => {
    try {
      const count = await useCase.execute();
      if (count > 0) {
        console.log(`[escalation] escalated ${count} overdue request(s)`);
      }
    } catch (err) {
      console.error('[escalation] job failed:', err);
    }
  });
  console.log('[escalation] job scheduled (every 15 min)');
}
