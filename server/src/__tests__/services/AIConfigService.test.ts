// ============================================
// AIConfigService 单元测试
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

// Mock config
jest.mock('../../config', () => ({
  encryptionKey: 'test-encryption-key-32-characters!'
}));

// Mock crypto
jest.mock('../../utils/crypto', () => ({
  encrypt: (text: string) => `encrypted:${text}`,
  decrypt: (text: string) => text.replace('encrypted:', '')
}));

// Mock id generator
jest.mock('../../utils/id', () => ({
  generateId: () => 'test-id-12345'
}));

import { AIConfigService, CreateAIConfigDTO } from '../../services/AIConfigService';
import * as database from '../../database';

describe('AIConfigService', () => {
  let service: AIConfigService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new AIConfigService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new AI config', () => {
      const dto: CreateAIConfigDTO = {
        name: 'Test Config',
        provider: 'openai',
        apiKey: 'sk-test-key',
        model: 'gpt-4'
      };

      // Mock getById to return the created config
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:sk-test-key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create(dto);

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result.name).toBe('Test Config');
      expect(result.provider).toBe('openai');
      expect(result.model).toBe('gpt-4');
    });

    it('should create config with baseUrl for openai-compatible provider', () => {
      const dto: CreateAIConfigDTO = {
        name: 'Custom API',
        provider: 'openai-compatible',
        apiKey: 'custom-key',
        baseUrl: 'https://custom.api.com/v1',
        model: 'custom-model'
      };

      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Custom API',
        provider: 'openai-compatible',
        api_key: 'encrypted:custom-key',
        base_url: 'https://custom.api.com/v1',
        model: 'custom-model',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create(dto);

      expect(result.provider).toBe('openai-compatible');
      expect(result.baseUrl).toBe('https://custom.api.com/v1');
    });
  });

  describe('getById', () => {
    it('should return config when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:sk-test-key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('test-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('test-id-12345');
      expect(result?.name).toBe('Test Config');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated list of configs', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 2 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'config-1',
          user_id: 'default',
          name: 'Config 1',
          provider: 'openai',
          api_key: 'encrypted:key1',
          base_url: null,
          model: 'gpt-4',
          config: null,
          is_active: 1,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'config-2',
          user_id: 'default',
          name: 'Config 2',
          provider: 'claude',
          api_key: 'encrypted:key2',
          base_url: null,
          model: 'claude-3-opus',
          config: null,
          is_active: 0,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20);

      expect(result.total).toBe(2);
      expect(result.data).toHaveLength(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it('should filter by provider', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'config-1',
          user_id: 'default',
          name: 'OpenAI Config',
          provider: 'openai',
          api_key: 'encrypted:key1',
          base_url: null,
          model: 'gpt-4',
          config: null,
          is_active: 1,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { provider: 'openai' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].provider).toBe('openai');
    });
  });

  describe('delete', () => {
    it('should delete existing config', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:sk-test-key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('test-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
    });

    it('should return false when config not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent-id');

      expect(result).toBe(false);
    });
  });

  describe('getActive', () => {
    it('should return active config', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'active-config',
        user_id: 'default',
        name: 'Active Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getActive();

      expect(result).not.toBeNull();
      expect(result?.isActive).toBe(true);
    });
  });

  describe('setActive', () => {
    it('should set config as active', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:sk-test-key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.setActive('test-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
    });
  });

  describe('getDecryptedApiKey', () => {
    it('should return decrypted API key', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        api_key: 'encrypted:sk-test-key'
      });

      const result = service.getDecryptedApiKey('test-id-12345');

      expect(result).toBe('sk-test-key');
    });

    it('should return null when no API key', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        api_key: null
      });

      const result = service.getDecryptedApiKey('test-id-12345');

      expect(result).toBeNull();
    });

    it('should return null when row not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getDecryptedApiKey('test-id-12345');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update config name', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Old Name',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'New Name',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', { name: 'New Name' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.name).toBe('New Name');
    });

    it('should update config model', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4-turbo',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', { model: 'gpt-4-turbo' });

      expect(result?.model).toBe('gpt-4-turbo');
    });

    it('should update isActive status', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', { isActive: false });

      expect(result?.isActive).toBe(false);
    });

    it('should update baseUrl', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai-compatible',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'custom-model',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai-compatible',
        api_key: 'encrypted:key',
        base_url: 'https://new-url.com/v1',
        model: 'custom-model',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', { baseUrl: 'https://new-url.com/v1' });

      expect(result?.baseUrl).toBe('https://new-url.com/v1');
    });

    it('should return null when config not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { name: 'New Name' });

      expect(result).toBeNull();
    });

    it('should return unchanged config when no updates provided', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', {});

      expect(result?.name).toBe('Test Config');
      expect(mockDb.run).not.toHaveBeenCalled();
    });

    it('should update apiKey', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:old-key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:new-key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', { apiKey: 'new-key' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(result?.provider).toBe('openai');
    });

    it('should update config object', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: null,
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:key',
        base_url: null,
        model: 'gpt-4',
        config: '{"temperature":0.7}',
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('test-id-12345', { config: { temperature: 0.7 } });

      expect(mockDb.run).toHaveBeenCalled();
    });
  });

  describe('getActive', () => {
    it('should return null when no active config', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getActive();

      expect(result).toBeNull();
    });
  });

  describe('create with config', () => {
    it('should create config with config object', () => {
      const dto: CreateAIConfigDTO = {
        name: 'Test Config',
        provider: 'openai',
        apiKey: 'sk-test-key',
        model: 'gpt-4',
        config: { temperature: 0.7, maxTokens: 2000 }
      };

      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'test-id-12345',
        user_id: 'default',
        name: 'Test Config',
        provider: 'openai',
        api_key: 'encrypted:sk-test-key',
        base_url: null,
        model: 'gpt-4',
        config: '{"temperature":0.7,"maxTokens":2000}',
        is_active: 1,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create(dto);

      expect(mockDb.run).toHaveBeenCalled();
      expect(result.name).toBe('Test Config');
    });
  });
});