// ============================================
// ReplyService 单元测试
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
  generateId: () => 'reply-id-12345'
}));

import { ReplyService } from '../../services/ReplyService';
import * as database from '../../database';

describe('ReplyService', () => {
  let service: ReplyService;
  let mockDb: { run: jest.Mock };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new ReplyService();
    mockDb = (database as any).__mockDb;
  });

  describe('create', () => {
    it('should create a new reply', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Thank you for your feedback!',
        style: 'friendly',
        ai_generated: 1,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.create({
        commentId: 'comment-123',
        accountId: 'account-456',
        content: 'Thank you for your feedback!',
        style: 'friendly',
        aiGenerated: true
      });

      expect(mockDb.run).toHaveBeenCalled();
      expect(result.commentId).toBe('comment-123');
      expect(result.accountId).toBe('account-456');
      expect(result.content).toBe('Thank you for your feedback!');
      expect(result.style).toBe('friendly');
      expect(result.aiGenerated).toBe(true);
      expect(result.status).toBe('draft');
    });

    it('should create reply without optional fields', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.create({
        commentId: 'comment-123',
        accountId: 'account-456',
        content: 'Reply content'
      });

      expect(result.style).toBeNull();
      expect(result.aiGenerated).toBe(false);
    });
  });

  describe('getById', () => {
    it('should return reply when found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.getById('reply-id-12345');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('reply-id-12345');
      expect(result?.content).toBe('Reply content');
    });

    it('should return null when not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.getById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('getByCommentId', () => {
    it('should return replies for a comment', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'reply-1',
          comment_id: 'comment-123',
          account_id: 'account-456',
          content: 'Reply 1',
          style: null,
          ai_generated: 0,
          status: 'published',
          published_at: '2026-03-10T00:00:00.000Z',
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: null
        },
        {
          id: 'reply-2',
          comment_id: 'comment-123',
          account_id: 'account-456',
          content: 'Reply 2',
          style: null,
          ai_generated: 1,
          status: 'draft',
          published_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: null
        }
      ]);

      const result = service.getByCommentId('comment-123');

      expect(result).toHaveLength(2);
      expect(result[0].commentId).toBe('comment-123');
    });

    it('should return empty array when no replies', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([]);

      const result = service.getByCommentId('comment-no-replies');

      expect(result).toHaveLength(0);
    });
  });

  describe('getPending', () => {
    it('should return pending and draft replies', () => {
      (database.dbAll as jest.Mock).mockReturnValueOnce([
        {
          id: 'reply-1',
          comment_id: 'comment-123',
          account_id: 'account-456',
          content: 'Draft reply',
          style: null,
          ai_generated: 1,
          status: 'draft',
          published_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: null
        },
        {
          id: 'reply-2',
          comment_id: 'comment-456',
          account_id: 'account-456',
          content: 'Pending reply',
          style: null,
          ai_generated: 1,
          status: 'pending',
          published_at: null,
          created_at: '2026-03-10T00:00:00.000Z',
          updated_at: null
        }
      ]);

      const result = service.getPending();

      expect(result).toHaveLength(2);
    });
  });

  describe('update', () => {
    it('should update reply content', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Old content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'New content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.update('reply-id-12345', { content: 'New content' });

      expect(mockDb.run).toHaveBeenCalled();
      expect(result?.content).toBe('New content');
    });

    it('should update reply status', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'pending',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.update('reply-id-12345', { status: 'pending' });

      expect(result?.status).toBe('pending');
    });

    it('should update reply style', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: 'professional',
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.update('reply-id-12345', { style: 'professional' });

      expect(result?.style).toBe('professional');
    });

    it('should return null when reply not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.update('non-existent', { content: 'New content' });

      expect(result).toBeNull();
    });

    it('should return unchanged reply when no updates provided', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.update('reply-id-12345', {});

      expect(result?.content).toBe('Reply content');
      expect(mockDb.run).not.toHaveBeenCalled();
    });
  });

  describe('publish', () => {
    it('should publish a reply', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'pending',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'published',
        published_at: '2026-03-10T00:01:00.000Z',
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.publish('reply-id-12345');

      expect(mockDb.run).toHaveBeenCalled();
      expect(result?.status).toBe('published');
      expect(result?.publishedAt).toBeDefined();
    });

    it('should return null when reply not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.publish('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('markFailed', () => {
    it('should mark reply as failed', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'pending',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'failed',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.markFailed('reply-id-12345');

      expect(mockDb.run).toHaveBeenCalled();
      expect(result?.status).toBe('failed');
    });

    it('should return null when reply not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.markFailed('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete existing reply', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce({
        id: 'reply-id-12345',
        comment_id: 'comment-123',
        account_id: 'account-456',
        content: 'Reply content',
        style: null,
        ai_generated: 0,
        status: 'draft',
        published_at: null,
        created_at: '2026-03-10T00:00:00.000Z',
        updated_at: null
      });

      const result = service.delete('reply-id-12345');

      expect(result).toBe(true);
      expect(mockDb.run).toHaveBeenCalled();
    });

    it('should return false when reply not found', () => {
      (database.dbGet as jest.Mock).mockReturnValueOnce(null);

      const result = service.delete('non-existent');

      expect(result).toBe(false);
    });
  });
});