// ============================================
// 评论获取服务
// ============================================

import { BaseService } from './BaseService';
import { createAdapter, PlatformType } from '../adapters';
import { AdapterConfig } from '../adapters/BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

export interface FetchResult {
  total: number;
  new: number;
  updated: number;
  errors: string[];
}

export class CommentFetchService extends BaseService {
  /**
   * 获取监控内容的评论
   */
  async fetchCommentsForContent(contentId: string): Promise<FetchResult> {
    const result: FetchResult = { total: 0, new: 0, updated: 0, errors: [] };

    // 获取内容信息
    const content = this.getOne<any>(
      'SELECT c.*, a.platform, a.credentials FROM contents c JOIN accounts a ON c.account_id = a.id WHERE c.id = ?',
      [contentId]
    );

    if (!content) {
      result.errors.push(`内容不存在: ${contentId}`);
      return result;
    }

    try {
      // 创建适配器
      const config: AdapterConfig = {
        accountId: content.account_id,
        cookies: content.credentials,
        credentials: content.credentials ? JSON.parse(content.credentials) : undefined
      };

      const adapter = createAdapter(content.platform as PlatformType, config);

      // 获取上次同步时间
      const lastSync = content.last_sync_at ? new Date(content.last_sync_at) : undefined;

      // 获取评论
      const fetchResult = await adapter.fetchComments(
        this.mapContent(content),
        { since: lastSync, limit: 100 }
      );

      result.total = fetchResult.comments.length;

      // 保存评论
      for (const comment of fetchResult.comments) {
        try {
          const saved = await this.saveComment(comment, contentId);
          if (saved.isNew) {
            result.new++;
          } else if (saved.updated) {
            result.updated++;
          }
        } catch (error) {
          result.errors.push(`保存评论失败: ${comment.platformCommentId}`);
        }
      }

      // 更新最后同步时间
      this.runSql(
        'UPDATE contents SET last_sync_at = datetime(\'now\') WHERE id = ?',
        [contentId]
      );

      logger.info(`评论获取完成: content=${contentId}, total=${result.total}, new=${result.new}`);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.errors.push(`获取评论失败: ${errorMsg}`);
      logger.error(`评论获取失败: content=${contentId}`, { error: errorMsg });
    }

    return result;
  }

  /**
   * 批量获取所有活跃内容的评论
   */
  async fetchAllActiveContents(): Promise<{ total: number; results: Map<string, FetchResult> }> {
    const contents = this.queryAll<any>(
      'SELECT id FROM contents WHERE status = \'active\''
    );

    const results = new Map<string, FetchResult>();
    let total = 0;

    for (const content of contents) {
      const result = await this.fetchCommentsForContent(content.id);
      results.set(content.id, result);
      total += result.new;

      // 添加延迟，避免请求过快
      await this.delay(1000);
    }

    return { total, results };
  }

  /**
   * 保存评论到数据库
   */
  private async saveComment(comment: Comment, contentId: string): Promise<{ isNew: boolean; updated: boolean }> {
    // 检查是否已存在
    const existing = this.getOne<any>(
      'SELECT id FROM comments WHERE content_id = ? AND platform_comment_id = ?',
      [contentId, comment.platformCommentId]
    );

    if (existing) {
      // 更新现有评论
      this.runSql(`
        UPDATE comments SET
          content = ?,
          like_count = ?,
          reply_count = ?,
          updated_at = datetime('now')
        WHERE id = ?
      `, [comment.content, comment.likeCount || 0, comment.replyCount || 0, existing.id]);

      return { isNew: false, updated: true };
    }

    // 创建新评论
    const id = generateId();
    this.runSql(`
      INSERT INTO comments (
        id, content_id, platform_comment_id, user_name, content,
        publish_time, parent_id, like_count, reply_count, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `, [
      id,
      contentId,
      comment.platformCommentId,
      comment.userName,
      comment.content,
      comment.publishTime?.toISOString() || new Date().toISOString(),
      comment.parentId || null,
      comment.likeCount || 0,
      comment.replyCount || 0
    ]);

    return { isNew: true, updated: false };
  }

  /**
   * 映射内容数据
   */
  private mapContent(row: any): MonitoredContent {
    return {
      id: row.id,
      accountId: row.account_id,
      platform: row.platform,
      type: row.type,
      url: row.url,
      title: row.title,
      externalId: row.external_id,
      status: row.status,
      lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : undefined
    };
  }

  /**
   * 延迟
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default new CommentFetchService();