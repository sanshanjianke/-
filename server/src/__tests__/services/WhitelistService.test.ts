// ============================================
// WhitelistService 单元测试
// ============================================

// Mock 模块 - 必须在导入之前
jest.mock('../../database', () => {
  const mockDb = {
    run: jest.fn()
  };
  return {
    getDatabase: () => mockDb,
    dbRun: jest.fn(),
    dbGet: jest.fn(),
    dbAll: jest.fn(),
    saveDatabase: jest.fn(),
    __mockDb: mockDb
  };
});

// Mock id generator
jest.mock('../../utils/id', () => ({
  generateId: () => 'whitelist-id-12345'
}));

import { WhitelistService } from '../../services/WhitelistService';
import * as database from '../../database';

describe('WhitelistService', () => {
  let service: WhitelistService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new WhitelistService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new whitelist entry', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Known contributor'
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result.platform).toBe('github');
      expect(result.type).toBe('user');
      expect(result.identifier).toBe('trusted-user');
    });

    it('should create whitelist entry without optional fields', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'discord',
        type: 'keyword',
        identifier: 'friendly-keyword',
        name: null,
        reason: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        platform: 'discord',
        type: 'keyword',
        identifier: 'friendly-keyword'
      });

      expect(result.platform).toBe('discord');
      expect(result.name).toBeNull();
    });
  });

  describe('getById', () => {
    it('should return whitelist entry when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('whitelist-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('whitelist-id-12345');
      expect(result?.identifier).toBe('trusted-user');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getByIdentifier', () => {
    it('should return whitelist entry by identifier', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getByIdentifier('github', 'user', 'trusted-user');

      expect(result).not.toBeNull();
      expect(result?.identifier).toBe('trusted-user');
    });

    it('should return null when identifier not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getByIdentifier('github', 'user', 'unknown-user');

      expect(result).toBeNull();
    });
  });

  describe('isInWhitelist', () => {
    it('should return true when identifier is in whitelist', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });

      const result = service.isInWhitelist('github', 'user', 'trusted-user');

      expect(result).toBe(true);
    });

    it('should return false when identifier is not in whitelist', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 0 });

      const result = service.isInWhitelist('github', 'user', 'unknown-user');

      expect(result).toBe(false);
    });
  });

  describe('getAll', () => {
    it('should return paginated whitelist entries', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 5 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'whitelist-1',
          user_id: 'default',
          platform: 'github',
          type: 'user',
          identifier: 'user-1',
          name: 'User 1',
          reason: null,
          created_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'whitelist-2',
          user_id: 'default',
          platform: 'discord',
          type: 'keyword',
          identifier: 'keyword-1',
          name: null,
          reason: 'Friendly keyword',
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20);

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
    });

    it('should filter by platform', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 2 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'whitelist-1',
          user_id: 'default',
          platform: 'github',
          type: 'user',
          identifier: 'user-1',
          name: 'User 1',
          reason: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { platform: 'github' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].platform).toBe('github');
    });

    it('should filter by type', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'whitelist-1',
          user_id: 'default',
          platform: 'github',
          type: 'keyword',
          identifier: 'keyword-1',
          name: null,
          reason: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { type: 'keyword' });

      expect(result.data[0].type).toBe('keyword');
    });
  });

  describe('update', () => {
    it('should update whitelist name', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Old Name',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'New Name',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('whitelist-id-12345', { name: 'New Name' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.name).toBe('New Name');
    });

    it('should update whitelist reason', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Old reason',
        created_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'New reason',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('whitelist-id-12345', { reason: 'New reason' });

      expect(result?.reason).toBe('New reason');
    });

    it('should return null when whitelist entry not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { name: 'New Name' });

      expect(result).toBeNull();
    });

    it('should return unchanged entry when no updates provided', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('whitelist-id-12345', {});

      expect(result?.name).toBe('Trusted User');
      expect(mockDb.run).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should delete existing whitelist entry', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'whitelist-id-12345',
        user_id: 'default',
        platform: 'github',
        type: 'user',
        identifier: 'trusted-user',
        name: 'Trusted User',
        reason: 'Known contributor',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('whitelist-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
    });

    it('should return false when whitelist entry not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });
});