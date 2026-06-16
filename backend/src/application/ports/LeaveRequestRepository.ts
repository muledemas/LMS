import { LeaveRequest } from '@domain/entities/LeaveRequest';

export interface LeaveRequestRepository {
  save(request: LeaveRequest): Promise<void>;
  findById(id: string): Promise<LeaveRequest | null>;
  findByEmployee(employeeId: string): Promise<LeaveRequest[]>;
  findPendingOlderThan(date: Date): Promise<LeaveRequest[]>;
  findApprovedForEmployees(employeeIds: string[], from: Date, to: Date): Promise<LeaveRequest[]>;
}
