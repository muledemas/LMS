import { useEffect, useState } from 'react';

interface Props {
  ssoLoginUrl?: string;
}

export function SSOLoginButton({ ssoLoginUrl = '/api/auth/sso/login' }: Props) {
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/auth/sso/available')
      .then(r => r.json())
      .then((data: { available: boolean }) => setAvailable(data.available))
      .catch(() => setAvailable(false));
  }, []);

  if (!available) return null;

  return (
    <a href={ssoLoginUrl} role="button" aria-label="Sign in with SSO">
      Sign in with SSO
    </a>
  );
}
