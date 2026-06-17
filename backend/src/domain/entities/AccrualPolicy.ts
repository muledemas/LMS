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
  scopeDepartment?: string | null;
  scopeGrade?: string | null;
  scopeRegion?: string | null;
  scopeContractType?: string | null;
}

export class AccrualPolicy {
  readonly id: string;
  readonly leaveType: LeaveType;
  readonly accrualType: AccrualType;
  readonly amountDays: number;
  readonly carryOverMax: number | null;
  readonly effectiveFrom: Date;
  readonly active: boolean;
  readonly scopeDepartment: string | null;
  readonly scopeGrade: string | null;
  readonly scopeRegion: string | null;
  readonly scopeContractType: string | null;

  constructor(props: AccrualPolicyProps) {
    this.id                = props.id;
    this.leaveType         = props.leaveType;
    this.accrualType       = props.accrualType;
    this.amountDays        = props.amountDays;
    this.carryOverMax      = props.carryOverMax;
    this.effectiveFrom     = props.effectiveFrom;
    this.active            = props.active;
    this.scopeDepartment   = props.scopeDepartment   ?? null;
    this.scopeGrade        = props.scopeGrade        ?? null;
    this.scopeRegion       = props.scopeRegion       ?? null;
    this.scopeContractType = props.scopeContractType ?? null;
  }

  isEffective(asOf: Date): boolean {
    return this.active && this.effectiveFrom <= asOf;
  }
}
