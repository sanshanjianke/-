// ============================================
// AnalyzeService 单元测试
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

// Mock AI provider
jest.mock('../../ai', () => ({
  createAIProvider: jest.fn(() => ({
    analyze: jest.fn().mockResolvedValue({
      sentiment: 'positive',
      riskLevel: 'low',
      categories: ['feedback'],
      confidence: 0.95,
      suggestedReply: 'Thank you for your feedback!'
    }),
    generateReply: jest.fn().mockResolvedValue('Thank you for your feedback!')
  }))
}));

// Mock AIConfigService
jest.mock('../../services/AIConfigService', () => ({
  default: {
    getActive: jest.fn(() => ({
      id: 'ai-config-123',
      provider: 'openai',
      model: 'gpt-4',
      baseUrl: null,
      config: null
    })),
    getDecryptedApiKey: jest.fn(() => 'test-api-key')
  }
}));

// Mock logger
jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}));

import { AnalyzeService } from '../../services/AnalyzeService';
import * as database from '../../database';

describe('AnalyzeService', () => {
  let service: AnalyzeService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new AnalyzeService();
    mockDb = (database as any).__mockDb;
  });

  describe('getPendingComments', () => {
    it('should return pending comments', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content: 'Pending comment',
          status: 'pending'
        }
      ]);

      const result = service.getPendingComments(10);

      expect(result).toHaveLength(1);
    });

    it('should return empty array when no pending comments', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([]);

      const result = service.getPendingComments(10);

      expect(result).toHaveLength(0);
    });
  });

  describe('getHighRiskComments', () => {
    it('should return high risk comments', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content: 'High risk comment',
          risk_level: 'high'
        }
      ]);

      const result = service.getHighRiskComments(10);

      expect(result).toHaveLength(1);
    });
  });

  describe('getNegativeComments', () => {
    it('should return negative comments', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content: 'Negative comment',
          sentiment: 'negative'
        }
      ]);

      const result = service.getNegativeComments(10);

      expect(result).toHaveLength(1);
    });
  });

  describe('getAnalysisStats', () => {
    it('should return analysis statistics', () => {
      (database.dbGet as jest.Mock)
        .mockReturnValueOnce({ count: 100 })
        .mockReturnValueOnce({ count: 80 });

      (database.dbAll as jest.Mock)
        .mockReturnValueOnce([
          { sentiment: 'positive', count: 50 },
          { sentiment: 'neutral', count: 20 },
          { sentiment: 'negative', count: 10 }
        ])
        .mockReturnValueOnce([
          { risk_level: 'low', count: 60 },
          { risk_level: 'medium', count: 15 },
          { risk_level: 'high', count: 5 }
        ]);

      const result = service.getAnalysisStats();

      expect(result.total).toBe(100);
      expect(result.analyzed).toBe(80);
      expect(result.pending).toBe(20);
      expect(result.sentimentDistribution.positive).toBe(50);
      expect(result.riskDistribution.low).toBe(60);
    });

    it('should handle empty database', () => {
      (database.dbGet as jest.Mock)
        .mockReturnValueOnce({ count: 0 })
        .mockReturnValueOnce({ count: 0 });

      (database.dbAll as jest.Mock)
        .mockReturnValueOnce([])
        .mockReturnValueOnce([]);

      const result = service.getAnalysisStats();

      expect(result.total).toBe(0);
      expect(result.analyzed).toBe(0);
      expect(result.pending).toBe(0);
      expect(result.sentimentDistribution).toEqual({});
      expect(result.riskDistribution).toEqual({});
    });
  });

  describe('analyzeComment', () => {
    it('should throw error when comment not found', async () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      await expect(service.analyzeComment('non-existent')).rejects.toThrow('评论不存在');
    });
  });

  describe('generateReply', () => {
    it('should throw error when comment not found', async () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      await expect(service.generateReply('non-existent', { tone: 'friendly' })).rejects.toThrow('评论不存在');
    });
  });
});