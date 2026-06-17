import type { ReportRepository, ForecastRow } from '@application/ports/ReportRepository';

export interface GetHeadcountForecastInput {
  from: Date;
  to: Date;
}

export class GetHeadcountForecastUseCase {
  constructor(private readonly reportRepo: ReportRepository) {}

  async execute(input: GetHeadcountForecastInput): Promise<ForecastRow[]> {
    return this.reportRepo.getHeadcountForecast(input.from, input.to);
  }
}
