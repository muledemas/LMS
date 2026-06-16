import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

export function createAuthRouter(employeeRepo: EmployeeRepository): Router {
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
      { expiresIn: process.env.JWT_EXPIRES_IN ?? '8h' },
    );

    res.json({
      token,
      employee: { id: employee.id, email: employee.email, name: employee.name, role: employee.role },
    });
  });

  return router;
}
