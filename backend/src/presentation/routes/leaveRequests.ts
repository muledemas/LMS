import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '@presentation/middleware/auth';
import {
  submitLeaveRequestSchema,
  rejectLeaveRequestSchema,
  delegateApprovalSchema,
} from '@presentation/validators/leaveRequest';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { SubmitLeaveRequestUseCase } from '@application/use-cases/SubmitLeaveRequest';
import { ApproveLeaveRequestUseCase } from '@application/use-cases/ApproveLeaveRequest';
import { RejectLeaveRequestUseCase } from '@application/use-cases/RejectLeaveRequest';
import { CancelLeaveRequestUseCase } from '@application/use-cases/CancelLeaveRequest';
import { DelegateApprovalUseCase } from '@application/use-cases/DelegateApproval';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

interface UseCases {
  submit:   SubmitLeaveRequestUseCase;
  approve:  ApproveLeaveRequestUseCase;
  reject:   RejectLeaveRequestUseCase;
  cancel:   CancelLeaveRequestUseCase;
  delegate: DelegateApprovalUseCase;
}

export function createLeaveRequestRouter(
  useCases: UseCases,
  leaveRequestRepo: LeaveRequestRepository,
): Router {
  const router = Router();
  router.use(authenticate);

  // POST /api/leave-requests — FR-01, FR-02, FR-03
  router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const parsed = submitLeaveRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      const { request } = await useCases.submit.execute({
        employeeId: req.employee!.employeeId,
        type:       parsed.data.type as LeaveType,
        startDate:  new Date(parsed.data.startDate),
        endDate:    new Date(parsed.data.endDate),
        note:       parsed.data.note,
      });
      res.status(201).json(request);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal error';
      const status  = message.startsWith('Insufficient') ? 422 : 400;
      res.status(status).json({ error: message });
    }
  });

  // GET /api/leave-requests — employee sees own requests
  router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
    const requests = await leaveRequestRepo.findByEmployee(req.employee!.employeeId);
    res.json(requests);
  });

  // PATCH /api/leave-requests/:id/approve — FR-04, MAT-9
  router.patch('/:id/approve', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await useCases.approve.execute({
        requestId:  req.params.id,
        approverId: req.employee!.employeeId,
      });
      res.status(204).end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal error';
      const status  = message.includes('authorised') ? 403 : 400;
      res.status(status).json({ error: message });
    }
  });

  // PATCH /api/leave-requests/:id/reject — FR-04
  router.patch('/:id/reject', async (req: AuthRequest, res: Response): Promise<void> => {
    const parsed = rejectLeaveRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      await useCases.reject.execute({
        requestId:  req.params.id,
        approverId: req.employee!.employeeId,
        comment:    parsed.data.comment,
      });
      res.status(204).end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal error';
      const status  = message.includes('authorised') ? 403 : 400;
      res.status(status).json({ error: message });
    }
  });

  // DELETE /api/leave-requests/:id — FR-06
  router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await useCases.cancel.execute({
        requestId:   req.params.id,
        requesterId: req.employee!.employeeId,
      });
      res.status(204).end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal error';
      const status  = message.includes('authorised') ? 403 : 400;
      res.status(status).json({ error: message });
    }
  });

  // PATCH /api/leave-requests/:id/delegate — FR-07
  router.patch('/:id/delegate', async (req: AuthRequest, res: Response): Promise<void> => {
    const parsed = delegateApprovalSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      await useCases.delegate.execute({
        requestId:  req.params.id,
        managerId:  req.employee!.employeeId,
        delegateId: parsed.data.delegateId,
      });
      res.status(204).end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal error';
      res.status(400).json({ error: message });
    }
  });

  return router;
}
