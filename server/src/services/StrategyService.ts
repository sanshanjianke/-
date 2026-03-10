// ============================================
// 策略配置服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { Strategy } from '../types';

export interface CreateStrategyDTO {
  name: string;
  type: string;
  rules: any;
  description?: string;
}

export interface UpdateStrategyDTO {
  name?: string;
  rules?: any;
  description?: string;
}

export interface StrategyFilter {
  type?: string;
  isDefault?: boolean;
}

export class StrategyService extends BaseService {
  /**
   * 创建策略
   */
  create(data: CreateStrategyDTO): Strategy {
    const id = generateId();

    this.runSql(`
      INSERT INTO strategies (id, name, type, description, rules, is_default)
      VALUES (?, ?, ?, ?, ?, 0)
    `, [id, data.name, data.type, data.description || null, JSON.stringify(data.rules)]);

    return this.getById(id)!;
  }

  /**
   * 更新策略
   */
  update(id: string, data: UpdateStrategyDTO): Strategy | null {
    const strategy = this.getById(id);
    if (!strategy) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.rules !== undefined) {
      updates.push('rules = ?');
      values.push(JSON.stringify(data.rules));
    }
    if (data.description !== undefined) {
      updates.push('description = ?');
      values.push(data.description);
    }

    if (updates.length === 0) return strategy;

    values.push(id);
    this.runSql(`UPDATE strategies SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 删除策略
   */
  delete(id: string): boolean {
    const strategy = this.getById(id);
    if (!strategy) return false;

    this.runSql('DELETE FROM strategies WHERE id = ?', [id]);
    return true;
  }

  /**
   * 获取所有策略（分页）
   */
  getAll(page: number = 1, pageSize: number = 20, filter?: StrategyFilter): { data: Strategy[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM strategies WHERE 1=1';
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter?.type) {
      conditions.push('type = ?');
      values.push(filter.type);
    }
    if (filter?.isDefault !== undefined) {
      conditions.push('is_default = ?');
      values.push(filter.isDefault ? 1 : 0);
    }

    if (conditions.length > 0) {
      sql += ' AND ' + conditions.join(' AND ');
    }

    // 获取总数
    const countSql = `SELECT COUNT(*) as count FROM (${sql})`;
    const countResult = this.getOne<any>(countSql, values);
    const total = countResult?.count || 0;

    // 分页查询
    sql += ' ORDER BY is_default DESC, created_at DESC LIMIT ? OFFSET ?';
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
   * 根据ID获取策略
   */
  getById(id: string): Strategy | null {
    const row = this.getOne<any>('SELECT * FROM strategies WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 设置为默认策略
   */
  setDefault(id: string): Strategy | null {
    const strategy = this.getById(id);
    if (!strategy) return null;

    // 先清除同类型的默认策略
    this.runSql('UPDATE strategies SET is_default = 0 WHERE type = ?', [strategy.type]);

    // 设置新的默认策略
    this.runSql('UPDATE strategies SET is_default = 1 WHERE id = ?', [id]);

    return this.getById(id);
  }

  /**
   * 获取默认策略
   */
  getDefault(type: string): Strategy | null {
    const row = this.getOne<any>('SELECT * FROM strategies WHERE type = ? AND is_default = 1 LIMIT 1', [type]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): Strategy {
    return {
      id: row.id,
      userId: row.user_id,
      name: row.name,
      type: row.type,
      description: row.description,
      rules: row.rules ? this.parseJson(row.rules) : {},
      isDefault: !!row.is_default,
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : undefined
    };
  }
}

export default new StrategyService();