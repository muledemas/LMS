import nodemailer from 'nodemailer';
import { NotificationPayload, NotificationService } from '@application/ports/NotificationService';

function createTransporter() {
  if (process.env.NODE_ENV === 'production') {
    return nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   Number(process.env.SMTP_PORT ?? 587),
      auth:   { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      secure: false,
    });
  }
  // Dev: local SMTP stub (e.g. MailHog on port 1025)
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'localhost',
    port: Number(process.env.SMTP_PORT ?? 1025),
    ignoreTLS: true,
  });
}

export class EmailNotificationService implements NotificationService {
  private readonly transporter = createTransporter();
  private readonly from = process.env.SMTP_FROM ?? 'noreply@lms.internal';

  async send(payload: NotificationPayload): Promise<void> {
    await this.transporter.sendMail({
      from:    this.from,
      to:      payload.recipientEmail,
      subject: payload.subject,
      text:    payload.body,
    });
  }
}
