// ============================================
// 评论服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { CommentRecord } from '../types';

export interface CreateCommentDTO {
  contentId: string;
  platform: string;
  externalId: string;
  authorName?: string;
  authorId?: string;
  content: string;
  parentId?: string;
}

export interface UpdateCommentDTO {
  status?: string;
  sentiment?: string;
  riskLevel?: string;
}

export interface CommentFilter {
  contentId?: string;
  platform?: string;
  status?: string;
  sentiment?: string;
  riskLevel?: string;
}

export interface AnalysisUpdateData {
  sentiment?: string;
  riskLevel?: string;
  analysisResult?: any;
}

export class CommentService extends BaseService {
  /**
   * 创建评论
   */
  create(data: CreateCommentDTO): CommentRecord {
    const id = generateId();

    this.runSql(`
      INSERT INTO comments (id, content_id, platform, external_id, author_name, author_id, content, parent_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `, [id, data.contentId, data.platform, data.externalId, data.authorName || null, data.authorId || null, data.content, data.parentId || null]);

    return this.getById(id)!;
  }

  /**
   * 批量创建评论
   */
  batchCreate(dataList: CreateCommentDTO[]): CommentRecord[] {
    const results: CommentRecord[] = [];

    for (const data of dataList) {
      try {
        const comment = this.create(data);
        results.push(comment);
      } catch (error) {
        // 忽略重复记录等错误
        continue;
      }
    }

    return results;
  }

  /**
   * 更新评论
   */
  update(id: string, data: UpdateCommentDTO): CommentRecord | null {
    const comment = this.getById(id);
    if (!comment) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }
    if (data.sentiment !== undefined) {
      updates.push('sentiment = ?');
      values.push(data.sentiment);
    }
    if (data.riskLevel !== undefined) {
      updates.push('risk_level = ?');
      values.push(data.riskLevel);
    }

    if (updates.length === 0) return comment;

    values.push(id);
    this.runSql(`UPDATE comments SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 删除评论
   */
  delete(id: string): boolean {
    const comment = this.getById(id);
    if (!comment) return false;

    this.runSql('DELETE FROM comments WHERE id = ?', [id]);
    return true;
  }

  /**
   * 更新分析结果
   */
  updateAnalysis(id: string, data: AnalysisUpdateData): CommentRecord | null {
    const comment = this.getById(id);
    if (!comment) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.sentiment !== undefined) {
      updates.push('sentiment = ?');
      values.push(data.sentiment);
    }
    if (data.riskLevel !== undefined) {
      updates.push('risk_level = ?');
      values.push(data.riskLevel);
    }
    if (data.analysisResult !== undefined) {
      updates.push('analysis_result = ?');
      values.push(JSON.stringify(data.analysisResult));
    }

    if (updates.length === 0) return comment;

    values.push(id);
    this.runSql(`UPDATE comments SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 获取评论列表（分页）
   */
  getAll(page: number = 1, pageSize: number = 20, filter?: CommentFilter): { data: CommentRecord[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM comments WHERE 1=1';
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter?.contentId) {
      conditions.push('content_id = ?');
      values.push(filter.contentId);
    }
    if (filter?.platform) {
      conditions.push('platform = ?');
      values.push(filter.platform);
    }
    if (filter?.status) {
      conditions.push('status = ?');
      values.push(filter.status);
    }
    if (filter?.sentiment) {
      conditions.push('sentiment = ?');
      values.push(filter.sentiment);
    }
    if (filter?.riskLevel) {
      conditions.push('risk_level = ?');
      values.push(filter.riskLevel);
    }

    if (conditions.length > 0) {
      sql += ' AND ' + conditions.join(' AND ');
    }

    // 获取总数
    const countSql = `SELECT COUNT(*) as count FROM (${sql})`;
    const countResult = this.getOne<any>(countSql, values);
    const total = countResult?.count || 0;

    // 分页查询
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    values.push(pageSize, (page - 1) * pageSize);

    const rows = this.queryAll<any>(sql, values);

    return {
      data: rows.map(row => this.mapRow(row)),
      total,
      page,
      pageSize
    };
  }

  /**
   * 根据ID获取评论
   */
  getById(id: string): CommentRecord | null {
    const row = this.getOne<any>('SELECT * FROM comments WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 获取待处理的评论
   */
  getPending(limit: number = 100): CommentRecord[] {
    const rows = this.queryAll<any>("SELECT * FROM comments WHERE status = 'pending' ORDER BY created_at ASC LIMIT ?", [limit]);
    return rows.map(row => this.mapRow(row));
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): CommentRecord {
    return {
      id: row.id,
      contentId: row.content_id,
      platform: row.platform,
      externalId: row.external_id,
      authorName: row.author_name,
      authorId: row.author_id,
      content: row.content,
      parentId: row.parent_id,
      sentiment: row.sentiment,
      riskLevel: row.risk_level,
      analysisResult: row.analysis_result ? this.parseJson(row.analysis_result) : undefined,
      status: row.status,
      createdAt: new Date(row.created_at),
      fetchedAt: new Date(row.fetched_at)
    };
  }
}

export default new CommentService();