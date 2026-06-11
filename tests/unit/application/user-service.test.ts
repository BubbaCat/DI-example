import 'reflect-metadata';

import { Container } from '../../../src/core/di/container';
import { Injectable, Inject } from '../../../src/core/di/decorators';
import type { IUserRepository, IUser, CreateUserDto } from '../../../src/domain/user';
import { NotificationService } from '../../../src/application/services/notification-service';
import { UserService } from '../../../src/application/services/user-service';

// ─────────────────────────────────────────────────────────────
// Тесты UserService — демонстрация DI для тестирования.
//
// Ключевой паттерн:
//   Вместо реального InMemoryUserRepository,
//   подставляем jest mock через ValueProvider.
//
//   container.register({
//     provide: 'IUserRepository',
//     useValue: mockRepository
//   });
//
// Это показывает, как DIP + DI делают тесты простыми:
// UserService не знает, что репозиторий — мок.
// ─────────────────────────────────────────────────────────────

function createMockRepo(): jest.Mocked<IUserRepository> {
  return {
    findById: jest.fn(),
    findAll: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
}

// We need to re-register the services in a fresh container for each test
// because UserService uses @Inject('IUserRepository')

describe('UserService', () => {
  let container: Container;
  let mockRepo: jest.Mocked<IUserRepository>;
  let userService: UserService;

  beforeEach(() => {
    container = new Container();
    mockRepo = createMockRepo();

    // Register mock repository (DIP — mock replaces real implementation)
    container.register({ provide: 'IUserRepository', useValue: mockRepo });

    // Register mock NotificationService (no real strategies needed)
    const mockNotificationService = {
      notify: jest.fn().mockResolvedValue({
        userId: '1',
        channel: 'email',
        message: 'Welcome!',
        sentAt: new Date(),
      }),
    };
    container.register({
      provide: NotificationService,
      useValue: mockNotificationService,
    });

    container.register({ provide: UserService, useClass: UserService });
  });

  describe('getUser', () => {
    it('should return user by id', async () => {
      const user: IUser = {
        id: '1',
        name: 'Alice',
        email: 'alice@test.com',
        phone: '+1234',
        preferredChannel: 'email',
      };
      mockRepo.findById.mockResolvedValue(user);

      userService = container.resolve<UserService>(UserService);
      const result = await userService.getUser('1');

      expect(result).toEqual(user);
      expect(mockRepo.findById).toHaveBeenCalledWith('1');
    });

    it('should return null when user not found', async () => {
      mockRepo.findById.mockResolvedValue(null);

      userService = container.resolve<UserService>(UserService);
      const result = await userService.getUser('999');

      expect(result).toBeNull();
    });
  });

  describe('getAllUsers', () => {
    it('should return all users', async () => {
      const users: IUser[] = [
        {
          id: '1',
          name: 'Alice',
          email: 'a@t.com',
          phone: '1',
          preferredChannel: 'email',
        },
        {
          id: '2',
          name: 'Bob',
          email: 'b@t.com',
          phone: '2',
          preferredChannel: 'sms',
        },
      ];
      mockRepo.findAll.mockResolvedValue(users);

      userService = container.resolve<UserService>(UserService);
      const result = await userService.getAllUsers();

      expect(result).toEqual(users);
    });
  });

  describe('createUser', () => {
    it('should create user with generated id and persist', async () => {
      mockRepo.save.mockResolvedValue(undefined);

      const dto: CreateUserDto = {
        name: 'Charlie',
        email: 'charlie@test.com',
        phone: '+9999',
        preferredChannel: 'email',
      };

      userService = container.resolve<UserService>(UserService);
      const result = await userService.createUser(dto);

      expect(result.name).toBe('Charlie');
      expect(result.id).toBeDefined();
      expect(mockRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Charlie' }),
      );
    });
  });

  describe('notifyUser', () => {
    it('should throw with status 404 when user not found', async () => {
      mockRepo.findById.mockResolvedValue(null);

      userService = container.resolve<UserService>(UserService);

      await expect(userService.notifyUser('999', 'Hello')).rejects.toThrow(
        'User not found',
      );
    });
  });

  describe('deleteUser', () => {
    it('should delegate deletion to repository', async () => {
      mockRepo.delete.mockResolvedValue(undefined);

      userService = container.resolve<UserService>(UserService);
      await userService.deleteUser('1');

      expect(mockRepo.delete).toHaveBeenCalledWith('1');
    });
  });
});
