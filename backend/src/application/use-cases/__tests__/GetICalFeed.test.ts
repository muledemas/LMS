import { GetICalFeedUseCase } from '../GetICalFeed';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

const approvedLeave = new LeaveRequest({
  id: 'req-1', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
  type: LeaveType.Annual,
  startDate: new Date('2025-06-02'), endDate: new Date('2025-06-06'),
  workingDays: 5, status: LeaveStatus.Approved,
  createdAt: new Date(), updatedAt: new Date(),
});

const pendingLeave = new LeaveRequest({
  id: 'req-2', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
  type: LeaveType.Sick,
  startDate: new Date('2025-07-01'), endDate: new Date('2025-07-02'),
  workingDays: 2, status: LeaveStatus.Pending,
  createdAt: new Date(), updatedAt: new Date(),
});

function makeRepo(leaves: LeaveRequest[]): jest.Mocked<LeaveRequestRepository> {
  return {
    save: jest.fn(), findById: jest.fn(),
    findByEmployee: jest.fn().mockResolvedValue(leaves),
    findPendingOlderThan: jest.fn(), findApprovedForEmployees: jest.fn(),
  };
}

describe('GetICalFeedUseCase — FR-16', () => {
  it('produces a VCALENDAR with one VEVENT per approved leave', async () => {
    const repo    = makeRepo([approvedLeave, pendingLeave]);
    const useCase = new GetICalFeedUseCase(repo);
    const ical    = await useCase.execute('emp-1');

    expect(ical).toContain('BEGIN:VCALENDAR');
    expect(ical).toContain('END:VCALENDAR');
    // Only the approved leave appears as VEVENT
    expect((ical.match(/BEGIN:VEVENT/g) ?? []).length).toBe(1);
    expect(ical).toContain('DTSTART;VALUE=DATE:20250602');
    // iCal DTEND is exclusive — one day after endDate
    expect(ical).toContain('DTEND;VALUE=DATE:20250607');
    expect(ical).toContain('Annual');
  });

  it('returns an empty VCALENDAR when employee has no approved leaves', async () => {
    const repo    = makeRepo([pendingLeave]);
    const useCase = new GetICalFeedUseCase(repo);
    const ical    = await useCase.execute('emp-1');

    expect(ical).toContain('BEGIN:VCALENDAR');
    expect(ical).not.toContain('BEGIN:VEVENT');
  });
});
