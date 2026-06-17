import { v4 as uuidv4 } from 'uuid';
import { BlackoutPeriod } from '@domain/entities/BlackoutPeriod';
import type { BlackoutPeriodRepository } from '@application/ports/BlackoutPeriodRepository';
import type { LeaveType } from '@domain/value-objects/LeaveType';

export interface CreateBlackoutPeriodInput {
  leaveType: LeaveType | null;
  startDate: Date;
  endDate: Date;
  reason: string;
}

export class CreateBlackoutPeriodUseCase {
  constructor(private readonly repo: BlackoutPeriodRepository) {}

  async execute(input: CreateBlackoutPeriodInput): Promise<BlackoutPeriod> {
    if (input.endDate < input.startDate) {
      throw new Error('endDate must be on or after startDate');
    }
    const period = new BlackoutPeriod({
      id: uuidv4(),
      leaveType: input.leaveType,
      startDate: input.startDate,
      endDate: input.endDate,
      reason: input.reason,
    });
    await this.repo.save(period);
    return period;
  }
}
