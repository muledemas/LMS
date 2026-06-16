import { NotificationPayload, NotificationService } from '@application/ports/NotificationService';

export class CompositeNotificationService implements NotificationService {
  constructor(private readonly services: NotificationService[]) {}

  async send(payload: NotificationPayload): Promise<void> {
    await Promise.all(this.services.map(s => s.send(payload)));
  }
}
