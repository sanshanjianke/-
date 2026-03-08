// ============================================
// 数据库模块
// ============================================

import Database from 'better-sqlite3';
import * as path from 'path';
import config from '../config';
import logger from '../utils/logger';

// 数据库实例
let db: Database.Database | null = null;

/**
 * 初始化数据库
 */
export function initDatabase(): Database.Database {
  if (db) {
    return db;
  }

  // 确保数据目录存在
  const dbDir = path.dirname(config.databasePath);
  if (!require('fs').existsSync(dbDir)) {
    require('fs').mkdirSync(dbDir, { recursive: true });
  }

  // 创建数据库连接
  db = new Database(config.databasePath);

  // 启用外键约束
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // 创建表结构
  createTables(db);

  logger.info(`Database initialized at ${config.databasePath}`);

  return db;
}

/**
 * 创建表结构
 */
function createTables(db: Database.Database): void {
  // 用户表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 账号表
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      account_name TEXT NOT NULL,
      account_type TEXT CHECK(account_type IN ('main', 'sub')),
      credentials TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 平台配置表
  db.exec(`
    CREATE TABLE IF NOT EXISTS platform_configs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      config_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 监控内容表
  db.exec(`
    CREATE TABLE IF NOT EXISTS monitored_contents (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      content_id TEXT NOT NULL,
      content_url TEXT,
      content_title TEXT,
      poll_interval INTEGER DEFAULT 300,
      last_check_at DATETIME,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    )
  `);

  // 评论表
  db.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      content_id TEXT NOT NULL,
      comment_id TEXT NOT NULL,
      user_name TEXT,
      content TEXT NOT NULL,
      sentiment TEXT,
      risk_level TEXT,
      categories TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(platform, comment_id)
    )
  `);

  // 回复表
  db.exec(`
    CREATE TABLE IF NOT EXISTS replies (
      id TEXT PRIMARY KEY,
      comment_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      content TEXT NOT NULL,
      style TEXT,
      ai_generated BOOLEAN DEFAULT FALSE,
      status TEXT DEFAULT 'draft',
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (comment_id) REFERENCES comments(id),
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    )
  `);

  // 操作日志表
  db.exec(`
    CREATE TABLE IF NOT EXISTS action_logs (
      id TEXT PRIMARY KEY,
      comment_id TEXT,
      account_id TEXT,
      action_type TEXT NOT NULL,
      action_detail TEXT,
      ai_generated BOOLEAN DEFAULT FALSE,
      user_confirmed BOOLEAN,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (comment_id) REFERENCES comments(id),
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    )
  `);

  // AI模型配置表
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_configs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      api_key TEXT,
      base_url TEXT,
      model TEXT NOT NULL,
      params TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 策略配置表
  db.exec(`
    CREATE TABLE IF NOT EXISTS strategies (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      is_default BOOLEAN DEFAULT FALSE,
      config_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 白名单表
  db.exec(`
    CREATE TABLE IF NOT EXISTS whitelist (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      user_identifier TEXT NOT NULL,
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(platform, user_identifier)
    )
  `);

  // 创建索引
  createIndexes(db);

  logger.info('Database tables created');
}

/**
 * 创建索引
 */
function createIndexes(db: Database.Database): void {
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_comments_platform ON comments(platform)',
    'CREATE INDEX IF NOT EXISTS idx_comments_content_id ON comments(content_id)',
    'CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status)',
    'CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_action_logs_type ON action_logs(action_type)',
    'CREATE INDEX IF NOT EXISTS idx_action_logs_created_at ON action_logs(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_accounts_platform ON accounts(platform)',
    'CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id)'
  ];

  indexes.forEach(sql => db.exec(sql));
}

/**
 * 获取数据库实例
 */
export function getDatabase(): Database.Database {
  if (!db) {
    return initDatabase();
  }
  return db;
}

/**
 * 关闭数据库连接
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}

export default {
  init: initDatabase,
  get: getDatabase,
  close: closeDatabase
};