export type Role = 'Employee' | 'Manager' | 'HRAdmin' | 'SuperAdmin';

export interface Employee {
  id: string;
  email: string;
  name: string;
  role: Role;
  managerId: string | null;
  skipLevelId: string | null;
  passwordHash: string;
}

export interface EmployeeRepository {
  findById(id: string): Promise<Employee | null>;
  findByEmail(email: string): Promise<Employee | null>;
  findAll(): Promise<Employee[]>;
  findByManagerId(managerId: string): Promise<Employee[]>;
}
