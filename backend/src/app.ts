import express from 'express';
import { PostgresLeaveRequestRepository }     from '@infrastructure/repositories/PostgresLeaveRequestRepository';
import { PostgresLeaveBalanceRepository }     from '@infrastructure/repositories/PostgresLeaveBalanceRepository';
import { PostgresEmployeeRepository }         from '@infrastructure/repositories/PostgresEmployeeRepository';
import { PostgresAccrualPolicyRepository }    from '@infrastructure/repositories/PostgresAccrualPolicyRepository';
import { PostgresLeaveTransactionRepository } from '@infrastructure/repositories/PostgresLeaveTransactionRepository';
import { InAppNotificationService }           from '@infrastructure/notifications/InAppNotificationService';
import { EmailNotificationService }           from '@infrastructure/notifications/EmailNotificationService';
import { CompositeNotificationService }       from '@infrastructure/notifications/CompositeNotificationService';
import { SubmitLeaveRequestUseCase }          from '@application/use-cases/SubmitLeaveRequest';
import { ApproveLeaveRequestUseCase }         from '@application/use-cases/ApproveLeaveRequest';
import { RejectLeaveRequestUseCase }          from '@application/use-cases/RejectLeaveRequest';
import { CancelLeaveRequestUseCase }          from '@application/use-cases/CancelLeaveRequest';
import { DelegateApprovalUseCase }            from '@application/use-cases/DelegateApproval';
import { EscalateLeaveRequestUseCase }        from '@application/use-cases/EscalateLeaveRequest';
import { ProcessMonthlyAccrualUseCase }       from '@application/use-cases/ProcessMonthlyAccrual';
import { ProcessYearEndCarryOverUseCase }     from '@application/use-cases/ProcessYearEndCarryOver';
import { GetLeaveBalancesUseCase }            from '@application/use-cases/GetLeaveBalances';
import { GetLeaveTransactionsUseCase }        from '@application/use-cases/GetLeaveTransactions';
import { CreateAccrualPolicyUseCase }         from '@application/use-cases/CreateAccrualPolicy';
import { createAuthRouter }                   from '@presentation/routes/auth';
import { createLeaveRequestRouter }           from '@presentation/routes/leaveRequests';
import { createBalanceRouter }                from '@presentation/routes/balances';

export function createApp() {
  const app = express();
  app.use(express.json());

  // Repositories
  const leaveRequestRepo     = new PostgresLeaveRequestRepository();
  const leaveBalanceRepo     = new PostgresLeaveBalanceRepository();
  const employeeRepo         = new PostgresEmployeeRepository();
  const accrualPolicyRepo    = new PostgresAccrualPolicyRepository();
  const leaveTransactionRepo = new PostgresLeaveTransactionRepository();

  // Notification service (composite: in-app + email)
  const notifications = new CompositeNotificationService([
    new InAppNotificationService(),
    new EmailNotificationService(),
  ]);

  // Use-cases
  const submit              = new SubmitLeaveRequestUseCase(leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications);
  const approve             = new ApproveLeaveRequestUseCase(leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo);
  const reject              = new RejectLeaveRequestUseCase(leaveRequestRepo, employeeRepo, notifications);
  const cancel              = new CancelLeaveRequestUseCase(leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo);
  const delegate            = new DelegateApprovalUseCase(leaveRequestRepo, employeeRepo, notifications);
  const escalate            = new EscalateLeaveRequestUseCase(leaveRequestRepo, employeeRepo, notifications);
  const processMonthlyAccrual   = new ProcessMonthlyAccrualUseCase(accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo);
  const processYearEndCarryOver = new ProcessYearEndCarryOverUseCase(accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo);
  const getLeaveBalances    = new GetLeaveBalancesUseCase(leaveBalanceRepo);
  const getLeaveTransactions = new GetLeaveTransactionsUseCase(leaveTransactionRepo);
  const createAccrualPolicy = new CreateAccrualPolicyUseCase(accrualPolicyRepo);

  // Routes
  app.use('/api/auth',           createAuthRouter(employeeRepo));
  app.use('/api/leave-requests', createLeaveRequestRouter({ submit, approve, reject, cancel, delegate }, leaveRequestRepo));
  app.use('/api/balances',       createBalanceRouter(getLeaveBalances, getLeaveTransactions, createAccrualPolicy));

  // Global error handler
  app.use((_err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(_err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return { app, escalate, processMonthlyAccrual, processYearEndCarryOver };
}
