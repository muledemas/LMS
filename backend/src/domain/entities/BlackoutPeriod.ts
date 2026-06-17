import { LeaveType } from '@domain/value-objects/LeaveType';

export interface BlackoutPeriodProps {
  id: string;
  leaveType: LeaveType | null;
  startDate: Date;
  endDate: Date;
  reason: string;
}

export class BlackoutPeriod {
  readonly id: string;
  readonly leaveType: LeaveType | null;
  readonly startDate: Date;
  readonly endDate: Date;
  readonly reason: string;

  constructor(props: BlackoutPeriodProps) {
    this.id        = props.id;
    this.leaveType = props.leaveType;
    this.startDate = props.startDate;
    this.endDate   = props.endDate;
    this.reason    = props.reason;
  }
}
