// ============================================
// 基础服务类
// ============================================

import { getDatabase, dbRun, dbGet, dbAll, saveDatabase } from '../database';
import { Database as SqlJsDatabase } from 'sql.js';

export abstract class BaseService {
  // 使用 getter 延迟获取数据库实例
  protected get db(): SqlJsDatabase {
    return getDatabase();
  }

  /**
   * 执行SQL语句
   */
  protected runSql(sql: string, params: any[] = []): void {
    this.db.run(sql, params);
    saveDatabase();
  }

  /**
   * 查询单条记录
   */
  protected getOne<T = any>(sql: string, params: any[] = []): T | null {
    return dbGet(sql, params) as T | null;
  }

  /**
   * 查询多条记录
   */
  protected queryAll<T = any>(sql: string, params: any[] = []): T[] {
    return dbAll(sql, params) as T[];
  }

  /**
   * 执行事务
   */
  protected transaction<T>(fn: () => T): T {
    this.db.run('BEGIN TRANSACTION');
    try {
      const result = fn();
      this.db.run('COMMIT');
      saveDatabase();
      return result;
    } catch (error) {
      this.db.run('ROLLBACK');
      throw error;
    }
  }

  /**
   * 格式化日期
   */
  protected formatDate(date: Date | string | number | null): string | null {
    if (!date) return null;
    if (date instanceof Date) return date.toISOString();
    return new Date(date).toISOString();
  }

  /**
   * 解析JSON
   */
  protected parseJson<T>(json: string | null): T | null {
    if (!json) return null;
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  /**
   * 转换为JSON字符串
   */
  protected toJson(data: any): string {
    return JSON.stringify(data);
  }
}