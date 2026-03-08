// ============================================
// 默认用户初始化
// ============================================

import { getDatabase } from '../database';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

/**
 * 确保默认用户存在
 */
export function ensureDefaultUser(): string {
  const db = getDatabase();

  // 查找默认用户
  const existingUser = db.prepare('SELECT id FROM users LIMIT 1').get() as { id: string } | undefined;

  if (existingUser) {
    logger.info(`Default user exists: ${existingUser.id}`);
    return existingUser.id;
  }

  // 创建默认用户
  const userId = generateId();
  db.prepare(`
    INSERT INTO users (id, name, email)
    VALUES (?, ?, ?)
  `).run(userId, 'Default User', 'user@localhost');

  logger.info(`Default user created: ${userId}`);
  return userId;
}

export default ensureDefaultUser;