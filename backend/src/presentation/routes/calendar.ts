import { Router, Response, NextFunction } from 'express';
import { authenticate, requireRole, AuthRequest } from '@presentation/middleware/auth';
import { GetTeamCalendarUseCase }  from '@application/use-cases/GetTeamCalendar';
import { CheckTeamCoverageUseCase } from '@application/use-cases/CheckTeamCoverage';
import { GetICalFeedUseCase }       from '@application/use-cases/GetICalFeed';
import { GetPublicHolidaysUseCase } from '@application/use-cases/GetPublicHolidays';
import { CreatePublicHolidayUseCase } from '@application/use-cases/CreatePublicHoliday';

export function createCalendarRouter(
  getTeamCalendar:     GetTeamCalendarUseCase,
  checkTeamCoverage:   CheckTeamCoverageUseCase,
  getICalFeed:         GetICalFeedUseCase,
  getPublicHolidays:   GetPublicHolidaysUseCase,
  createPublicHoliday: CreatePublicHolidayUseCase,
): Router {
  const router = Router();

  // FR-14: team calendar — manager views direct-reports' approved leaves
  router.get('/team', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { from, to } = req.query as { from?: string; to?: string };
      if (!from || !to) {
        res.status(400).json({ error: 'from and to query params are required' });
        return;
      }
      const entries = await getTeamCalendar.execute({
        managerId: req.employee!.employeeId,
        from:      new Date(from),
        to:        new Date(to),
      });
      res.json(entries);
    } catch (err) { next(err); }
  });

  // FR-15: coverage check — employee checks if proposed leave drops team coverage
  router.get('/coverage', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { startDate, endDate, threshold } = req.query as {
        startDate?: string; endDate?: string; threshold?: string;
      };
      if (!startDate || !endDate) {
        res.status(400).json({ error: 'startDate and endDate query params are required' });
        return;
      }
      const result = await checkTeamCoverage.execute({
        employeeId: req.employee!.employeeId,
        startDate:  new Date(startDate),
        endDate:    new Date(endDate),
        threshold:  threshold ? Number(threshold) : undefined,
      });
      res.json(result);
    } catch (err) { next(err); }
  });

  // FR-16: iCal feed — employee downloads .ics for their approved leaves
  router.get('/ical', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const ical = await getICalFeed.execute(req.employee!.employeeId);
      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="leave.ics"');
      res.send(ical);
    } catch (err) { next(err); }
  });

  // FR-17: public holidays — anyone can view
  router.get('/holidays', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { year, locale } = req.query as { year?: string; locale?: string };
      if (!year || !locale) {
        res.status(400).json({ error: 'year and locale query params are required' });
        return;
      }
      const holidays = await getPublicHolidays.execute({ year: Number(year), locale });
      res.json(holidays.map(h => ({ id: h.id, date: h.date, name: h.name, locale: h.locale, country: h.country })));
    } catch (err) { next(err); }
  });

  // FR-17: load public holiday — HR Admin only
  router.post(
    '/holidays',
    authenticate,
    requireRole('HRAdmin', 'SuperAdmin'),
    async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { date, name, locale, country } = req.body as {
          date: string; name: string; locale: string; country: string;
        };
        if (!date || !name || !locale || !country) {
          res.status(400).json({ error: 'date, name, locale, and country are required' });
          return;
        }
        const holiday = await createPublicHoliday.execute({
          date: new Date(date), name, locale, country,
        });
        res.status(201).json({ id: holiday.id });
      } catch (err) { next(err); }
    },
  );

  return router;
}
