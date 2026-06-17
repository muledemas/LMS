import type { BlackoutPeriodRepository } from '@application/ports/BlackoutPeriodRepository';
import type { BlackoutPeriod } from '@domain/entities/BlackoutPeriod';

export class GetBlackoutPeriodsUseCase {
  constructor(private readonly repo: BlackoutPeriodRepository) {}

  async execute(): Promise<BlackoutPeriod[]> {
    return this.repo.findAll();
  }
}
