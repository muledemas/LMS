import { render, screen, waitFor } from '@testing-library/react';
import { SSOLoginButton } from './SSOLoginButton';

const mockFetch = (available: boolean) => {
  global.fetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve({ available }),
  } as unknown as Response);
};

describe('SSOLoginButton', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders the link when SSO is available (FR-26)', async () => {
    mockFetch(true);
    render(<SSOLoginButton />);
    const link = await screen.findByRole('button', { name: /Sign in with SSO/ });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/api/auth/sso/login');
  });

  it('renders nothing when SSO is not available', async () => {
    mockFetch(false);
    render(<SSOLoginButton />);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Sign in with SSO/ })).not.toBeInTheDocument();
    });
  });

  it('uses a custom ssoLoginUrl when SSO is available', async () => {
    mockFetch(true);
    render(<SSOLoginButton ssoLoginUrl="/custom/sso" />);
    const link = await screen.findByRole('button', { name: /Sign in with SSO/ });
    expect(link).toHaveAttribute('href', '/custom/sso');
  });
});
