import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { StringValue } from 'ms';
import { z } from 'zod';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { SSOLoginUseCase } from '@application/use-cases/SSOLogin';

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

export function createAuthRouter(
  employeeRepo: EmployeeRepository,
  ssoLogin?: SSOLoginUseCase,
): Router {
  const router = Router();

  router.post('/login', async (req: Request, res: Response): Promise<void> => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const { email, password } = parsed.data;
    const employee = await employeeRepo.findByEmail(email);

    if (!employee || !(await bcrypt.compare(password, employee.passwordHash))) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = jwt.sign(
      { employeeId: employee.id, email: employee.email, role: employee.role },
      process.env.JWT_SECRET!,
      { expiresIn: (process.env.JWT_EXPIRES_IN ?? '8h') as unknown as StringValue },
    );

    res.json({
      token,
      employee: { id: employee.id, email: employee.email, name: employee.name, role: employee.role },
    });
  });

  // Always-available endpoint so the frontend can check SSO availability without navigating away
  router.get('/sso/available', (_req: Request, res: Response): void => {
    res.json({ available: !!ssoLogin });
  });

  // FR-26: SSO login via OIDC
  if (ssoLogin) {
    router.get('/sso/login', async (_req: Request, res: Response): Promise<void> => {
      try {
        const state = Math.random().toString(36).slice(2);
        const url   = await ssoLogin.getAuthUrl(state);
        res.redirect(url);
      } catch (err) {
        res.status(503).json({ error: 'SSO provider not configured: ' + (err as Error).message });
      }
    });

    router.get('/sso/callback', async (req: Request, res: Response): Promise<void> => {
      const { code, state } = req.query as { code?: string; state?: string };
      if (!code || !state) {
        res.status(400).json({ error: 'Missing code or state' });
        return;
      }
      try {
        const { token, employee } = await ssoLogin.execute({ code, state });
        res.json({
          token,
          employee: { id: employee.id, email: employee.email, name: employee.name, role: employee.role },
        });
      } catch (err) {
        res.status(401).json({ error: (err as Error).message });
      }
    });
  }

  return router;
}
