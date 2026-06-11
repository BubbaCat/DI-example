import 'reflect-metadata';

import type { IUserRepository, IUser } from '../../domain/user';
import { Injectable } from '../../core';

// ─────────────────────────────────────────────────────────────
// InMemoryUserRepository — in-memory реализация IUserRepository.
//
// DIP (Dependency Inversion): домен определяет интерфейс,
// инфраструктура предоставляет реализацию.
//
// LSP (Liskov): полностью заменяема на PostgresUserRepository,
// MongoUserRepository и т.д. — контракт тот же.
//
// В production здесь был бы PostgreSQL / MongoDB драйвер.
// ─────────────────────────────────────────────────────────────
@Injectable()
export class InMemoryUserRepository implements IUserRepository {
  private readonly users = new Map<string, IUser>();

  async findById(id: string): Promise<IUser | null> {
    return this.users.get(id) ?? null;
  }

  async findAll(): Promise<IUser[]> {
    return Array.from(this.users.values());
  }

  async save(user: IUser): Promise<void> {
    this.users.set(user.id, { ...user });
  }

  async delete(id: string): Promise<void> {
    this.users.delete(id);
  }
}
