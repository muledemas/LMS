export class DateRange {
  readonly startDate: Date;
  readonly endDate: Date;

  constructor(startDate: Date, endDate: Date) {
    if (startDate >= endDate) {
      throw new Error('Start date must be before end date');
    }
    this.startDate = startDate;
    this.endDate   = endDate;
  }

  get workingDays(): number {
    let count = 0;
    const cursor = new Date(this.startDate);
    while (cursor <= this.endDate) {
      const day = cursor.getDay();
      if (day !== 0 && day !== 6) count++;
      cursor.setDate(cursor.getDate() + 1);
    }
    return count;
  }

  isInFuture(): boolean {
    return this.startDate > new Date();
  }
}
