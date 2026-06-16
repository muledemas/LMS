import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveType } from '@domain/value-objects/LeaveType';

export interface LeaveBalanceRepository {
  findByEmployeeAndType(employeeId: string, leaveType: LeaveType): Promise<LeaveBalance | null>;
  save(balance: LeaveBalance): Promise<void>;
}
