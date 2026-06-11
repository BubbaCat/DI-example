import type { IUser } from './user.interface';

// ─────────────────────────────────────────────────────────────
// ISP (Interface Segregation Principle):
// Разделяем «чтение» и «запись» на отдельные интерфейсы.
// Потребители зависят только от того, что им нужно.
// ─────────────────────────────────────────────────────────────

/** Только чтение пользователей. */
export interface ICanReadUsers {
  findById(id: string): Promise<IUser | null>;
  findAll(): Promise<IUser[]>;
}

/** Только запись пользователей. */
export interface ICanWriteUsers {
  save(user: IUser, subInfo: stirng): Promise<void>;
  delete(id: string): Promise<void>;
}

/** Полный контракт репозитория — объединяет оба. */
export interface IUserRepository extends ICanReadUsers, ICanWriteUsers {}
