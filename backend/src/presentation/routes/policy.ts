import { Router, Response, NextFunction } from 'express';
import { authenticate, requireRole, AuthRequest } from '@presentation/middleware/auth';
import { GetLeaveTypeConfigsUseCase } from '@application/use-cases/GetLeaveTypeConfigs';
import { UpsertLeaveTypeConfigUseCase } from '@application/use-cases/UpsertLeaveTypeConfig';
import { GetBlackoutPeriodsUseCase } from '@application/use-cases/GetBlackoutPeriods';
import { CreateBlackoutPeriodUseCase } from '@application/use-cases/CreateBlackoutPeriod';
import { LeaveType, ALL_LEAVE_TYPES } from '@domain/value-objects/LeaveType';

export function createPolicyRouter(
  getLeaveTypeConfigs: GetLeaveTypeConfigsUseCase,
  upsertLeaveTypeConfig: UpsertLeaveTypeConfigUseCase,
  getBlackoutPeriods: GetBlackoutPeriodsUseCase,
  createBlackoutPeriod: CreateBlackoutPeriodUseCase,
): Router {
  const router = Router();

  // FR-18: get all leave type configurations
  router.get(
    '/leave-types',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (_req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const configs = await getLeaveTypeConfigs.execute();
        res.json(configs.map(c => ({
          id: c.id,
          leaveType: c.leaveType,
          defaultEntitlementDays: c.defaultEntitlementDays,
          maxBalance: c.maxBalance,
          active: c.active,
        })));
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-18: upsert a leave type configuration
  router.put(
    '/leave-types',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { leaveType, defaultEntitlementDays, maxBalance, active } = req.body as {
          leaveType: LeaveType;
          defaultEntitlementDays: number;
          maxBalance: number | null;
          active: boolean;
        };

        if (!ALL_LEAVE_TYPES.includes(leaveType)) {
          res.status(400).json({ error: `Invalid leaveType. Must be one of: ${ALL_LEAVE_TYPES.join(', ')}` });
          return;
        }
        if (typeof defaultEntitlementDays !== 'number' || defaultEntitlementDays < 0) {
          res.status(400).json({ error: 'defaultEntitlementDays must be a non-negative number' });
          return;
        }
        if (typeof active !== 'boolean') {
          res.status(400).json({ error: 'active must be a boolean' });
          return;
        }

        const config = await upsertLeaveTypeConfig.execute({
          leaveType, defaultEntitlementDays, maxBalance: maxBalance ?? null, active,
        });
        res.json({ id: config.id, leaveType: config.leaveType });
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-20: get all blackout periods
  router.get(
    '/blackout-periods',
    authenticate,
    async (_req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const periods = await getBlackoutPeriods.execute();
        res.json(periods.map(p => ({
          id: p.id,
          leaveType: p.leaveType,
          startDate: p.startDate,
          endDate: p.endDate,
          reason: p.reason,
        })));
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-20: create a blackout period
  router.post(
    '/blackout-periods',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { leaveType, startDate, endDate, reason } = req.body as {
          leaveType?: LeaveType;
          startDate: string;
          endDate: string;
          reason: string;
        };

        if (leaveType !== undefined && !ALL_LEAVE_TYPES.includes(leaveType)) {
          res.status(400).json({ error: `Invalid leaveType. Must be one of: ${ALL_LEAVE_TYPES.join(', ')}` });
          return;
        }
        if (!startDate || !endDate) {
          res.status(400).json({ error: 'startDate and endDate are required' });
          return;
        }
        if (!reason || typeof reason !== 'string') {
          res.status(400).json({ error: 'reason is required' });
          return;
        }

        const period = await createBlackoutPeriod.execute({
          leaveType: leaveType ?? null,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          reason,
        });
        res.status(201).json({ id: period.id });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
