import 'reflect-metadata';

import { Container } from '../../../src/core/di/container';
import type { IUserRepository, IUser } from '../../../src/domain/user';
import { NotificationService } from '../../../src/application/services/notification-service';
import { UserService } from '../../../src/application/services/user-service';
import { UserController } from '../../../src/infrastructure/controllers/user.controller';

// ─────────────────────────────────────────────────────────────
// Тесты контроллеров.
// Проверяем, что методы контроллера корректно вызывают сервисы.
// ─────────────────────────────────────────────────────────────

describe('UserController', () => {
  let container: Container;
  let mockRepo: jest.Mocked<IUserRepository>;
  let controller: UserController;

  const testUser: IUser = {
    id: '1',
    name: 'Alice',
    email: 'alice@test.com',
    phone: '+1234',
    preferredChannel: 'email',
  };

  beforeEach(() => {
    container = new Container();

    mockRepo = {
      findById: jest.fn(),
      findAll: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    container.register({ provide: 'IUserRepository', useValue: mockRepo });
    container.register({
      provide: NotificationService,
      useClass: NotificationService,
    });
    container.register({ provide: UserService, useClass: UserService });
    container.register({ provide: UserController, useClass: UserController });

    controller = container.resolve<UserService>(UserController) as any;
  });

  it('should be instantiated via DI', () => {
    expect(controller).toBeInstanceOf(UserController);
  });

  describe('getAll', () => {
    it('should call userService.getAllUsers', async () => {
      mockRepo.findAll.mockResolvedValue([testUser]);
      const result = await controller.getAll();
      expect(result).toEqual([testUser]);
    });
  });

  describe('getById', () => {
    it('should call userService.getUser with correct id', async () => {
      mockRepo.findById.mockResolvedValue(testUser);
      const result = await controller.getById('1');
      expect(result).toEqual(testUser);
      expect(mockRepo.findById).toHaveBeenCalledWith('1');
    });
  });
});
