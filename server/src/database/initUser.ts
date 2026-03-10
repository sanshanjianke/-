// ============================================
// 默认用户初始化
// ============================================

import { getDatabase, dbGet, dbRun, saveDatabase } from '../database';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

/**
 * 确保默认用户存在
 */
export function ensureDefaultUser(): string {
  // 查找默认用户
  const existingUser = dbGet('SELECT id FROM users LIMIT 1') as { id: string } | null;

  if (existingUser) {
    logger.info(`Default user exists: ${existingUser.id}`);
    return existingUser.id;
  }

  // 创建默认用户
  const userId = generateId();
  dbRun(`
    INSERT INTO users (id, name, email)
    VALUES (?, ?, ?)
  `, [userId, 'Default User', 'user@localhost']);

  saveDatabase();
  logger.info(`Default user created: ${userId}`);
  return userId;
}

export default ensureDefaultUser;