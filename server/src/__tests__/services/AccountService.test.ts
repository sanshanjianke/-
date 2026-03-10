// ============================================
// AccountService 单元测试
// ============================================

import { AccountService, CreateAccountDTO, UpdateAccountDTO } from '../../services/AccountService';

// Mock database module
jest.mock('../../database', () => ({
  getDatabase: jest.fn(),
  dbRun: jest.fn(),
  dbGet: jest.fn(),
  dbAll: jest.fn(),
  saveDatabase: jest.fn()
}));

// Mock id generator
jest.mock('../../utils/id', () => ({
  generateId: () => 'account-id-12345'
}));

// Mock crypto
jest.mock('../../utils/crypto', () => ({
  encrypt: (text: string) => `encrypted:${text}`,
  decrypt: (text: string) => text.replace('encrypted:', '')
}));

// Mock config
jest.mock('../../config', () => ({
  encryptionKey: 'test-encryption-key-32-characters!'
}));

describe('AccountService', () => {
  let service: AccountService;
  let mockDbGet: jest.Mock;
  let mockDbAll: jest.Mock;
  let mockDbRun: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AccountService();

    const db = require('../../database');
    mockDbGet = db.dbGet;
    mockDbAll = db.dbAll;
    mockDbRun = db.dbRun;
  });

  describe('create', () => {
    it('should create a new account', () => {
      const dto: CreateAccountDTO = {
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: { token: 'ghp_test_token' }
      };

      mockDbGet.mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: JSON.stringify({ token: 'ghp_test_token' }),
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create(dto);

      expect(mockDbRun).toHaveBeenCalled();
      expect(result.platform).toBe('github');
      expect(result.name).toBe('Test Account');
      expect(result.type).toBe('main');
    });

    it('should create account with cookies for puppeteer platforms', () => {
      const dto: CreateAccountDTO = {
        platform: 'tieba',
        name: '贴吧账号',
        type: 'sub',
        credentials: { cookies: 'test-cookie-string' }
      };

      mockDbGet.mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'tieba',
        name: '贴吧账号',
        type: 'sub',
        credentials: JSON.stringify({ cookies: 'test-cookie-string' }),
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create(dto);

      expect(result.platform).toBe('tieba');
      expect(result.type).toBe('sub');
    });
  });

  describe('getById', () => {
    it('should return account when found', () => {
      mockDbGet.mockReturnValueOnce({
        id: 'account-id-12345',
        user_id: 'default',
        platform: 'github',
        name: 'Test Account',
        type: 'main',
        credentials: JSON.stringify({ token: 'test' }),
        status: 'active',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('account-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('account-id-12345');
    });

    it('should return null when not found', () => {
      mockDbGet.mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated accounts', () => {
      mockDbGet.mockReturnValueOnce({ count: 3 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({ count: 1 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({ count: 1 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({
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

      mockDbGet.mockReturnValueOnce({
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

      const dto: UpdateAccountDTO = { name: 'Updated Account' };
      const result = service.update('account-id-12345', dto);

      expect(mockDbRun).toHaveBeenCalled();
      expect(result?.name).toBe('Updated Account');
    });

    it('should return null when account not found', () => {
      mockDbGet.mockReturnValueOnce(null);

      const result = service.update('non-existent', { name: 'New Name' });

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete existing account', () => {
      mockDbGet.mockReturnValueOnce({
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
      expect(mockDbRun).toHaveBeenCalled();
    });

    it('should return false when account not found', () => {
      mockDbGet.mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });
});