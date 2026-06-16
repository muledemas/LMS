import { LeaveType } from '@domain/value-objects/LeaveType';

export type AccrualType = 'monthly' | 'annual_grant';

export interface AccrualPolicyProps {
  id: string;
  leaveType: LeaveType;
  accrualType: AccrualType;
  amountDays: number;
  carryOverMax: number | null;
  effectiveFrom: Date;
  active: boolean;
}

export class AccrualPolicy {
  readonly id: string;
  readonly leaveType: LeaveType;
  readonly accrualType: AccrualType;
  readonly amountDays: number;
  readonly carryOverMax: number | null;
  readonly effectiveFrom: Date;
  readonly active: boolean;

  constructor(props: AccrualPolicyProps) {
    this.id           = props.id;
    this.leaveType    = props.leaveType;
    this.accrualType  = props.accrualType;
    this.amountDays   = props.amountDays;
    this.carryOverMax = props.carryOverMax;
    this.effectiveFrom = props.effectiveFrom;
    this.active       = props.active;
  }

  isEffective(asOf: Date): boolean {
    return this.active && this.effectiveFrom <= asOf;
  }
}
