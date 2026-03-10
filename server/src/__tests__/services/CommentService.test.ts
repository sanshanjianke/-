// ============================================
// CommentService 单元测试
// ============================================

import { CommentService } from '../../services/CommentService';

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
  generateId: () => 'comment-id-12345'
}));

describe('CommentService', () => {
  let service: CommentService;
  let mockDbGet: jest.Mock;
  let mockDbAll: jest.Mock;
  let mockDbRun: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CommentService();

    const db = require('../../database');
    mockDbGet = db.dbGet;
    mockDbAll = db.dbAll;
    mockDbRun = db.dbRun;
  });

  describe('create', () => {
    it('should create a new comment', () => {
      mockDbGet.mockReturnValueOnce({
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

      expect(result.platform).toBe('github');
      expect(result.authorName).toBe('Test User');
      expect(result.content).toBe('This is a test comment');
    });

    it('should create comment with parent for reply', () => {
      mockDbGet.mockReturnValueOnce({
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
      mockDbGet.mockReturnValueOnce({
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
      mockDbGet.mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return paginated comments', () => {
      mockDbGet.mockReturnValueOnce({ count: 10 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({ count: 2 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({ count: 3 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({ count: 1 });
      mockDbAll.mockReturnValueOnce([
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
      mockDbGet.mockReturnValueOnce({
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

      mockDbGet.mockReturnValueOnce({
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

      expect(result?.sentiment).toBe('positive');
      expect(result?.riskLevel).toBe('low');
    });
  });

  describe('delete', () => {
    it('should delete existing comment', () => {
      mockDbGet.mockReturnValueOnce({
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
      expect(mockDbRun).toHaveBeenCalled();
    });

    it('should return false when comment not found', () => {
      mockDbGet.mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });
});