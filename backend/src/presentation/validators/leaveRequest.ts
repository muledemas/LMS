import { z } from 'zod';
import { ALL_LEAVE_TYPES } from '@domain/value-objects/LeaveType';

export const submitLeaveRequestSchema = z.object({
  type:      z.enum(ALL_LEAVE_TYPES as [string, ...string[]]),
  startDate: z.string().datetime({ offset: true }).or(z.string().date()),
  endDate:   z.string().datetime({ offset: true }).or(z.string().date()),
  note:      z.string().max(500).optional(),
});

export const rejectLeaveRequestSchema = z.object({
  comment: z.string().max(500).optional(),
});

export const delegateApprovalSchema = z.object({
  delegateId: z.string().uuid(),
});
