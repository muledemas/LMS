import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole, AuthRequest } from '@presentation/middleware/auth';
import { SyncHRISEmployeesUseCase } from '@application/use-cases/SyncHRISEmployees';
import { ExportPayrollUseCase } from '@application/use-cases/ExportPayroll';
import { HandleSlackActionUseCase } from '@application/use-cases/HandleSlackAction';
import { verifyHmacSignature } from '@infrastructure/integrations/verifyHmacSignature';
import { createHmac, timingSafeEqual } from 'crypto';
import type { HRISEmployee } from '@domain/entities/HRISEmployee';

export function createIntegrationRouter(
  syncHRIS: SyncHRISEmployeesUseCase,
  exportPayroll: ExportPayrollUseCase,
  handleSlackAction: HandleSlackActionUseCase,
): Router {
  const router = Router();

  // FR-27: inbound HRIS sync — HMAC-SHA256 signed by shared secret
  router.post(
    '/hris/sync',
    (req: Request, res: Response, next: NextFunction): void => {
      const signature = req.headers['x-hris-signature'] as string | undefined;
      const secret    = process.env.HRIS_WEBHOOK_SECRET;
      if (!secret) { next(); return; }
      if (!signature) { res.status(401).json({ error: 'Missing HRIS signature' }); return; }
      const valid = verifyHmacSignature(secret, JSON.stringify(req.body), signature);
      if (!valid) { res.status(401).json({ error: 'Invalid HRIS signature' }); return; }
      next();
    },
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const payload = req.body as HRISEmployee[];
        if (!Array.isArray(payload)) {
          res.status(400).json({ error: 'Payload must be an array of employee records' });
          return;
        }
        const result = await syncHRIS.execute(payload);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-28: payroll export — approved Unpaid leave in range
  router.get(
    '/payroll/export',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { from, to, format } = req.query as { from?: string; to?: string; format?: string };
        if (!from || !to) {
          res.status(400).json({ error: 'from and to query parameters are required' });
          return;
        }
        const fmt = (format === 'json' ? 'json' : 'csv') as 'csv' | 'json';
        const buffer = await exportPayroll.execute({
          from: new Date(from), to: new Date(to), format: fmt,
        });
        if (fmt === 'csv') {
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="payroll-${from}-${to}.csv"`);
        } else {
          res.setHeader('Content-Type', 'application/json');
        }
        res.send(buffer);
      } catch (err) {
        next(err);
      }
    },
  );

  // FR-29: Slack interactive actions endpoint
  router.post(
    '/slack/events',
    (req: Request, res: Response, next: NextFunction): void => {
      const signingSecret = process.env.SLACK_SIGNING_SECRET;
      if (!signingSecret) { next(); return; }
      const timestamp  = req.headers['x-slack-request-timestamp'] as string | undefined;
      const slackSig   = req.headers['x-slack-signature'] as string | undefined;
      if (!timestamp || !slackSig) {
        res.status(401).json({ error: 'Missing Slack signature headers' });
        return;
      }
      const age = Math.abs(Date.now() / 1000 - Number(timestamp));
      if (age > 300) { res.status(401).json({ error: 'Slack request too old' }); return; }
      const baseString = `v0:${timestamp}:${JSON.stringify(req.body)}`;
      const computed   = `v0=${createHmac('sha256', signingSecret).update(baseString).digest('hex')}`;
      try {
        if (!timingSafeEqual(Buffer.from(slackSig), Buffer.from(computed))) {
          res.status(401).json({ error: 'Invalid Slack signature' }); return;
        }
      } catch {
        res.status(401).json({ error: 'Invalid Slack signature' }); return;
      }
      next();
    },
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { action, request_id: requestId, employee_id: employeeId, user_id: slackUserId } =
          req.body as {
            action?: string;
            request_id?: string;
            employee_id?: string;
            user_id?: string;
          };

        if (!action || !employeeId || !slackUserId) {
          res.status(400).json({ error: 'action, employee_id, and user_id are required' });
          return;
        }
        if (!['approve', 'reject', 'balance'].includes(action)) {
          res.status(400).json({ error: 'action must be approve, reject, or balance' });
          return;
        }

        const result = await handleSlackAction.execute({
          actionType:      action as 'approve' | 'reject' | 'balance',
          requestId:       requestId ?? null,
          actorSlackId:    slackUserId,
          actorEmployeeId: employeeId,
        });

        res.json({ text: result.message, outcome: result.outcome });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
