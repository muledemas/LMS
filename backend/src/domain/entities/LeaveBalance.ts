import { LeaveType } from '@domain/value-objects/LeaveType';

export interface LeaveBalanceProps {
  employeeId: string;
  leaveType: LeaveType;
  available: number;
  used: number;
}

export class LeaveBalance {
  readonly employeeId: string;
  readonly leaveType: LeaveType;
  available: number;
  used: number;

  constructor(props: LeaveBalanceProps) {
    this.employeeId = props.employeeId;
    this.leaveType  = props.leaveType;
    this.available  = props.available;
    this.used       = props.used;
  }

  canDeduct(days: number): boolean {
    return this.available >= days;
  }

  deduct(days: number): void {
    if (!this.canDeduct(days)) {
      throw new Error(
        `Insufficient balance: ${this.available} day(s) available, ${days} requested`
      );
    }
    this.available -= days;
    this.used      += days;
  }

  restore(days: number): void {
    this.available += days;
    this.used       = Math.max(0, this.used - days);
  }

  credit(days: number): void {
    this.available += days;
  }

  cap(max: number): number {
    if (this.available > max) {
      const lost     = this.available - max;
      this.available = max;
      return lost;
    }
    return 0;
  }
}
