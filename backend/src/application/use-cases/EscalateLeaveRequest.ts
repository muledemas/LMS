import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';

export class EscalateLeaveRequestUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly notifications: NotificationService,
  ) {}

  async execute(): Promise<number> {
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const overdue = await this.leaveRequestRepo.findPendingOlderThan(cutoff);

    let escalated = 0;

    for (const request of overdue) {
      // Already escalated to skip-level — skip
      if (request.delegateId === request.skipLevelId) continue;

      const skipLevel = await this.employeeRepo.findById(request.skipLevelId);
      if (!skipLevel) continue;

      request.delegateId = request.skipLevelId;
      request.updatedAt  = new Date();
      await this.leaveRequestRepo.save(request);

      await this.notifications.send({
        recipientId:    skipLevel.id,
        recipientEmail: skipLevel.email,
        type:           'leave_escalated',
        subject:        'Escalated: leave request awaiting approval',
        body:           `A leave request has been pending for over 48 hours without action. As skip-level manager you now have approval authority. Request ID: ${request.id}`,
        referenceId:    request.id,
      });

      escalated++;
    }

    return escalated;
  }
}
