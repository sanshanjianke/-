// ============================================
// AIConfigService 单元测试
// ============================================

import { AIConfigService, CreateAIConfigDTO } from '../../services/AIConfigService';

// Mock database module
jest.mock('../../database', () => {
  const mockDb = {
    run: jest.fn(),
    prepare: jest.fn(() => ({
      bind: jest.fn(),
      step: jest.fn(() => false),
      getAsObject: jest.fn(() => ({})),
      free: jest.fn()
    })),
    export: jest.fn(() => new Uint8Array()),
    close: jest.fn()
  };

  return {
    getDatabase: () => mockDb,
    dbRun: jest.fn(),
    dbGet: jest.fn(),
    dbAll: jest.fn(),
    saveDatabase: jest.fn()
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

describe('AIConfigService', () => {
  let service: AIConfigService;
  let mockDbGet: jest.Mock;
  let mockDbAll: jest.Mock;
  let mockDbRun: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AIConfigService();

    // Get mocked functions
    const db = require('../../database');
    mockDbGet = db.dbGet;
    mockDbAll = db.dbAll;
    mockDbRun = db.dbRun;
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
      mockDbGet.mockReturnValueOnce({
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

      expect(mockDbRun).toHaveBeenCalled();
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

      mockDbGet.mockReturnValueOnce({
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
      mockDbGet.mockReturnValueOnce({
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
      mockDbGet.mockReturnValueOnce(null);

      const result = service.getById('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated list of configs', () => {
      mockDbGet.mockReturnValueOnce({ count: 2 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({ count: 1 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({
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
      expect(mockDbRun).toHaveBeenCalled();
    });

    it('should return false when config not found', () => {
      mockDbGet.mockReturnValueOnce(null);

      const result = service.delete('non-existent-id');

      expect(result).toBe(false);
    });
  });

  describe('getActive', () => {
    it('should return active config', () => {
      mockDbGet.mockReturnValueOnce({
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
      mockDbGet.mockReturnValueOnce({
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
      expect(mockDbRun).toHaveBeenCalledTimes(2); // One to deactivate all, one to activate
    });
  });

  describe('getDecryptedApiKey', () => {
    it('should return decrypted API key', () => {
      mockDbGet.mockReturnValueOnce({
        api_key: 'encrypted:sk-test-key'
      });

      const result = service.getDecryptedApiKey('test-id-12345');

      expect(result).toBe('sk-test-key');
    });

    it('should return null when no API key', () => {
      mockDbGet.mockReturnValueOnce({
        api_key: null
      });

      const result = service.getDecryptedApiKey('test-id-12345');

      expect(result).toBeNull();
    });
  });
});