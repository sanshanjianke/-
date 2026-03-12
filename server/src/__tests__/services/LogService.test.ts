// ============================================
// LogService 单元测试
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
  generateId: () => 'log-id-12345'
}));

import { LogService } from '../../services/LogService';
import * as database from '../../database';

describe('LogService', () => {
  let service: LogService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new LogService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new log entry', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'log-id-12345',
        type: 'comment_fetch',
        level: 'info',
        message: 'Successfully fetched 10 comments',
        data: '{"count":10}',
        account_id: null,
        content_id: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        type: 'comment_fetch',
        message: 'Successfully fetched 10 comments',
        data: { count: 10 }
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(result.type).toBe('comment_fetch');
      expect(result.message).toBe('Successfully fetched 10 comments');
      expect(result.level).toBe('info');
    });

    it('should create log with custom level', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'log-id-12345',
        type: 'error',
        level: 'error',
        message: 'Failed to fetch comments',
        data: null,
        account_id: null,
        content_id: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        type: 'error',
        level: 'error',
        message: 'Failed to fetch comments'
      });

      expect(result.level).toBe('error');
    });

    it('should create log with account and content id', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'log-id-12345',
        type: 'reply',
        level: 'info',
        message: 'Reply posted',
        data: null,
        account_id: 'account-123',
        content_id: 'content-456',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        type: 'reply',
        message: 'Reply posted',
        accountId: 'account-123',
        contentId: 'content-456'
      });

      expect(result.accountId).toBe('account-123');
      expect(result.contentId).toBe('content-456');
    });
  });

  describe('getById', () => {
    it('should return log entry when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'log-id-12345',
        type: 'comment_fetch',
        level: 'info',
        message: 'Test message',
        data: null,
        account_id: null,
        content_id: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('log-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('log-id-12345');
      expect(result?.message).toBe('Test message');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated log entries', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 5 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'log-1',
          type: 'comment_fetch',
          level: 'info',
          message: 'Message 1',
          data: null,
          account_id: null,
          content_id: null,
          created_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'log-2',
          type: 'reply',
          level: 'warn',
          message: 'Message 2',
          data: '{"key":"value"}',
          account_id: 'account-123',
          content_id: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20);

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it('should filter by level', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'log-1',
          type: 'error',
          level: 'error',
          message: 'Error message',
          data: null,
          account_id: null,
          content_id: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { level: 'error' });

      expect(result.data[0].level).toBe('error');
    });

    it('should filter by type', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'log-1',
          type: 'comment_fetch',
          level: 'info',
          message: 'Test',
          data: null,
          account_id: null,
          content_id: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { type: 'comment_fetch' });

      expect(result.data[0].type).toBe('comment_fetch');
    });

    it('should filter by accountId', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'log-1',
          type: 'test',
          level: 'info',
          message: 'Test',
          data: null,
          account_id: 'account-123',
          content_id: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { accountId: 'account-123' });

      expect(result.data[0].accountId).toBe('account-123');
    });

    it('should filter by contentId', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'log-1',
          type: 'test',
          level: 'info',
          message: 'Test',
          data: null,
          account_id: null,
          content_id: 'content-456',
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { contentId: 'content-456' });

      expect(result.data[0].contentId).toBe('content-456');
    });

    it('should filter by date range', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 2 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'log-1',
          type: 'test',
          level: 'info',
          message: 'Test',
          data: null,
          account_id: null,
          content_id: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, {
        startDate: '2026-03-01',
        endDate: '2026-03-15'
      });

      expect(result.total).toBe(2);
    });
  });

  describe('delete', () => {
    it('should delete existing log entry', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'log-id-12345',
        type: 'test',
        level: 'info',
        message: 'Test',
        data: null,
        account_id: null,
        content_id: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('log-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
    });

    it('should return false when log entry not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('getStats', () => {
    it('should return statistics', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 100 });
      (database.dbAll as jest.Mock)
        .mockReturnValueOnce([
          { level: 'info', count: 80 },
          { level: 'warn', count: 15 },
          { level: 'error', count: 5 }
        ])
        .mockReturnValueOnce([
          { type: 'comment_fetch', count: 50 },
          { type: 'reply', count: 30 },
          { type: 'analysis', count: 20 }
        ]);

      const result = service.getStats(7);

      expect(result.total).toBe(100);
      expect(result.byLevel.info).toBe(80);
      expect(result.byLevel.warn).toBe(15);
      expect(result.byLevel.error).toBe(5);
      expect(result.byType.comment_fetch).toBe(50);
      expect(result.byType.reply).toBe(30);
    });

    it('should return empty stats when no logs', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 0 });
      (database.dbAll as jest.Mock)
        .mockReturnValueOnce([])
        .mockReturnValueOnce([]);

      const result = service.getStats(7);

      expect(result.total).toBe(0);
      expect(result.byLevel).toEqual({});
      expect(result.byType).toEqual({});
    });
  });

  describe('getStatsByType', () => {
    it('should return stats grouped by type', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        { type: 'comment_fetch', count: 50 },
        { type: 'reply', count: 30 }
      ]);

      const result = service.getStatsByType(7);

      expect(result).toHaveLength(2);
      expect(result[0].type).toBe('comment_fetch');
      expect(result[0].count).toBe(50);
    });
  });

  describe('getStatsByLevel', () => {
    it('should return stats grouped by level', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        { level: 'info', count: 80 },
        { level: 'error', count: 20 }
      ]);

      const result = service.getStatsByLevel(7);

      expect(result).toHaveLength(2);
      expect(result[0].level).toBe('info');
      expect(result[0].count).toBe(80);
    });
  });

  describe('cleanup', () => {
    it('should delete old logs and return count', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 25 });

      const result = service.cleanup(30);

      expect(result).toBe(25);
      expect(mockDb.run).toHaveBeenCalled();
    });

    it('should return 0 when no old logs', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 0 });

      const result = service.cleanup(30);

      expect(result).toBe(0);
    });
  });
});