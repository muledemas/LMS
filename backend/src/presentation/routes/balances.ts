import { Router, Response, NextFunction } from 'express';
import { authenticate, requireRole, AuthRequest } from '@presentation/middleware/auth';
import { GetLeaveBalancesUseCase } from '@application/use-cases/GetLeaveBalances';
import { GetLeaveTransactionsUseCase } from '@application/use-cases/GetLeaveTransactions';
import { CreateAccrualPolicyUseCase } from '@application/use-cases/CreateAccrualPolicy';
import { AdjustLeaveBalanceUseCase } from '@application/use-cases/AdjustLeaveBalance';
import { LeaveType, ALL_LEAVE_TYPES } from '@domain/value-objects/LeaveType';

export function createBalanceRouter(
  getLeaveBalances: GetLeaveBalancesUseCase,
  getLeaveTransactions: GetLeaveTransactionsUseCase,
  createAccrualPolicy: CreateAccrualPolicyUseCase,
  adjustLeaveBalance: AdjustLeaveBalanceUseCase,
): Router {
  const router = Router();

  // FR-09: employee views own leave balances
  router.get('/', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const balances = await getLeaveBalances.execute(req.employee!.employeeId);
      res.json(balances.map(b => ({ leaveType: b.leaveType, available: b.available, used: b.used })));
    } catch (err) {
      next(err);
    }
  });

  // FR-13: employee views own transaction history
  router.get('/transactions', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const transactions = await getLeaveTransactions.execute(req.employee!.employeeId);
      res.json(transactions.map(t => ({
        id: t.id, leaveType: t.leaveType, kind: t.kind,
        days: t.days, reason: t.reason, createdAt: t.createdAt,
      })));
    } catch (err) {
      next(err);
    }
  });

  // FR-10: HR Admin creates accrual policy
  router.post(
    '/accrual-policies',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { leaveType, accrualType, amountDays, carryOverMax, effectiveFrom } = req.body as {
          leaveType: LeaveType;
          accrualType: 'monthly' | 'annual_grant';
          amountDays: number;
          carryOverMax?: number;
          effectiveFrom: string;
        };

        if (!ALL_LEAVE_TYPES.includes(leaveType)) {
          res.status(400).json({ error: `Invalid leaveType. Must be one of: ${ALL_LEAVE_TYPES.join(', ')}` });
          return;
        }
        if (!['monthly', 'annual_grant'].includes(accrualType)) {
          res.status(400).json({ error: 'accrualType must be monthly or annual_grant' });
          return;
        }
        if (typeof amountDays !== 'number' || amountDays <= 0) {
          res.status(400).json({ error: 'amountDays must be a positive number' });
          return;
        }

        const policy = await createAccrualPolicy.execute({
          leaveType,
          accrualType,
          amountDays,
          carryOverMax,
          effectiveFrom: new Date(effectiveFrom),
        });
        res.status(201).json({ id: policy.id });
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-16: HR Admin manually adjusts employee balance
  router.post(
    '/adjust',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { employeeId, leaveType, adjustmentDays, reason } = req.body as {
          employeeId: string;
          leaveType: LeaveType;
          adjustmentDays: number;
          reason: string;
        };

        if (!employeeId || typeof employeeId !== 'string') {
          res.status(400).json({ error: 'employeeId is required' });
          return;
        }
        if (!ALL_LEAVE_TYPES.includes(leaveType)) {
          res.status(400).json({ error: `Invalid leaveType. Must be one of: ${ALL_LEAVE_TYPES.join(', ')}` });
          return;
        }
        if (typeof adjustmentDays !== 'number' || adjustmentDays === 0) {
          res.status(400).json({ error: 'adjustmentDays must be a non-zero number' });
          return;
        }
        if (!reason || typeof reason !== 'string') {
          res.status(400).json({ error: 'reason is required' });
          return;
        }

        const balance = await adjustLeaveBalance.execute({ employeeId, leaveType, adjustmentDays, reason });
        res.json({ leaveType: balance.leaveType, available: balance.available, used: balance.used });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
