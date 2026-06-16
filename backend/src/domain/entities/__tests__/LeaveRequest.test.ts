import { LeaveRequest } from '../LeaveRequest';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';

function makeRequest(overrides: Partial<ConstructorParameters<typeof LeaveRequest>[0]> = {}): LeaveRequest {
  const now = new Date();
  return new LeaveRequest({
    id:          'req-1',
    employeeId:  'emp-1',
    managerId:   'mgr-1',
    skipLevelId: 'skip-1',
    type:        LeaveType.Annual,
    startDate:   new Date(now.getFullYear() + 1, 0, 10),
    endDate:     new Date(now.getFullYear() + 1, 0, 15),
    workingDays: 4,
    status:      LeaveStatus.Pending,
    createdAt:   now,
    updatedAt:   now,
    ...overrides,
  });
}

describe('LeaveRequest', () => {
  describe('transition()', () => {
    it('allows Pending → Approved', () => {
      const req = makeRequest();
      req.transition(LeaveStatus.Approved);
      expect(req.status).toBe(LeaveStatus.Approved);
    });

    it('allows Pending → Rejected', () => {
      const req = makeRequest();
      req.transition(LeaveStatus.Rejected);
      expect(req.status).toBe(LeaveStatus.Rejected);
    });

    it('allows Pending → Cancelled', () => {
      const req = makeRequest();
      req.transition(LeaveStatus.Cancelled);
      expect(req.status).toBe(LeaveStatus.Cancelled);
    });

    it('allows Approved → Cancelled', () => {
      const req = makeRequest({ status: LeaveStatus.Approved });
      req.transition(LeaveStatus.Cancelled);
      expect(req.status).toBe(LeaveStatus.Cancelled);
    });

    it('throws on invalid transition Rejected → Approved', () => {
      const req = makeRequest({ status: LeaveStatus.Rejected });
      expect(() => req.transition(LeaveStatus.Approved)).toThrow('Invalid transition');
    });

    it('throws on invalid transition Cancelled → Approved', () => {
      const req = makeRequest({ status: LeaveStatus.Cancelled });
      expect(() => req.transition(LeaveStatus.Approved)).toThrow('Invalid transition');
    });
  });

  describe('isCancellable()', () => {
    it('returns true when Pending', () => {
      expect(makeRequest().isCancellable()).toBe(true);
    });

    it('returns true when Approved and start date is in the future', () => {
      const req = makeRequest({ status: LeaveStatus.Approved });
      expect(req.isCancellable()).toBe(true);
    });

    it('returns false when Rejected', () => {
      expect(makeRequest({ status: LeaveStatus.Rejected }).isCancellable()).toBe(false);
    });

    it('returns false when Cancelled', () => {
      expect(makeRequest({ status: LeaveStatus.Cancelled }).isCancellable()).toBe(false);
    });
  });

  describe('currentApproverId', () => {
    it('returns managerId when no delegate', () => {
      expect(makeRequest().currentApproverId).toBe('mgr-1');
    });

    it('returns delegateId when set', () => {
      expect(makeRequest({ delegateId: 'delegate-1' }).currentApproverId).toBe('delegate-1');
    });
  });
});
