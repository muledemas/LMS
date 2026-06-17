import { LeaveTypeConfig } from '@domain/entities/LeaveTypeConfig';
import { LeaveType } from '@domain/value-objects/LeaveType';

export interface LeaveTypeConfigRepository {
  findAll(): Promise<LeaveTypeConfig[]>;
  findByLeaveType(leaveType: LeaveType): Promise<LeaveTypeConfig | null>;
  save(config: LeaveTypeConfig): Promise<void>;
}
