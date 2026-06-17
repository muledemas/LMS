import type { LeaveTypeConfigRepository } from '@application/ports/LeaveTypeConfigRepository';
import type { LeaveTypeConfig } from '@domain/entities/LeaveTypeConfig';

export class GetLeaveTypeConfigsUseCase {
  constructor(private readonly repo: LeaveTypeConfigRepository) {}

  async execute(): Promise<LeaveTypeConfig[]> {
    return this.repo.findAll();
  }
}
