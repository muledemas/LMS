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
import { GetTeamCalendarUseCase }             from '@application/use-cases/GetTeamCalendar';
import { CheckTeamCoverageUseCase }           from '@application/use-cases/CheckTeamCoverage';
import { GetICalFeedUseCase }                 from '@application/use-cases/GetICalFeed';
import { GetPublicHolidaysUseCase }           from '@application/use-cases/GetPublicHolidays';
import { CreatePublicHolidayUseCase }         from '@application/use-cases/CreatePublicHoliday';
import { PostgresPublicHolidayRepository }    from '@infrastructure/repositories/PostgresPublicHolidayRepository';
import { PostgresLeaveTypeConfigRepository }  from '@infrastructure/repositories/PostgresLeaveTypeConfigRepository';
import { PostgresBlackoutPeriodRepository }   from '@infrastructure/repositories/PostgresBlackoutPeriodRepository';
import { AdjustLeaveBalanceUseCase }          from '@application/use-cases/AdjustLeaveBalance';
import { GetLeaveTypeConfigsUseCase }         from '@application/use-cases/GetLeaveTypeConfigs';
import { UpsertLeaveTypeConfigUseCase }       from '@application/use-cases/UpsertLeaveTypeConfig';
import { GetBlackoutPeriodsUseCase }          from '@application/use-cases/GetBlackoutPeriods';
import { CreateBlackoutPeriodUseCase }        from '@application/use-cases/CreateBlackoutPeriod';
import { PostgresAuditLogRepository }         from '@infrastructure/repositories/PostgresAuditLogRepository';
import { PostgresReportRepository }           from '@infrastructure/repositories/PostgresReportRepository';
import { GetLeaveUtilizationReportUseCase }   from '@application/use-cases/GetLeaveUtilizationReport';
import { GetHeadcountForecastUseCase }        from '@application/use-cases/GetHeadcountForecast';
import { ExportReportUseCase }                from '@application/use-cases/ExportReport';
import { GetAuditLogUseCase }                 from '@application/use-cases/GetAuditLog';
import { SSOLoginUseCase }                    from '@application/use-cases/SSOLogin';
import { SyncHRISEmployeesUseCase }           from '@application/use-cases/SyncHRISEmployees';
import { ExportPayrollUseCase }               from '@application/use-cases/ExportPayroll';
import { HandleSlackActionUseCase }           from '@application/use-cases/HandleSlackAction';
import { OIDCProviderAdapter }                from '@infrastructure/oidc/OIDCProviderAdapter';
import { createAuthRouter }                   from '@presentation/routes/auth';
import { createLeaveRequestRouter }           from '@presentation/routes/leaveRequests';
import { createBalanceRouter }                from '@presentation/routes/balances';
import { createCalendarRouter }               from '@presentation/routes/calendar';
import { createPolicyRouter }                 from '@presentation/routes/policy';
import { createReportRouter }                 from '@presentation/routes/reports';
import { createIntegrationRouter }            from '@presentation/routes/integrations';

