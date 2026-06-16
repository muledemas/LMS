import type { LeaveType } from './leaveRequest';

export type AccrualType = 'monthly' | 'annual_grant';
export type TransactionKind = 'credit' | 'debit';

export interface LeaveBalance {
  leaveType: LeaveType;
  available: number;
  used: number;
}

export interface LeaveTransaction {
  id: string;
  leaveType: LeaveType;
  kind: TransactionKind;
  days: number;
  reason: string;
  createdAt: string;
}
