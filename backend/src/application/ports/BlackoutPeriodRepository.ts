import { BlackoutPeriod } from '@domain/entities/BlackoutPeriod';
import { LeaveType } from '@domain/value-objects/LeaveType';

export interface BlackoutPeriodRepository {
  findOverlapping(leaveType: LeaveType, startDate: Date, endDate: Date): Promise<BlackoutPeriod[]>;
  findAll(): Promise<BlackoutPeriod[]>;
  save(period: BlackoutPeriod): Promise<void>;
}
