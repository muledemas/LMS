import { db } from '@infrastructure/database/client';
import { NotificationPayload, NotificationService } from '@application/ports/NotificationService';

export class InAppNotificationService implements NotificationService {
  async send(payload: NotificationPayload): Promise<void> {
    await db.query(
      `INSERT INTO notifications (recipient_id, type, subject, body, reference_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        payload.recipientId,
        payload.type,
        payload.subject,
        payload.body,
        payload.referenceId,
      ],
    );
  }
}
