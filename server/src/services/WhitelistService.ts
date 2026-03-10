// ============================================
// 白名单服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { Whitelist } from '../types';

export interface CreateWhitelistDTO {
  platform: string;
  type: string;
  identifier: string;
  name?: string;
  reason?: string;
}

export interface UpdateWhitelistDTO {
  name?: string;
  reason?: string;
}

export interface WhitelistFilter {
  platform?: string;
  type?: string;
}

export class WhitelistService extends BaseService {
  /**
   * 添加白名单
   */
  create(data: CreateWhitelistDTO): Whitelist {
    const id = generateId();

    this.runSql(`
      INSERT INTO whitelist (id, platform, type, identifier, name, reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [id, data.platform, data.type, data.identifier, data.name || null, data.reason || null]);

    return this.getById(id)!;
  }

  /**
   * 更新白名单
   */
  update(id: string, data: UpdateWhitelistDTO): Whitelist | null {
    const item = this.getById(id);
    if (!item) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.reason !== undefined) {
      updates.push('reason = ?');
      values.push(data.reason);
    }

    if (updates.length === 0) return item;

    values.push(id);
    this.runSql(`UPDATE whitelist SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 删除白名单
   */
  delete(id: string): boolean {
    const item = this.getById(id);
    if (!item) return false;

    this.runSql('DELETE FROM whitelist WHERE id = ?', [id]);
    return true;
  }

  /**
   * 获取所有白名单（分页）
   */
  getAll(page: number = 1, pageSize: number = 20, filter?: WhitelistFilter): { data: Whitelist[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM whitelist WHERE 1=1';
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter?.platform) {
      conditions.push('platform = ?');
      values.push(filter.platform);
    }
    if (filter?.type) {
      conditions.push('type = ?');
      values.push(filter.type);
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
   * 根据ID获取白名单
   */
  getById(id: string): Whitelist | null {
    const row = this.getOne<any>('SELECT * FROM whitelist WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 根据标识符获取白名单
   */
  getByIdentifier(platform: string, type: string, identifier: string): Whitelist | null {
    const row = this.getOne<any>(
      'SELECT * FROM whitelist WHERE platform = ? AND type = ? AND identifier = ?',
      [platform, type, identifier]
    );
    return row ? this.mapRow(row) : null;
  }

  /**
   * 检查是否在白名单中
   */
  isInWhitelist(platform: string, type: string, identifier: string): boolean {
    const result = this.getOne<any>(
      'SELECT COUNT(*) as count FROM whitelist WHERE platform = ? AND type = ? AND identifier = ?',
      [platform, type, identifier]
    );
    return (result?.count || 0) > 0;
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): Whitelist {
    return {
      id: row.id,
      userId: row.user_id,
      platform: row.platform,
      type: row.type,
      identifier: row.identifier,
      name: row.name,
      reason: row.reason,
      createdAt: new Date(row.created_at)
    };
  }
}

export default new WhitelistService();