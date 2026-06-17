import { LeaveType } from '@domain/value-objects/LeaveType';

export interface LeaveTypeConfigProps {
  id: string;
  leaveType: LeaveType;
  defaultEntitlementDays: number;
  maxBalance: number | null;
  active: boolean;
}

export class LeaveTypeConfig {
  readonly id: string;
  readonly leaveType: LeaveType;
  readonly defaultEntitlementDays: number;
  readonly maxBalance: number | null;
  readonly active: boolean;

  constructor(props: LeaveTypeConfigProps) {
    this.id                     = props.id;
    this.leaveType              = props.leaveType;
    this.defaultEntitlementDays = props.defaultEntitlementDays;
    this.maxBalance             = props.maxBalance;
    this.active                 = props.active;
  }
}
