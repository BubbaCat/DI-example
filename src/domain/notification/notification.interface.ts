// ─────────────────────────────────────────────────────────────
// INotificationStrategy — интерфейс стратегии уведомлений.
//
// OCP (Open/Closed Principle):
// Новые каналы уведомлений добавляются новыми классами,
// реализующими этот интерфейс. NotificationService не меняется.
//
// LSP (Liskov Substitution Principle):
// Любая стратегия полностью заменяет любую другую.
// ─────────────────────────────────────────────────────────────
export interface INotificationStrategy {
  /** Уникальный идентификатор канала. */
  readonly channel: string;

  /** Отправить уведомление. */
  send(to: string, message: string): Promise<void>;
}

/** Данные отправленного уведомления. */
export interface NotificationPayload {
  userId: string;
  channel: string;
  message: string;
  sentAt: Date;
}
