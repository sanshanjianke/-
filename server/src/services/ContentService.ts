// ============================================
// 监控内容服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { Content } from '../types';

export interface CreateContentDTO {
  accountId: string;
  platform: string;
  type: string;
  url: string;
  title?: string;
  externalId?: string;
}

export interface UpdateContentDTO {
  title?: string;
  status?: string;
  strategyId?: string;
}

export interface ContentFilter {
  platform?: string;
  status?: string;
  accountId?: string;
}

export class ContentService extends BaseService {
  /**
   * 创建监控内容
   */
  create(data: CreateContentDTO): Content {
    const id = generateId();

    this.runSql(`
      INSERT INTO contents (id, account_id, platform, type, url, title, external_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
    `, [id, data.accountId, data.platform, data.type, data.url, data.title || null, data.externalId || null]);

    return this.getById(id)!;
  }

  /**
   * 更新监控内容
   */
  update(id: string, data: UpdateContentDTO): Content | null {
    const content = this.getById(id);
    if (!content) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.title !== undefined) {
      updates.push('title = ?');
      values.push(data.title);
    }
    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }
    if (data.strategyId !== undefined) {
      updates.push('strategy_id = ?');
      values.push(data.strategyId);
    }

    if (updates.length === 0) return content;

    values.push(id);
    this.runSql(`UPDATE contents SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 删除监控内容
   */
  delete(id: string): boolean {
    const content = this.getById(id);
    if (!content) return false;

    this.runSql('DELETE FROM contents WHERE id = ?', [id]);
    return true;
  }

  /**
   * 获取所有监控内容（分页）
   */
  getAll(page: number = 1, pageSize: number = 20, filter?: ContentFilter): { data: Content[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM contents WHERE 1=1';
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter?.platform) {
      conditions.push('platform = ?');
      values.push(filter.platform);
    }
    if (filter?.status) {
      conditions.push('status = ?');
      values.push(filter.status);
    }
    if (filter?.accountId) {
      conditions.push('account_id = ?');
      values.push(filter.accountId);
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
   * 根据ID获取监控内容
   */
  getById(id: string): Content | null {
    const row = this.getOne<any>('SELECT * FROM contents WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 更新状态
   */
  updateStatus(id: string, status: string): Content | null {
    const content = this.getById(id);
    if (!content) return null;

    this.runSql('UPDATE contents SET status = ? WHERE id = ?', [status, id]);
    return this.getById(id);
  }

  /**
   * 更新最后同步时间
   */
  updateLastSync(id: string): Content | null {
    const content = this.getById(id);
    if (!content) return null;

    this.runSql('UPDATE contents SET last_sync_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
    return this.getById(id);
  }

  /**
   * 获取活跃的监控内容
   */
  getActive(): Content[] {
    const rows = this.queryAll<any>("SELECT * FROM contents WHERE status = 'active' ORDER BY created_at DESC");
    return rows.map(row => this.mapRow(row));
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): Content {
    return {
      id: row.id,
      accountId: row.account_id,
      platform: row.platform,
      type: row.type,
      url: row.url,
      title: row.title,
      externalId: row.external_id,
      strategyId: row.strategy_id,
      status: row.status,
      lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : undefined,
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : undefined
    };
  }
}

export default new ContentService();