// ============================================
// AccountService 单元测试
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
    __mockDb: mockDb // 导出以便测试中访问
  };
});

jest.mock('../../utils/id', () => ({
  generateId: () => 'account-id-12345'
}));

jest.mock('../../utils/crypto', () => ({
  encrypt: (text: string) => `encrypted:${text}`,
  decrypt: (text: string) => text.replace('encrypted:', '')
}));

jest.mock('../../config', () => ({
  encryptionKey: 'test-encryption-key-32-characters!'
}));

import { AccountService } from '../../services/AccountService';
import * as database from '../../database';

describe('AccountService', () => {
  let service: AccountService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new AccountService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new account', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: 'encrypted:{"token":"ghp_test_token"}',
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: { token: 'ghp_test_token' }
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result.platform).toBe('github');
      expect(result.name).toBe('Test Account');
      expect(result.type).toBe('main');
    });

    it('should create account with cookies for puppeteer platforms', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'tieba',
        name: '贴吧账号',
        type: 'sub',
        credentials: 'encrypted:{"cookies":"test-cookie-string"}',
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        platform: 'tieba',
        name: '贴吧账号',
        type: 'sub',
        credentials: { cookies: 'test-cookie-string' }
      });

      expect(result.platform).toBe('tieba');
      expect(result.type).toBe('sub');
    });
  });

  describe('getById', () => {
    it('should return account when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: 'encrypted:test',
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('account-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('account-id-12345');
      expect(result?.platform).toBe('github');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated accounts', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 3 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'acc-1',
          user_id: 'default',
          platform: 'github',
          name: 'GitHub Main',
          type: 'main',
          credentials: null,
          status: 'active',
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'acc-2',
          user_id: 'default',
          platform: 'discord',
          name: 'Discord Bot',
          type: 'sub',
          credentials: null,
          status: 'active',
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 10);

      expect(result.total).toBe(3);
      expect(result.data).toHaveLength(2);
    });

    it('should filter by platform', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'acc-1',
          user_id: 'default',
          platform: 'github',
          name: 'GitHub Main',
          type: 'main',
          credentials: null,
          status: 'active',
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 10, { platform: 'github' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].platform).toBe('github');
    });

    it('should filter by status', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'acc-1',
          user_id: 'default',
          platform: 'github',
          name: 'Active Account',
          type: 'main',
          credentials: null,
          status: 'active',
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 10, { status: 'active' });

      expect(result.data[0].status).toBe('active');
    });
  });

  describe('update', () => {
    it('should update account name', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: null,
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Updated Account',
        type: 'main',
        credentials: null,
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('account-id-12345', { name: 'Updated Account' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.name).toBe('Updated Account');
    });

    it('should return null when account not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { name: 'New Name' });

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete existing account', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: null,
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('account-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
    });

    it('should return false when account not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('verify', () => {
    it('should verify existing account', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: null,
        status: 'pending',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.verify('account-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
    });

    it('should return false when account not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.verify('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('getDecryptedCredentials', () => {
    it('should return decrypted credentials', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        credentials: 'encrypted:{"token":"test-token"}'
      });

      const result = service.getDecryptedCredentials('account-id-12345');

      expect(result).toEqual({ token: 'test-token' });
    });

    it('should return null when no credentials', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        credentials: null
      });

      const result = service.getDecryptedCredentials('account-id-12345');

      expect(result).toBeNull();
    });
  });
});