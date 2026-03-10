// ============================================
// 账号服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { encrypt, decrypt } from '../utils/crypto';
import config from '../config';
import { Account, AccountStatus } from '../types';
import { saveDatabase } from '../database';

export interface CreateAccountDTO {
  platform: string;
  name: string;
  type: 'main' | 'sub';
  credentials: any;
}

export interface UpdateAccountDTO {
  name?: string;
  credentials?: any;
  status?: string;
}

export interface AccountFilter {
  platform?: string;
  status?: string;
}

export class AccountService extends BaseService {
  /**
   * 创建账号
   */
  create(data: CreateAccountDTO): Account {
    const id = generateId();
    const encryptedCredentials = data.credentials
      ? encrypt(typeof data.credentials === 'string' ? data.credentials : JSON.stringify(data.credentials), config.encryptionKey)
      : null;

    this.runSql(`
      INSERT INTO accounts (id, platform, name, type, credentials, status)
      VALUES (?, ?, ?, ?, ?, 'active')
    `, [id, data.platform, data.name, data.type, encryptedCredentials]);

    return this.getById(id)!;
  }

  /**
   * 更新账号
   */
  update(id: string, data: UpdateAccountDTO): Account | null {
    const account = this.getById(id);
    if (!account) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.credentials !== undefined) {
      updates.push('credentials = ?');
      values.push(data.credentials ? encrypt(typeof data.credentials === 'string' ? data.credentials : JSON.stringify(data.credentials), config.encryptionKey) : null);
    }
    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }

    if (updates.length === 0) return account;

    values.push(id);
    this.runSql(`UPDATE accounts SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 删除账号
   */
  delete(id: string): boolean {
    const account = this.getById(id);
    if (!account) return false;

    this.runSql('DELETE FROM accounts WHERE id = ?', [id]);
    return true;
  }

  /**
   * 获取所有账号（分页）
   */
  getAll(page: number = 1, pageSize: number = 20, filter?: AccountFilter): { data: Account[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM accounts WHERE 1=1';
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
   * 根据ID获取账号
   */
  getById(id: string): Account | null {
    const row = this.getOne<any>('SELECT * FROM accounts WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 验证账号状态
   */
  verify(id: string): boolean {
    const account = this.getById(id);
    if (!account) return false;

    // TODO: 实际验证逻辑（调用平台适配器）
    // 这里先更新状态为验证通过
    this.runSql("UPDATE accounts SET status = 'active' WHERE id = ?", [id]);
    return true;
  }

  /**
   * 获取解密后的凭证
   */
  getDecryptedCredentials(id: string): any | null {
    const row = this.getOne<any>('SELECT credentials FROM accounts WHERE id = ?', [id]);
    if (!row || !row.credentials) return null;

    try {
      const decrypted = decrypt(row.credentials, config.encryptionKey);
      // 尝试解析为JSON
      try {
        return JSON.parse(decrypted);
      } catch {
        return decrypted;
      }
    } catch {
      return null;
    }
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): Account {
    return {
      id: row.id,
      userId: row.user_id,
      platform: row.platform,
      name: row.name,
      type: row.type,
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : undefined
    };
  }
}

export default new AccountService();