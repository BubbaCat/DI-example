// ─────────────────────────────────────────────────────────────
// IUser — сущность пользователя домена.
// Не зависит от инфраструктуры (БД, HTTP).
// ─────────────────────────────────────────────────────────────
export interface IUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  preferredChannel: NotificationChannel;
}

export type NotificationChannel = 'email' | 'sms' | 'push';

export type CreateUserDto = Omit<IUser, 'id'>;
