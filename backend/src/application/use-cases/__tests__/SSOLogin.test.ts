import { SSOLoginUseCase } from '../SSOLogin';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { OIDCProvider } from '@application/ports/OIDCProvider';

const existingEmployee: Employee = {
  id: 'emp-1', email: 'alice@corp.com', name: 'Alice',
  role: 'Employee', managerId: null, skipLevelId: null, passwordHash: '',
  department: null, grade: null, region: null, contractType: null, externalId: 'oidc-sub-1',
};

function makeMocks() {
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(),
    findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
  };
  const oidcProvider: jest.Mocked<OIDCProvider> = {
    getAuthUrl: jest.fn(),
    handleCallback: jest.fn(),
  };
  return { employeeRepo, oidcProvider };
}

describe('SSOLoginUseCase — FR-26', () => {
  it('returns a JWT when OIDC callback matches an existing employee by email', async () => {
    const { employeeRepo, oidcProvider } = makeMocks();
    oidcProvider.handleCallback.mockResolvedValue({
      sub: 'oidc-sub-1', email: 'alice@corp.com', name: 'Alice',
    });
    employeeRepo.findByEmail.mockResolvedValue(existingEmployee);

    const useCase = new SSOLoginUseCase(oidcProvider, employeeRepo);
    const { token, employee } = await useCase.execute({ code: 'auth-code', state: 'state-xyz' });

    expect(typeof token).toBe('string');
    expect(token.split('.').length).toBe(3);
    expect(employee.email).toBe('alice@corp.com');
    expect(oidcProvider.handleCallback).toHaveBeenCalledWith('auth-code', 'state-xyz');
  });

  it('throws when OIDC claims email does not match any LMS employee', async () => {
    const { employeeRepo, oidcProvider } = makeMocks();
    oidcProvider.handleCallback.mockResolvedValue({
      sub: 'oidc-sub-99', email: 'unknown@corp.com', name: 'Unknown',
    });
    employeeRepo.findByEmail.mockResolvedValue(null);

    const useCase = new SSOLoginUseCase(oidcProvider, employeeRepo);
    await expect(
      useCase.execute({ code: 'auth-code', state: 'state-xyz' }),
    ).rejects.toThrow('No LMS account found');
  });

  it('returns auth URL from getAuthUrl', async () => {
    const { employeeRepo, oidcProvider } = makeMocks();
    oidcProvider.getAuthUrl.mockResolvedValue('https://idp.example.com/auth?state=abc');

    const useCase = new SSOLoginUseCase(oidcProvider, employeeRepo);
    const url = await useCase.getAuthUrl('abc');

    expect(url).toBe('https://idp.example.com/auth?state=abc');
    expect(oidcProvider.getAuthUrl).toHaveBeenCalledWith('abc');
  });
});
