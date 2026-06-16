import type { LeaveType } from './leaveRequest';

export interface CalendarEntry {
  requestId: string;
  employeeId: string;
  employeeName: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  workingDays: number;
}

export interface CoverageResult {
  teamSize: number;
  threshold: number;
  wouldViolate: boolean;
  minCoverage: number;
  conflictDates: string[];
}

export interface PublicHoliday {
  id: string;
  date: string;
  name: string;
  locale: string;
  country: string;
}
