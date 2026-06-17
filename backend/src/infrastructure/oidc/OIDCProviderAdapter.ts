import * as oidc from 'openid-client';
import type { OIDCProvider, OIDCClaims } from '@application/ports/OIDCProvider';

let configPromise: Promise<oidc.Configuration> | null = null;

function getConfig(): Promise<oidc.Configuration> {
  if (!configPromise) {
    configPromise = oidc.discovery(
      new URL(process.env.OIDC_ISSUER!),
      process.env.OIDC_CLIENT_ID!,
      process.env.OIDC_CLIENT_SECRET!,
    );
  }
  return configPromise;
}

export class OIDCProviderAdapter implements OIDCProvider {
  async getAuthUrl(state: string): Promise<string> {
    const config = await getConfig();
    const codeVerifier = oidc.randomPKCECodeVerifier();
    const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
    const url = oidc.buildAuthorizationUrl(config, {
      scope: 'openid email profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return url.href;
  }

  async handleCallback(code: string, state: string): Promise<OIDCClaims> {
    const config = await getConfig();
    const currentUrl = new URL(
      `${process.env.OIDC_REDIRECT_URI!}?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
    );
    const tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
      expectedState: state,
    });
    const claims = tokens.claims();
    if (!claims) throw new Error('No claims returned from OIDC provider');
    return {
      sub:   claims.sub,
      email: claims.email as string,
      name:  (claims.name as string | undefined) ?? (claims.email as string),
    };
  }
}
