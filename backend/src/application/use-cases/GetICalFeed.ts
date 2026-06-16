import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

function icalDate(d: Date): string {
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

function addDay(d: Date): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + 1);
  return next;
}

export class GetICalFeedUseCase {
  constructor(private readonly leaveRequestRepo: LeaveRequestRepository) {}

  async execute(employeeId: string): Promise<string> {
    const all      = await this.leaveRequestRepo.findByEmployee(employeeId);
    const approved = all.filter(l => l.status === LeaveStatus.Approved);

    const events = approved.map(l =>
      [
        'BEGIN:VEVENT',
        `UID:${l.id}@lms`,
        `DTSTART;VALUE=DATE:${icalDate(l.startDate)}`,
        `DTEND;VALUE=DATE:${icalDate(addDay(l.endDate))}`,
        `SUMMARY:${l.type} Leave`,
        'END:VEVENT',
      ].join('\r\n'),
    );

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//LMS//Leave Management System//EN',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');
  }
}
