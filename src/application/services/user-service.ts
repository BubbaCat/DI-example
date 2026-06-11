import 'reflect-metadata';

import type { IUser, CreateUserDto } from '../../domain/user';
import type { IUserRepository } from '../../domain/user';
import { Injectable, Inject } from '../../core';
import { NotificationService } from './notification-service';

import Crypto from 'crypto'

// ─────────────────────────────────────────────────────────────
// UserService — бизнес-логика работы с пользователями.
//
// SRP: единственная ответственность — CRUD пользователей
//      и отправка уведомлений при создании.
//
// DIP: зависит от абстракции IUserRepository (через токен),
//      а не от конкретного InMemoryUserRepository.
//      Также зависит от NotificationService (инжектирован).
// ─────────────────────────────────────────────────────────────
@Injectable()
export class UserService {
  constructor(
    @Inject('IUserRepository')
    private readonly repo: IUserRepository,
    private readonly notificationService: NotificationService,
  ) {}

  /** Получить пользователя по ID. */
  async getUser(id: string): Promise<IUser | null> {
    return this.repo.findById(id);
  }

  /** Получить всех пользователей. */
  async getAllUsers(): Promise<IUser[]> {
    return this.repo.findAll();
  }

  /** Создать пользователя и отправить приветствие. */
  async createUser(dto: CreateUserDto): Promise<IUser> {
    const user: IUser = {
      id: Crypto.randomUUID(),
      ...dto,
    };

    await this.repo.save(user);
    await this.notificationService.notify(user, `Welcome, ${user.name}!`);

    return user;
  }

  /** Отправить уведомление пользователю. */
  async notifyUser(id: string, message: string): Promise<void> {
    const user = await this.repo.findById(id);

    if (!user) {
      const error = new Error('User not found');
      (error as any).status = 404;
      throw error;
    }

    await this.notificationService.notify(user, message);
  }

  /** Удалить пользователя. */
  async deleteUser(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
