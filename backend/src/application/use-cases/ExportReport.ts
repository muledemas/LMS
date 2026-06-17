import PDFDocument from 'pdfkit';
import type { UtilizationRow } from '@application/ports/ReportRepository';

export interface ExportReportInput {
  format: 'csv' | 'pdf';
  rows: UtilizationRow[];
}

const CSV_HEADERS = ['Employee ID', 'Employee Name', 'Department', 'Leave Type', 'Total Days'];

export class ExportReportUseCase {
  async execute(input: ExportReportInput): Promise<Buffer> {
    if (input.format === 'csv') {
      return this.toCsv(input.rows);
    }
    return this.toPdf(input.rows);
  }

  private toCsv(rows: UtilizationRow[]): Buffer {
    const lines: string[] = [CSV_HEADERS.join(',')];
    for (const row of rows) {
      lines.push([
        row.employeeId,
        this.csvEscape(row.employeeName),
        this.csvEscape(row.department ?? ''),
        row.leaveType,
        String(row.totalDays),
      ].join(','));
    }
    return Buffer.from(lines.join('\n'), 'utf8');
  }

  private toPdf(rows: UtilizationRow[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(16).text('Leave Utilization Report', { align: 'center' });
      doc.moveDown();
      doc.fontSize(10).text(CSV_HEADERS.join('  |  '), { underline: true });
      doc.moveDown(0.5);

      for (const row of rows) {
        doc.text([
          row.employeeId,
          row.employeeName,
          row.department ?? '',
          row.leaveType,
          String(row.totalDays),
        ].join('  |  '));
      }

      doc.end();
    });
  }

  private csvEscape(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}
