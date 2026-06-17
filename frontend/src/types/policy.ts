export type LeaveType = 'Annual' | 'Sick' | 'Maternity' | 'Paternity' | 'Unpaid';

export interface LeaveTypeConfig {
  id: string;
  leaveType: LeaveType;
  defaultEntitlementDays: number;
  maxBalance: number | null;
  active: boolean;
}

export interface BlackoutPeriod {
  id: string;
  leaveType: LeaveType | null;
  startDate: string;
  endDate: string;
  reason: string;
}
