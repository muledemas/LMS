import { LeaveType } from '@domain/value-objects/LeaveType';

export type TransactionKind = 'credit' | 'debit';

export interface LeaveTransactionProps {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  kind: TransactionKind;
  days: number;
  reason: string;
  referenceId: string | null;
  createdAt: Date;
}

export class LeaveTransaction {
  readonly id: string;
  readonly employeeId: string;
  readonly leaveType: LeaveType;
  readonly kind: TransactionKind;
  readonly days: number;
  readonly reason: string;
  readonly referenceId: string | null;
  readonly createdAt: Date;

  constructor(props: LeaveTransactionProps) {
    this.id          = props.id;
    this.employeeId  = props.employeeId;
    this.leaveType   = props.leaveType;
    this.kind        = props.kind;
    this.days        = props.days;
    this.reason      = props.reason;
    this.referenceId = props.referenceId;
    this.createdAt   = props.createdAt;
  }
}
