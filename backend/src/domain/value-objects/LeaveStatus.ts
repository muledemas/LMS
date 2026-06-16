export enum LeaveStatus {
  Pending   = 'Pending',
  Approved  = 'Approved',
  Rejected  = 'Rejected',
  Cancelled = 'Cancelled',
}

export const VALID_TRANSITIONS: Record<LeaveStatus, LeaveStatus[]> = {
  [LeaveStatus.Pending]:   [LeaveStatus.Approved, LeaveStatus.Rejected, LeaveStatus.Cancelled],
  [LeaveStatus.Approved]:  [LeaveStatus.Cancelled],
  [LeaveStatus.Rejected]:  [],
  [LeaveStatus.Cancelled]: [],
};
