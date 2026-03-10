// ============================================
// 回复确认流程服务
// 处理回复生成、确认、发布
// ============================================

import { BaseService } from './BaseService';
import analyzeService from './AnalyzeService';
import { createAdapter, PlatformType } from '../adapters';
import { AdapterConfig } from '../adapters/BaseAdapter';
import { ReplyStyle } from '../types';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

export interface ReplyDraft {
  id: string;
  commentId: string;
  content: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'published' | 'failed';
  createdAt: Date;
}

export interface ReplyConfirmResult {
  success: boolean;
  replyId?: string;
  publishedAt?: Date;
  message?: string;
}

export class ReplyConfirmService extends BaseService {
  /**
   * 为评论生成回复草稿
   */
  async generateReplyDraft(commentId: string, style?: ReplyStyle): Promise<ReplyDraft> {
    // 获取评论信息
    const comment = this.getOne<any>(
      'SELECT * FROM comments WHERE id = ?',
      [commentId]
    );

    if (!comment) {
      throw new Error('评论不存在');
    }

    // 使用默认回复风格
    const replyStyle: ReplyStyle = style || {
      tone: 'friendly',
      lengthLimit: 200,
      includeSignature: false
    };

    // 生成回复
    const replyContent = await analyzeService.generateReply(commentId, replyStyle);

    // 保存草稿
    const draftId = generateId();
    this.runSql(`
      INSERT INTO replies (id, comment_id, account_id, content, style, ai_generated, status)
      VALUES (?, ?, (SELECT account_id FROM contents WHERE id = ?), ?, ?, 1, 'draft')
    `, [draftId, commentId, comment.content_id, replyContent, JSON.stringify(replyStyle)]);

    logger.info(`回复草稿已生成: comment=${commentId}, draft=${draftId}`);

    return {
      id: draftId,
      commentId,
      content: replyContent,
      status: 'draft',
      createdAt: new Date()
    };
  }

  /**
   * 批量生成回复草稿
   */
  async generateReplyDrafts(commentIds: string[], style?: ReplyStyle): Promise<{
    success: number;
    failed: number;
    drafts: ReplyDraft[];
  }> {
    const drafts: ReplyDraft[] = [];
    let success = 0;
    let failed = 0;

    for (const commentId of commentIds) {
      try {
        const draft = await this.generateReplyDraft(commentId, style);
        drafts.push(draft);
        success++;
        await this.delay(500);
      } catch (error) {
        failed++;
        logger.error(`生成回复草稿失败: ${commentId}`, { error });
      }
    }

    return { success, failed, drafts };
  }

  /**
   * 确认并发布回复
   */
  async confirmAndPublish(replyId: string, editedContent?: string): Promise<ReplyConfirmResult> {
    // 获取回复信息
    const reply = this.getOne<any>(
      `SELECT r.*, c.platform_comment_id, c.content_id, a.platform, a.credentials
       FROM replies r
       JOIN comments c ON r.comment_id = c.id
       JOIN contents ct ON c.content_id = ct.id
       JOIN accounts a ON ct.account_id = a.id
       WHERE r.id = ?`,
      [replyId]
    );

    if (!reply) {
      return { success: false, message: '回复不存在' };
    }

    const content = editedContent || reply.content;

    try {
      // 创建适配器
      const config: AdapterConfig = {
        accountId: reply.account_id,
        cookies: reply.credentials,
        credentials: reply.credentials ? JSON.parse(reply.credentials) : undefined
      };

      const adapter = createAdapter(reply.platform as PlatformType, config);

      // 发布回复
      const result = await adapter.postReply(
        { id: reply.comment_id, platformCommentId: reply.platform_comment_id } as any,
        content
      );

      if (result.success) {
        // 更新回复状态
        this.runSql(`
          UPDATE replies SET
            content = ?,
            status = 'published',
            published_at = datetime('now'),
            updated_at = datetime('now')
          WHERE id = ?
        `, [content, replyId]);

        // 更新评论的回复状态
        this.runSql(`
          UPDATE comments SET replied_at = datetime('now') WHERE id = ?
        `, [reply.comment_id]);

        logger.info(`回复已发布: reply=${replyId}`);

        return {
          success: true,
          replyId: result.replyId,
          publishedAt: new Date(),
          message: '回复发布成功'
        };
      } else {
        // 更新为失败状态
        this.runSql(`
          UPDATE replies SET status = 'failed', updated_at = datetime('now') WHERE id = ?
        `, [replyId]);

        return {
          success: false,
          message: result.message || '发布失败'
        };
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      logger.error(`发布回复失败: reply=${replyId}`, { error: errorMsg });

      return {
        success: false,
        message: errorMsg
      };
    }
  }

  /**
   * 批准回复草稿
   */
  async approveDraft(replyId: string): Promise<void> {
    this.runSql(
      'UPDATE replies SET status = \'approved\', updated_at = datetime(\'now\') WHERE id = ?',
      [replyId]
    );
  }

  /**
   * 拒绝回复草稿
   */
  async rejectDraft(replyId: string, reason?: string): Promise<void> {
    this.runSql(
      'UPDATE replies SET status = \'rejected\', updated_at = datetime(\'now\') WHERE id = ?',
      [replyId]
    );
  }

  /**
   * 编辑回复草稿
   */
  async editDraft(replyId: string, newContent: string): Promise<void> {
    this.runSql(
      'UPDATE replies SET content = ?, updated_at = datetime(\'now\') WHERE id = ?',
      [newContent, replyId]
    );
  }

  /**
   * 获取待确认的回复列表
   */
  getPendingReplies(limit: number = 50): any[] {
    return this.queryAll<any>(`
      SELECT r.*, c.user_name as comment_user, c.content as comment_content
      FROM replies r
      JOIN comments c ON r.comment_id = c.id
      WHERE r.status IN ('draft', 'approved')
      ORDER BY r.created_at DESC
      LIMIT ?
    `, [limit]);
  }

  /**
   * 延迟
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default new ReplyConfirmService();