export function createApp() {
  const app = express();
  app.use(express.json());

  // Repositories
  const leaveRequestRepo     = new PostgresLeaveRequestRepository();
  const leaveBalanceRepo     = new PostgresLeaveBalanceRepository();
  const employeeRepo         = new PostgresEmployeeRepository();
  const accrualPolicyRepo    = new PostgresAccrualPolicyRepository();
  const leaveTransactionRepo = new PostgresLeaveTransactionRepository();
  const publicHolidayRepo    = new PostgresPublicHolidayRepository();
  const leaveTypeConfigRepo  = new PostgresLeaveTypeConfigRepository();
  const blackoutPeriodRepo   = new PostgresBlackoutPeriodRepository();
  const auditLogRepo         = new PostgresAuditLogRepository();
  const reportRepo           = new PostgresReportRepository();

  // Notification service (composite: in-app + email)
  const notifications = new CompositeNotificationService([
    new InAppNotificationService(),
    new EmailNotificationService(),
  ]);

  // Use-cases
  const submit              = new SubmitLeaveRequestUseCase(leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, blackoutPeriodRepo, auditLogRepo);
  const approve             = new ApproveLeaveRequestUseCase(leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo, auditLogRepo);
  const reject              = new RejectLeaveRequestUseCase(leaveRequestRepo, employeeRepo, notifications, auditLogRepo);
  const cancel              = new CancelLeaveRequestUseCase(leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo);
  const delegate            = new DelegateApprovalUseCase(leaveRequestRepo, employeeRepo, notifications);
  const escalate            = new EscalateLeaveRequestUseCase(leaveRequestRepo, employeeRepo, notifications);
  const processMonthlyAccrual   = new ProcessMonthlyAccrualUseCase(accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo);
  const processYearEndCarryOver = new ProcessYearEndCarryOverUseCase(accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo);
  const getLeaveBalances    = new GetLeaveBalancesUseCase(leaveBalanceRepo);
  const getLeaveTransactions = new GetLeaveTransactionsUseCase(leaveTransactionRepo);
  const createAccrualPolicy = new CreateAccrualPolicyUseCase(accrualPolicyRepo);
  const getTeamCalendar       = new GetTeamCalendarUseCase(employeeRepo, leaveRequestRepo);
  const checkTeamCoverage     = new CheckTeamCoverageUseCase(employeeRepo, leaveRequestRepo);
  const getICalFeed           = new GetICalFeedUseCase(leaveRequestRepo);
  const getPublicHolidays     = new GetPublicHolidaysUseCase(publicHolidayRepo);
  const createPublicHoliday   = new CreatePublicHolidayUseCase(publicHolidayRepo);
  const adjustLeaveBalance    = new AdjustLeaveBalanceUseCase(leaveBalanceRepo, leaveTransactionRepo, auditLogRepo);
  const getLeaveTypeConfigs   = new GetLeaveTypeConfigsUseCase(leaveTypeConfigRepo);
  const upsertLeaveTypeConfig = new UpsertLeaveTypeConfigUseCase(leaveTypeConfigRepo);
  const getBlackoutPeriods    = new GetBlackoutPeriodsUseCase(blackoutPeriodRepo);
  const createBlackoutPeriod   = new CreateBlackoutPeriodUseCase(blackoutPeriodRepo);
  const getLeaveUtilization    = new GetLeaveUtilizationReportUseCase(reportRepo);
  const getHeadcountForecastUC = new GetHeadcountForecastUseCase(reportRepo);
  const exportReportUC         = new ExportReportUseCase();
  const getAuditLog            = new GetAuditLogUseCase(auditLogRepo);
  const ssoLogin = process.env.OIDC_ISSUER
    ? new SSOLoginUseCase(new OIDCProviderAdapter(), employeeRepo)
    : undefined;
  const syncHRIS               = new SyncHRISEmployeesUseCase(employeeRepo, auditLogRepo);
  const exportPayroll          = new ExportPayrollUseCase(leaveRequestRepo, employeeRepo);
  const handleSlackAction      = new HandleSlackActionUseCase(
    leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo,
  );

  // Routes
  app.use('/api/auth',           createAuthRouter(employeeRepo, ssoLogin));
  app.use('/api/leave-requests', createLeaveRequestRouter({ submit, approve, reject, cancel, delegate }, leaveRequestRepo));
  app.use('/api/balances',       createBalanceRouter(getLeaveBalances, getLeaveTransactions, createAccrualPolicy, adjustLeaveBalance));
  app.use('/api/calendar',       createCalendarRouter(getTeamCalendar, checkTeamCoverage, getICalFeed, getPublicHolidays, createPublicHoliday));
  app.use('/api/policy',         createPolicyRouter(getLeaveTypeConfigs, upsertLeaveTypeConfig, getBlackoutPeriods, createBlackoutPeriod));
  app.use('/api/reports',        createReportRouter(getLeaveUtilization, getHeadcountForecastUC, exportReportUC, getAuditLog));
  app.use('/api/integrations',   createIntegrationRouter(syncHRIS, exportPayroll, handleSlackAction));

  // Global error handler
  app.use((_err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(_err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return { app, escalate, processMonthlyAccrual, processYearEndCarryOver };
}
