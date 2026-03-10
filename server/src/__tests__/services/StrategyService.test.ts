// ============================================
// StrategyService 单元测试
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
  generateId: () => 'strategy-id-12345'
}));

import { StrategyService } from '../../services/StrategyService';
import * as database from '../../database';

describe('StrategyService', () => {
  let service: StrategyService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new StrategyService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new strategy', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Auto Reply Strategy',
        type: 'reply',
        description: 'Auto reply to comments',
        rules: '{"keywords":["help","question"]}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        name: 'Auto Reply Strategy',
        type: 'reply',
        rules: { keywords: ['help', 'question'] },
        description: 'Auto reply to comments'
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result.name).toBe('Auto Reply Strategy');
      expect(result.type).toBe('reply');
      expect(result.isDefault).toBe(false);
    });

    it('should create strategy without description', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Simple Strategy',
        type: 'filter',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        name: 'Simple Strategy',
        type: 'filter',
        rules: {}
      });

      expect(result.name).toBe('Simple Strategy');
      expect(result.description).toBeNull();
    });
  });

  describe('getById', () => {
    it('should return strategy when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: 'Test description',
        rules: '{"action":"reply"}',
        is_default: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('strategy-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('strategy-id-12345');
      expect(result?.name).toBe('Test Strategy');
      expect(result?.isDefault).toBe(true);
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated strategies', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 3 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'strategy-1',
          user_id: 'default',
          name: 'Strategy 1',
          type: 'reply',
          description: null,
          rules: '{}',
          is_default: 1,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'strategy-2',
          user_id: 'default',
          name: 'Strategy 2',
          type: 'filter',
          description: null,
          rules: '{}',
          is_default: 0,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20);

      expect(result.total).toBe(3);
      expect(result.data).toHaveLength(2);
    });

    it('should filter by type', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'strategy-1',
          user_id: 'default',
          name: 'Reply Strategy',
          type: 'reply',
          description: null,
          rules: '{}',
          is_default: 1,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { type: 'reply' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].type).toBe('reply');
    });

    it('should filter by isDefault', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'strategy-1',
          user_id: 'default',
          name: 'Default Strategy',
          type: 'reply',
          description: null,
          rules: '{}',
          is_default: 1,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { isDefault: true });

      expect(result.data[0].isDefault).toBe(true);
    });
  });

  describe('update', () => {
    it('should update strategy name', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Old Name',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'New Name',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('strategy-id-12345', { name: 'New Name' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.name).toBe('New Name');
    });

    it('should update strategy rules', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: null,
        rules: '{"keywords":["test"]}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('strategy-id-12345', { rules: { keywords: ['test'] } });

      expect(result?.rules).toEqual({ keywords: ['test'] });
    });

    it('should return null when strategy not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { name: 'New Name' });

      expect(result).toBeNull();
    });

    it('should return unchanged strategy when no updates provided', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('strategy-id-12345', {});

      expect(result?.name).toBe('Test Strategy');
      expect(mockDb.run).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should delete existing strategy', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('strategy-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
    });

    it('should return false when strategy not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('setDefault', () => {
    it('should set strategy as default', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'strategy-id-12345',
        user_id: 'default',
        name: 'Test Strategy',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.setDefault('strategy-id-12345');

      expect(mockDb.run).toHaveBeenCalledTimes(2);
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.isDefault).toBe(true);
    });

    it('should return null when strategy not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.setDefault('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getDefault', () => {
    it('should return default strategy for type', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'default-strategy',
        user_id: 'default',
        name: 'Default Reply Strategy',
        type: 'reply',
        description: null,
        rules: '{}',
        is_default: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getDefault('reply');

      expect(result).not.toBeNull();
      expect(result?.isDefault).toBe(true);
      expect(result?.type).toBe('reply');
    });

    it('should return null when no default strategy found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getDefault('non-existent-type');

      expect(result).toBeNull();
    });
  });
});