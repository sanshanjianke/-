// ============================================
// 日志服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { Log } from '../types';

export interface CreateLogDTO {
  type: string;
  level?: string;
  message: string;
  data?: any;
  accountId?: string;
  contentId?: string;
}

export interface LogFilter {
  type?: string;
  level?: string;
  accountId?: string;
  contentId?: string;
  startDate?: string;
  endDate?: string;
}

export class LogService extends BaseService {
  /**
   * 创建日志
   */
  create(data: CreateLogDTO): Log {
    const id = generateId();

    this.runSql(`
      INSERT INTO logs (id, type, level, message, data, account_id, content_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      id,
      data.type,
      data.level || 'info',
      data.message,
      data.data ? JSON.stringify(data.data) : null,
      data.accountId || null,
      data.contentId || null
    ]);

    return this.getById(id)!;
  }

  /**
   * 获取日志列表（分页）
   */
  getAll(page: number = 1, pageSize: number = 50, filter?: LogFilter): { data: Log[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM logs WHERE 1=1';
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter?.type) {
      conditions.push('type = ?');
      values.push(filter.type);
    }
    if (filter?.level) {
      conditions.push('level = ?');
      values.push(filter.level);
    }
    if (filter?.accountId) {
      conditions.push('account_id = ?');
      values.push(filter.accountId);
    }
    if (filter?.contentId) {
      conditions.push('content_id = ?');
      values.push(filter.contentId);
    }
    if (filter?.startDate) {
      conditions.push('created_at >= ?');
      values.push(filter.startDate);
    }
    if (filter?.endDate) {
      conditions.push('created_at <= ?');
      values.push(filter.endDate);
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
   * 根据ID获取日志
   */
  getById(id: string): Log | null {
    const row = this.getOne<any>('SELECT * FROM logs WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 删除日志
   */
  delete(id: string): boolean {
    const log = this.getById(id);
    if (!log) return false;

    this.runSql('DELETE FROM logs WHERE id = ?', [id]);
    return true;
  }

  /**
   * 获取统计信息
   */
  getStats(days: number = 7): { total: number; byLevel: Record<string, number>; byType: Record<string, number> } {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // 总数
    const totalResult = this.getOne<any>(
      'SELECT COUNT(*) as count FROM logs WHERE created_at >= ?',
      [startDate.toISOString()]
    );
    const total = totalResult?.count || 0;

    // 按级别统计
    const levelRows = this.queryAll<any>(
      'SELECT level, COUNT(*) as count FROM logs WHERE created_at >= ? GROUP BY level',
      [startDate.toISOString()]
    );
    const byLevel: Record<string, number> = {};
    for (const row of levelRows) {
      byLevel[row.level] = row.count;
    }

    // 按类型统计
    const typeRows = this.queryAll<any>(
      'SELECT type, COUNT(*) as count FROM logs WHERE created_at >= ? GROUP BY type',
      [startDate.toISOString()]
    );
    const byType: Record<string, number> = {};
    for (const row of typeRows) {
      byType[row.type] = row.count;
    }

    return { total, byLevel, byType };
  }

  /**
   * 获取按类型分组的统计
   */
  getStatsByType(days: number = 7): { type: string; count: number }[] {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const rows = this.queryAll<any>(
      'SELECT type, COUNT(*) as count FROM logs WHERE created_at >= ? GROUP BY type ORDER BY count DESC',
      [startDate.toISOString()]
    );

    return rows.map(row => ({ type: row.type, count: row.count }));
  }

  /**
   * 获取按级别分组的统计
   */
  getStatsByLevel(days: number = 7): { level: string; count: number }[] {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const rows = this.queryAll<any>(
      'SELECT level, COUNT(*) as count FROM logs WHERE created_at >= ? GROUP BY level ORDER BY count DESC',
      [startDate.toISOString()]
    );

    return rows.map(row => ({ level: row.level, count: row.count }));
  }

  /**
   * 清理旧日志
   */
  cleanup(daysToKeep: number = 30): number {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysToKeep);

    const result = this.getOne<any>(
      'SELECT COUNT(*) as count FROM logs WHERE created_at < ?',
      [startDate.toISOString()]
    );
    const count = result?.count || 0;

    this.runSql('DELETE FROM logs WHERE created_at < ?', [startDate.toISOString()]);

    return count;
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): Log {
    return {
      id: row.id,
      type: row.type,
      level: row.level,
      message: row.message,
      data: row.data ? this.parseJson(row.data) : undefined,
      accountId: row.account_id,
      contentId: row.content_id,
      createdAt: new Date(row.created_at)
    };
  }
}

export default new LogService();