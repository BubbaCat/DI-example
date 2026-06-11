import 'reflect-metadata';

import { InMemoryUserRepository } from '../../../src/infrastructure/repositories/in-memory-user-repository';
import type { IUser } from '../../../src/domain/user';

// ─────────────────────────────────────────────────────────────
// Тесты InMemoryUserRepository.
//
// Проверяют контракт IUserRepository (LSP):
// любая реализация должна проходить эти тесты.
// ─────────────────────────────────────────────────────────────

describe('InMemoryUserRepository', () => {
  let repo: InMemoryUserRepository;

  const user: IUser = {
    id: '1',
    name: 'Alice',
    email: 'alice@test.com',
    phone: '+1234',
    preferredChannel: 'email',
  };

  beforeEach(() => {
    repo = new InMemoryUserRepository();
  });

  describe('save + findById', () => {
    it('should persist and retrieve a user', async () => {
      await repo.save(user);
      const found = await repo.findById('1');
      expect(found).toEqual(user);
    });

    it('should return null for non-existent id', async () => {
      const found = await repo.findById('999');
      expect(found).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return empty array when no users', async () => {
      const users = await repo.findAll();
      expect(users).toEqual([]);
    });

    it('should return all saved users', async () => {
      await repo.save(user);
      await repo.save({ ...user, id: '2', name: 'Bob' });

      const users = await repo.findAll();
      expect(users).toHaveLength(2);
      expect(users.map((u) => u.name)).toEqual(
        expect.arrayContaining(['Alice', 'Bob']),
      );
    });
  });

  describe('delete', () => {
    it('should remove a user', async () => {
      await repo.save(user);
      await repo.delete('1');
      const found = await repo.findById('1');
      expect(found).toBeNull();
    });

    it('should not throw when deleting non-existent user', async () => {
      await expect(repo.delete('999')).resolves.not.toThrow();
    });
  });

  describe('save (update)', () => {
    it('should update existing user', async () => {
      await repo.save(user);
      await repo.save({ ...user, name: 'Alice Updated' });

      const found = await repo.findById('1');
      expect(found?.name).toBe('Alice Updated');
    });
  });
});
