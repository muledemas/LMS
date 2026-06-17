import { Router, Response, NextFunction } from 'express';
import { authenticate, requireRole, AuthRequest } from '@presentation/middleware/auth';
import { GetLeaveUtilizationReportUseCase } from '@application/use-cases/GetLeaveUtilizationReport';
import { GetHeadcountForecastUseCase } from '@application/use-cases/GetHeadcountForecast';
import { ExportReportUseCase } from '@application/use-cases/ExportReport';
import { GetAuditLogUseCase } from '@application/use-cases/GetAuditLog';
import type { AuditAction } from '@domain/entities/AuditLog';

export function createReportRouter(
  getLeaveUtilization: GetLeaveUtilizationReportUseCase,
  getHeadcountForecast: GetHeadcountForecastUseCase,
  exportReport: ExportReportUseCase,
  getAuditLog: GetAuditLogUseCase,
): Router {
  const router = Router();

  // FR-22 + MAT-12: leave utilization report
  router.get(
    '/utilization',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { from, to } = req.query as { from?: string; to?: string };
        if (!from || !to) {
          res.status(400).json({ error: 'from and to query parameters are required' });
          return;
        }
        const result = await getLeaveUtilization.execute({
          from: new Date(from),
          to:   new Date(to),
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-23: headcount availability forecast
  router.get(
    '/forecast',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { from, to } = req.query as { from?: string; to?: string };
        if (!from || !to) {
          res.status(400).json({ error: 'from and to query parameters are required' });
          return;
        }
        const rows = await getHeadcountForecast.execute({
          from: new Date(from),
          to:   new Date(to),
        });
        res.json(rows);
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-24: export report as CSV or PDF (MAT-12 AC: must respond within 30s — synchronous)
  router.get(
    '/export',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { type, format, from, to } = req.query as {
          type?: string;
          format?: string;
          from?: string;
          to?: string;
        };

        if (type !== 'utilization') {
          res.status(400).json({ error: 'type must be utilization' });
          return;
        }
        if (format !== 'csv' && format !== 'pdf') {
          res.status(400).json({ error: 'format must be csv or pdf' });
          return;
        }
        if (!from || !to) {
          res.status(400).json({ error: 'from and to query parameters are required' });
          return;
        }

        const { rows } = await getLeaveUtilization.execute({
          from: new Date(from),
          to:   new Date(to),
        });

        const buffer = await exportReport.execute({ format, rows });

        if (format === 'csv') {
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="utilization-${from}-${to}.csv"`);
        } else {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="utilization-${from}-${to}.pdf"`);
        }
        res.send(buffer);
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-25: audit log
  router.get(
    '/audit-log',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { actorId, action, entityType, entityId, from, to } = req.query as Record<string, string | undefined>;
        const entries = await getAuditLog.execute({
          actorId,
          action:     action as AuditAction | undefined,
          entityType,
          entityId,
          from:       from ? new Date(from) : undefined,
          to:         to   ? new Date(to)   : undefined,
        });
        res.json(entries.map(e => ({
          id: e.id, actorId: e.actorId, action: e.action,
          entityType: e.entityType, entityId: e.entityId,
          metadata: e.metadata, createdAt: e.createdAt,
        })));
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
