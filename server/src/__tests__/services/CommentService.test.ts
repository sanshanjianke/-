// ============================================
// CommentService 单元测试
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
  generateId: () => 'comment-id-12345'
}));

import { CommentService } from '../../services/CommentService';
import * as database from '../../database';

describe('CommentService', () => {
  let service: CommentService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new CommentService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new comment', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'comment-external-123',
        author_name: 'Test User',
        content: 'This is a test comment',
        status: 'pending',
        sentiment: null,
        risk_level: null,
        like_count: 0,
        reply_count: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        contentId: 'content-123',
        platform: 'github',
        externalId: 'comment-external-123',
        authorName: 'Test User',
        content: 'This is a test comment'
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result.platform).toBe('github');
      expect(result.authorName).toBe('Test User');
      expect(result.content).toBe('This is a test comment');
    });

    it('should create comment with parent for reply', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'discord',
        external_id: 'reply-123',
        author_name: 'Reply User',
        content: 'This is a reply',
        parent_id: 'parent-comment-123',
        status: 'pending',
        sentiment: null,
        risk_level: null,
        like_count: 0,
        reply_count: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.create({
        contentId: 'content-123',
        platform: 'discord',
        externalId: 'reply-123',
        authorName: 'Reply User',
        content: 'This is a reply',
        parentId: 'parent-comment-123'
      });

      expect(result.parentId).toBe('parent-comment-123');
    });
  });

  describe('getById', () => {
    it('should return comment when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment content',
        status: 'pending',
        sentiment: 'positive',
        risk_level: 'low',
        like_count: 5,
        reply_count: 2,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.getById('comment-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('comment-id-12345');
      expect(result?.sentiment).toBe('positive');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated comments', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 10 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User 1',
          content: 'Comment 1',
          status: 'pending',
          sentiment: null,
          risk_level: null,
          like_count: 0,
          reply_count: 0,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        },
        {
          id: 'comment-2',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-2',
          author_name: 'User 2',
          content: 'Comment 2',
          status: 'analyzed',
          sentiment: 'neutral',
          risk_level: 'low',
          like_count: 3,
          reply_count: 1,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20);

      expect(result.total).toBe(10);
      expect(result.data).toHaveLength(2);
    });

    it('should filter by contentId', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 2 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-456',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User',
          content: 'Comment',
          status: 'pending',
          sentiment: null,
          risk_level: null,
          like_count: 0,
          reply_count: 0,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { contentId: 'content-456' });

      expect(result.data).toHaveLength(1);
    });

    it('should filter by sentiment', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 3 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User',
          content: 'Negative comment',
          status: 'analyzed',
          sentiment: 'negative',
          risk_level: 'high',
          like_count: 0,
          reply_count: 0,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { sentiment: 'negative' });

      expect(result.data[0].sentiment).toBe('negative');
    });

    it('should filter by riskLevel', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User',
          content: 'Risky comment',
          status: 'analyzed',
          sentiment: 'negative',
          risk_level: 'high',
          like_count: 0,
          reply_count: 0,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { riskLevel: 'high' });

      expect(result.data[0].riskLevel).toBe('high');
    });
  });

  describe('update', () => {
    it('should update comment analysis result', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment content',
        status: 'pending',
        sentiment: null,
        risk_level: null,
        like_count: 0,
        reply_count: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment content',
        status: 'analyzed',
        sentiment: 'positive',
        risk_level: 'low',
        like_count: 0,
        reply_count: 0,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('comment-id-12345', {
        sentiment: 'positive',
        riskLevel: 'low',
        status: 'analyzed'
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
      expect(result?.sentiment).toBe('positive');
      expect(result?.riskLevel).toBe('low');
    });
  });

  describe('delete', () => {
    it('should delete existing comment', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment',
        status: 'pending',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.delete('comment-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
      expect(database.saveDatabase).toHaveBeenCalled();
    });

    it('should return false when comment not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });

  describe('batchCreate', () => {
    it('should create multiple comments', () => {
      (database.dbGet as jest.Mock)
        .mockReturnValueOnce({
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User 1',
          content: 'Comment 1',
          status: 'pending',
          sentiment: null,
          risk_level: null,
          created_at: '2026-03-10T00:00:00.000Z'
        })
        .mockReturnValueOnce({
          id: 'comment-2',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-2',
          author_name: 'User 2',
          content: 'Comment 2',
          status: 'pending',
          sentiment: null,
          risk_level: null,
          created_at: '2026-03-10T00:00:00.000Z'
        });

      const result = service.batchCreate([
        { contentId: 'content-123', platform: 'github', externalId: 'ext-1', content: 'Comment 1' },
        { contentId: 'content-123', platform: 'github', externalId: 'ext-2', content: 'Comment 2' }
      ]);

      expect(result).toHaveLength(2);
      expect(result[0].externalId).toBe('ext-1');
      expect(result[1].externalId).toBe('ext-2');
    });

    it('should continue on error for duplicate', () => {
      // First create succeeds
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-1',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-1',
        author_name: 'User',
        content: 'Comment 1',
        status: 'pending',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      // Second create fails (mock throws error)
      mockDb.run.mockImplementationOnce(() => { throw new Error('Duplicate'); });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-2',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-2',
        author_name: 'User',
        content: 'Comment 2',
        status: 'pending',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.batchCreate([
        { contentId: 'content-123', platform: 'github', externalId: 'ext-1', content: 'Comment 1' },
        { contentId: 'content-123', platform: 'github', externalId: 'ext-2', content: 'Comment 2' }
      ]);

      // Only first should succeed
      expect(result).toHaveLength(1);
    });
  });

  describe('updateAnalysis', () => {
    it('should update analysis result', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment',
        status: 'pending',
        sentiment: null,
        risk_level: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment',
        status: 'pending',
        sentiment: 'positive',
        risk_level: 'low',
        analysis_result: '{"confidence":0.95}',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.updateAnalysis('comment-id-12345', {
        sentiment: 'positive',
        riskLevel: 'low',
        analysisResult: { confidence: 0.95 }
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(result?.sentiment).toBe('positive');
      expect(result?.riskLevel).toBe('low');
    });

    it('should return null when comment not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.updateAnalysis('non-existent', { sentiment: 'positive' });

      expect(result).toBeNull();
    });

    it('should return unchanged comment when no updates', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment',
        status: 'pending',
        sentiment: 'neutral',
        risk_level: 'low',
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.updateAnalysis('comment-id-12345', {});

      expect(result?.sentiment).toBe('neutral');
      expect(mockDb.run).not.toHaveBeenCalled();
    });
  });

  describe('getPending', () => {
    it('should return pending comments', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User',
          content: 'Pending comment',
          status: 'pending',
          sentiment: null,
          risk_level: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getPending(10);

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('pending');
    });

    it('should return empty array when no pending comments', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([]);

      const result = service.getPending(10);

      expect(result).toHaveLength(0);
    });
  });

  describe('update edge cases', () => {
    it('should return null when updating non-existent comment', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { status: 'analyzed' });

      expect(result).toBeNull();
    });

    it('should return unchanged comment when no update fields', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'comment-id-12345',
        content_id: 'content-123',
        platform: 'github',
        external_id: 'ext-123',
        author_name: 'User',
        content: 'Comment',
        status: 'pending',
        sentiment: null,
        risk_level: null,
        created_at: '2026-03-10T00:00:00.000Z'
      });

      const result = service.update('comment-id-12345', {});

      expect(result?.status).toBe('pending');
      expect(mockDb.run).not.toHaveBeenCalled();
    });
  });

  describe('getAll with platform and status filter', () => {
    it('should filter by platform', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'discord',
          external_id: 'ext-1',
          author_name: 'User',
          content: 'Discord comment',
          status: 'pending',
          sentiment: null,
          risk_level: null,
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { platform: 'discord' });

      expect(result.data[0].platform).toBe('discord');
    });

    it('should filter by status', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({ count: 1 });
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'comment-1',
          content_id: 'content-123',
          platform: 'github',
          external_id: 'ext-1',
          author_name: 'User',
          content: 'Analyzed comment',
          status: 'analyzed',
          sentiment: 'positive',
          risk_level: 'low',
          created_at: '2026-03-10T00:00:00.000Z'
        }
      ]);

      const result = service.getAll(1, 20, { status: 'analyzed' });

      expect(result.data[0].status).toBe('analyzed');
    });
  });
});