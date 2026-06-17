import { db } from '@infrastructure/database/client';
import type {
  ReportRepository,
  UtilizationRow,
  PendingApprovalsSummary,
  ForecastRow,
} from '@application/ports/ReportRepository';

export class PostgresReportRepository implements ReportRepository {
  async getLeaveUtilization(from: Date, to: Date): Promise<UtilizationRow[]> {
    const { rows } = await db.query(
      `SELECT
         lr.employee_id                  AS "employeeId",
         e.name                          AS "employeeName",
         e.department,
         lr.type                         AS "leaveType",
         SUM(lr.working_days)::numeric   AS "totalDays"
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       WHERE lr.status = 'Approved'
         AND lr.start_date >= $1
         AND lr.end_date   <= $2
       GROUP BY lr.employee_id, e.name, e.department, lr.type
       ORDER BY e.name, lr.type`,
      [from, to],
    );
    return rows.map(r => ({
      employeeId:   r.employeeId as string,
      employeeName: r.employeeName as string,
      department:   (r.department as string | null) ?? null,
      leaveType:    r.leaveType as string,
      totalDays:    Number(r.totalDays),
    }));
  }

  async getPendingApprovalsSummary(): Promise<PendingApprovalsSummary> {
    const { rows } = await db.query(
      `SELECT COUNT(*)::integer AS total, MIN(created_at) AS "oldestPendingAt"
       FROM leave_requests WHERE status = 'Pending'`,
    );
    const row = rows[0];
    return {
      total:          Number(row.total),
      oldestPendingAt: row.oldestPendingAt ? new Date(row.oldestPendingAt as string) : null,
    };
  }

  async getHeadcountForecast(from: Date, to: Date): Promise<ForecastRow[]> {
    const { rows } = await db.query(
      `WITH date_series AS (
         SELECT generate_series($1::date, $2::date, '1 day'::interval)::date AS d
       ),
       dept_headcount AS (
         SELECT department, COUNT(*) AS headcount
         FROM employees
         GROUP BY department
       ),
       daily_leave AS (
         SELECT
           ds.d                       AS date,
           e.department,
           COUNT(DISTINCT lr.employee_id) AS on_leave
         FROM date_series ds
         JOIN leave_requests lr
           ON lr.status = 'Approved'
          AND lr.start_date <= ds.d
          AND lr.end_date   >= ds.d
         JOIN employees e ON e.id = lr.employee_id
         GROUP BY ds.d, e.department
       )
       SELECT
         ds.d::text                          AS date,
         dh.department,
         dh.headcount::integer               AS headcount,
         COALESCE(dl.on_leave, 0)::integer   AS "onLeave",
         (dh.headcount - COALESCE(dl.on_leave, 0))::integer AS available
       FROM date_series ds
       CROSS JOIN dept_headcount dh
       LEFT JOIN daily_leave dl ON dl.date = ds.d AND dl.department = dh.department
       ORDER BY ds.d, dh.department`,
      [from, to],
    );
    return rows.map(r => ({
      date:       r.date as string,
      department: (r.department as string | null) ?? null,
      headcount:  Number(r.headcount),
      onLeave:    Number(r.onLeave),
      available:  Number(r.available),
    }));
  }
}
