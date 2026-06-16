export interface PublicHolidayProps {
  id: string;
  date: Date;
  name: string;
  locale: string;
  country: string;
}

export class PublicHoliday {
  readonly id: string;
  readonly date: Date;
  readonly name: string;
  readonly locale: string;
  readonly country: string;

  constructor(props: PublicHolidayProps) {
    this.id      = props.id;
    this.date    = props.date;
    this.name    = props.name;
    this.locale  = props.locale;
    this.country = props.country;
  }
}
