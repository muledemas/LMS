import type { Role } from '@application/ports/EmployeeRepository';

export interface HRISEmployee {
  externalId: string;
  email: string;
  name: string;
  role: Role;
  department: string | null;
  grade: string | null;
  region: string | null;
  contractType: string | null;
  managerExternalId: string | null;
}
