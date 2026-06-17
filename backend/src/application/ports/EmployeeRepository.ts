export type Role = 'Employee' | 'Manager' | 'HRAdmin' | 'SuperAdmin';

export interface Employee {
  id: string;
  email: string;
  name: string;
  role: Role;
  managerId: string | null;
  skipLevelId: string | null;
  passwordHash: string;
  department: string | null;
  grade: string | null;
  region: string | null;
  contractType: string | null;
  externalId?: string | null;
}

export interface UpsertFromHRISInput {
  externalId: string;
  email: string;
  name: string;
  role: Role;
  department: string | null;
  grade: string | null;
  region: string | null;
  contractType: string | null;
  managerId: string | null;
}

export interface EmployeeRepository {
  findById(id: string): Promise<Employee | null>;
  findByEmail(email: string): Promise<Employee | null>;
  findAll(): Promise<Employee[]>;
  findByManagerId(managerId: string): Promise<Employee[]>;
  findByExternalId(externalId: string): Promise<Employee | null>;
  upsertFromHRIS(data: UpsertFromHRISInput): Promise<Employee>;
}
