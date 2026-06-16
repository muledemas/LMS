import { LeaveTransaction } from '@domain/entities/LeaveTransaction';

export interface LeaveTransactionRepository {
  save(transaction: LeaveTransaction): Promise<void>;
  findByEmployee(employeeId: string): Promise<LeaveTransaction[]>;
}
