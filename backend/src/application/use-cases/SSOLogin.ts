import jwt from 'jsonwebtoken';
import type { OIDCProvider } from '@application/ports/OIDCProvider';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';

export interface SSOLoginOutput {
  token: string;
  employee: Employee;
}

export class SSOLoginUseCase {
  constructor(
    private readonly oidcProvider: OIDCProvider,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async getAuthUrl(state: string): Promise<string> {
    return this.oidcProvider.getAuthUrl(state);
  }

  async execute(input: { code: string; state: string }): Promise<SSOLoginOutput> {
    const claims = await this.oidcProvider.handleCallback(input.code, input.state);

    const employee = await this.employeeRepo.findByEmail(claims.email);
    if (!employee) {
      throw new Error(`No LMS account found for email: ${claims.email}`);
    }

    const token = jwt.sign(
      { employeeId: employee.id, email: employee.email, role: employee.role },
      process.env.JWT_SECRET!,
      { expiresIn: '8h' },
    );

    return { token, employee };
  }
}
