export interface OIDCClaims {
  sub: string;
  email: string;
  name: string;
}

export interface OIDCProvider {
  getAuthUrl(state: string): Promise<string>;
  handleCallback(code: string, state: string): Promise<OIDCClaims>;
}
