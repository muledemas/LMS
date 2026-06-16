export type NotificationType =
  | 'leave_submitted'
  | 'leave_approved'
  | 'leave_rejected'
  | 'leave_cancelled'
  | 'leave_escalated';

export interface NotificationPayload {
  recipientId: string;
  recipientEmail: string;
  type: NotificationType;
  subject: string;
  body: string;
  referenceId: string;
}

export interface NotificationService {
  send(payload: NotificationPayload): Promise<void>;
}
