import * as fs   from 'fs';
import * as path from 'path';

interface StorageState {
  origins: Array<{
    origin: string;
    localStorage: Array<{ name: string; value: string }>;
  }>;
}

export function getToken(role: 'employee' | 'manager' | 'hradmin'): string {
  const file  = path.join(__dirname, '..', '.auth', `${role}.json`);
  const state = JSON.parse(fs.readFileSync(file, 'utf8')) as StorageState;
  const entry = state.origins[0]?.localStorage.find(e => e.name === 'token');
  if (!entry) throw new Error(`No JWT token found in storage state for role: ${role}`);
  return entry.value;
}
