export type LeaveType   = 'Annual' | 'Sick' | 'Maternity' | 'Paternity' | 'Unpaid';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface LeaveRequest {
  id:          string;
  employeeId:  string;
  managerId:   string;
  skipLevelId: string;
  delegateId?: string;
  type:        LeaveType;
  startDate:   string;
  endDate:     string;
  workingDays: number;
  status:      LeaveStatus;
  note?:       string;
  createdAt:   string;
  updatedAt:   string;
}

export interface SubmitLeaveRequestPayload {
  type:      LeaveType;
  startDate: string;
  endDate:   string;
  note?:     string;
}
