// ============================================
// ContentService 单元测试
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
  generateId: () => 'content-id-12345'
}));

import { ContentService } from '../../services/ContentService';
import * as database from '../../database';

describe('ContentService', () => {
  let service: ContentService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new ContentService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new monitored content', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Bug Report',
        external_id: null,
        strategy_id: null,
        status: 'active',
        last_sync_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        accountId: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Bug Report'
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result.platform).toBe('github');
      expect(result.type).toBe('issue');
      expect(result.url).toBe('https://github.com/user/repo/issues/1');
    });

    it('should create content with externalId', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'discord',
        type: 'channel',
        url: 'https://discord.com/channels/123/456',
        title: 'Support Channel',
        external_id: 'channel-456',
        strategy_id: null,
        status: 'active',
        last_sync_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        accountId: 'account-123',
        platform: 'discord',
        type: 'channel',
        url: 'https://discord.com/channels/123/456',
        title: 'Support Channel',
        externalId: 'channel-456'
      });

      expect(result.externalId).toBe('channel-456');
    });
  });

  describe('getById', () => {
    it('should return content when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Bug Report',
        external_id: 'issue-1',
        strategy_id: null,
        status: 'active',
        last_sync_at: '2026-03-10T00:00:00.000Z',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('content-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('content-id-12345');
      expect(result?.platform).toBe('github');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated contents', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 5 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'content-1',
          account_id: 'account-123',
          platform: 'github',
          type: 'issue',
          url: 'https://github.com/user/repo/issues/1',
          title: 'Issue 1',
          external_id: null,
          strategy_id: null,
          status: 'active',
          last_sync_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'content-2',
          account_id: 'account-123',
          platform: 'discord',
          type: 'channel',
          url: 'https://discord.com/channels/123/456',
          title: 'Channel',
          external_id: null,
          strategy_id: null,
          status: 'active',
          last_sync_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20);

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
    });

    it('should filter by platform', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'content-1',
          account_id: 'account-123',
          platform: 'github',
          type: 'issue',
          url: 'https://github.com/user/repo/issues/1',
          title: 'Issue',
          external_id: null,
          strategy_id: null,
          status: 'active',
          last_sync_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { platform: 'github' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].platform).toBe('github');
    });

    it('should filter by accountId', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 2 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'content-1',
          account_id: 'account-456',
          platform: 'github',
          type: 'issue',
          url: 'https://github.com/user/repo/issues/1',
          title: 'Issue',
          external_id: null,
          strategy_id: null,
          status: 'active',
          last_sync_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { accountId: 'account-456' });

      expect(result.data[0].accountId).toBe('account-456');
    });

    it('should filter by status', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 3 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'content-1',
          account_id: 'account-123',
          platform: 'github',
          type: 'issue',
          url: 'https://github.com/user/repo/issues/1',
          title: 'Active Issue',
          external_id: null,
          strategy_id: null,
          status: 'active',
          last_sync_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { status: 'active' });

      expect(result.data[0].status).toBe('active');
    });
  });

  describe('update', () => {
    it('should update content title', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Old Title',
        external_id: null,
        strategy_id: null,
        status: 'active',
        last_sync_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'New Title',
        external_id: null,
        strategy_id: null,
        status: 'active',
        last_sync_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('content-id-12345', { title: 'New Title' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.title).toBe('New Title');
    });

    it('should update status', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Issue',
        external_id: null,
        strategy_id: null,
        status: 'active',
        last_sync_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Issue',
        external_id: null,
        strategy_id: null,
        status: 'paused',
        last_sync_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('content-id-12345', { status: 'paused' });

      expect(result?.status).toBe('paused');
    });

    it('should return null when content not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { title: 'New Title' });

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete existing content', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'content-id-12345',
        account_id: 'account-123',
        platform: 'github',
        type: 'issue',
        url: 'https://github.com/user/repo/issues/1',
        title: 'Issue',
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('content-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
    });

    it('should return false when content not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });
});