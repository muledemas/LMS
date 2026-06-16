import { LeaveStatus, VALID_TRANSITIONS } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';

export interface LeaveRequestProps {
  id: string;
  employeeId: string;
  managerId: string;
  skipLevelId: string;
  delegateId?: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  workingDays: number;
  status: LeaveStatus;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class LeaveRequest {
  readonly id: string;
  readonly employeeId: string;
  managerId: string;
  readonly skipLevelId: string;
  delegateId?: string;
  readonly type: LeaveType;
  readonly startDate: Date;
  readonly endDate: Date;
  readonly workingDays: number;
  status: LeaveStatus;
  readonly note?: string;
  readonly createdAt: Date;
  updatedAt: Date;

  constructor(props: LeaveRequestProps) {
    this.id          = props.id;
    this.employeeId  = props.employeeId;
    this.managerId   = props.managerId;
    this.skipLevelId = props.skipLevelId;
    this.delegateId  = props.delegateId;
    this.type        = props.type;
    this.startDate   = props.startDate;
    this.endDate     = props.endDate;
    this.workingDays = props.workingDays;
    this.status      = props.status;
    this.note        = props.note;
    this.createdAt   = props.createdAt;
    this.updatedAt   = props.updatedAt;
  }

  canTransitionTo(next: LeaveStatus): boolean {
    return VALID_TRANSITIONS[this.status].includes(next);
  }

  transition(next: LeaveStatus): void {
    if (!this.canTransitionTo(next)) {
      throw new Error(`Invalid transition: ${this.status} → ${next}`);
    }
    this.status    = next;
    this.updatedAt = new Date();
  }

  get currentApproverId(): string {
    return this.delegateId ?? this.managerId;
  }

  isCancellable(): boolean {
    return (
      this.status === LeaveStatus.Pending ||
      (this.status === LeaveStatus.Approved && this.startDate > new Date())
    );
  }
}
