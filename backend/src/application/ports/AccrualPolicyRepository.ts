import { AccrualPolicy } from '@domain/entities/AccrualPolicy';
import { LeaveType } from '@domain/value-objects/LeaveType';

export interface AccrualPolicyRepository {
  findAllActive(): Promise<AccrualPolicy[]>;
  findByLeaveType(leaveType: LeaveType): Promise<AccrualPolicy | null>;
  save(policy: AccrualPolicy): Promise<void>;
}
