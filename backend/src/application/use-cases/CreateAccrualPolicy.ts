import { v4 as uuid } from 'uuid';
import { AccrualPolicy, AccrualType } from '@domain/entities/AccrualPolicy';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { AccrualPolicyRepository } from '@application/ports/AccrualPolicyRepository';

export interface CreateAccrualPolicyInput {
  leaveType: LeaveType;
  accrualType: AccrualType;
  amountDays: number;
  carryOverMax?: number;
  effectiveFrom: Date;
}

export class CreateAccrualPolicyUseCase {
  constructor(private readonly accrualPolicyRepo: AccrualPolicyRepository) {}

  async execute(input: CreateAccrualPolicyInput): Promise<AccrualPolicy> {
    const policy = new AccrualPolicy({
      id:            uuid(),
      leaveType:     input.leaveType,
      accrualType:   input.accrualType,
      amountDays:    input.amountDays,
      carryOverMax:  input.carryOverMax ?? null,
      effectiveFrom: input.effectiveFrom,
      active:        true,
    });
    await this.accrualPolicyRepo.save(policy);
    return policy;
  }
}
