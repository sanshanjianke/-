// ============================================
// 回复服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { Reply } from '../types';

export interface CreateReplyDTO {
  commentId: string;
  accountId: string;
  content: string;
  style?: string;
  aiGenerated?: boolean;
}

export interface UpdateReplyDTO {
  content?: string;
  style?: string;
  status?: 'draft' | 'pending' | 'published' | 'failed';
}

export class ReplyService extends BaseService {
  /**
   * 创建回复
   */
  create(data: CreateReplyDTO): Reply {
    const id = generateId();

    this.runSql(`
      INSERT INTO replies (id, comment_id, account_id, content, style, ai_generated, status)
      VALUES (?, ?, ?, ?, ?, ?, 'draft')
    `, [
      id,
      data.commentId,
      data.accountId,
      data.content,
      data.style || null,
      data.aiGenerated ? 1 : 0
    ]);

    return this.getById(id)!;
  }

  /**
   * 更新回复
   */
  update(id: string, data: UpdateReplyDTO): Reply | null {
    const reply = this.getById(id);
    if (!reply) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.content !== undefined) {
      updates.push('content = ?');
      values.push(data.content);
    }
    if (data.style !== undefined) {
      updates.push('style = ?');
      values.push(data.style);
    }
    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }

    if (updates.length === 0) return reply;

    values.push(id);
    this.runSql(`UPDATE replies SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 发布回复
   */
  publish(id: string): Reply | null {
    const reply = this.getById(id);
    if (!reply) return null;

    this.runSql(`UPDATE replies SET status = 'published', published_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);
    return this.getById(id);
  }

  /**
   * 标记发布失败
   */
  markFailed(id: string): Reply | null {
    const reply = this.getById(id);
    if (!reply) return null;

    this.runSql(`UPDATE replies SET status = 'failed' WHERE id = ?`, [id]);
    return this.getById(id);
  }

  /**
   * 根据ID获取回复
   */
  getById(id: string): Reply | null {
    const row = this.getOne<any>('SELECT * FROM replies WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 根据评论ID获取回复列表
   */
  getByCommentId(commentId: string): Reply[] {
    const rows = this.queryAll<any>(
      'SELECT * FROM replies WHERE comment_id = ? ORDER BY created_at DESC',
      [commentId]
    );
    return rows.map(row => this.mapRow(row));
  }

  /**
   * 获取待确认的回复
   */
  getPending(): Reply[] {
    const rows = this.queryAll<any>(
      "SELECT * FROM replies WHERE status = 'pending' OR status = 'draft' ORDER BY created_at ASC"
    );
    return rows.map(row => this.mapRow(row));
  }

  /**
   * 删除回复
   */
  delete(id: string): boolean {
    const reply = this.getById(id);
    if (!reply) return false;

    this.runSql('DELETE FROM replies WHERE id = ?', [id]);
    return true;
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): Reply {
    return {
      id: row.id,
      commentId: row.comment_id,
      accountId: row.account_id,
      content: row.content,
      style: row.style,
      aiGenerated: !!row.ai_generated,
      status: row.status,
      publishedAt: row.published_at ? new Date(row.published_at) : undefined,
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : undefined
    };
  }
}

export default new ReplyService();