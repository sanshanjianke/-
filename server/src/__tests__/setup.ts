// ============================================
// Jest 测试环境设置
// ============================================

import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js';
import * as fs from 'fs';
import * as path from 'path';

// 声明全局变量
declare global {
  var __TEST_DB__: SqlJsDatabase | null;
  var __TEST_SQL__: SqlJsStatic | null;
}

// 测试数据库路径
const TEST_DB_PATH = path.join(__dirname, '../../data/test.db');

/**
 * 初始化测试数据库
 */
async function initTestDatabase(): Promise<void> {
  const SQL = await initSqlJs();
  global.__TEST_SQL__ = SQL;

  // 确保数据目录存在
  const dbDir = path.dirname(TEST_DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // 创建新的内存数据库
  global.__TEST_DB__ = new SQL.Database();

  // 创建表结构
  createTestTables(global.__TEST_DB__);
}

/**
 * 创建测试表
 */
function createTestTables(db: SqlJsDatabase): void {
  // 用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 账号表
  db.run(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL DEFAULT 'default',
      platform TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT CHECK(type IN ('main', 'sub')),
      credentials TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 监控内容表
  db.run(`
    CREATE TABLE IF NOT EXISTS contents (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      type TEXT NOT NULL,
      url TEXT NOT NULL,
      title TEXT,
      external_id TEXT,
      strategy_id TEXT,
      status TEXT DEFAULT 'active',
      last_sync_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    )
  `);

  // 评论表
  db.run(`
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      content_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      platform_comment_id TEXT,
      external_id TEXT,
      user_name TEXT,
      author_name TEXT,
      author_id TEXT,
      content TEXT NOT NULL,
      parent_id TEXT,
      publish_time DATETIME,
      sentiment TEXT,
      risk_level TEXT,
      categories TEXT,
      analysis_result TEXT,
      suggested_action TEXT,
      suggested_reply TEXT,
      analyzed_at DATETIME,
      replied_at DATETIME,
      like_count INTEGER DEFAULT 0,
      reply_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (content_id) REFERENCES contents(id),
      UNIQUE(platform, external_id)
    )
  `);

  // AI配置表
  db.run(`
    CREATE TABLE IF NOT EXISTS ai_configs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL DEFAULT 'default',
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      api_key TEXT,
      base_url TEXT,
      model TEXT NOT NULL,
      config TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 策略表
  db.run(`
    CREATE TABLE IF NOT EXISTS strategies (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL DEFAULT 'default',
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      rules TEXT NOT NULL,
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 白名单表
  db.run(`
    CREATE TABLE IF NOT EXISTS whitelist (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL DEFAULT 'default',
      platform TEXT NOT NULL,
      type TEXT NOT NULL,
      identifier TEXT NOT NULL,
      name TEXT,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(platform, type, identifier)
    )
  `);

  // 日志表
  db.run(`
    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      level TEXT DEFAULT 'info',
      message TEXT NOT NULL,
      data TEXT,
      account_id TEXT,
      content_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 回复表
  db.run(`
    CREATE TABLE IF NOT EXISTS replies (
      id TEXT PRIMARY KEY,
      comment_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      content TEXT NOT NULL,
      style TEXT,
      ai_generated INTEGER DEFAULT 0,
      status TEXT DEFAULT 'draft',
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (comment_id) REFERENCES comments(id),
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    )
  `);

  // 创建默认用户
  db.run(`
    INSERT OR IGNORE INTO users (id, name, email)
    VALUES ('default', '默认用户', 'default@example.com')
  `);
}

/**
 * 清理测试数据库
 */
function cleanupTestDatabase(): void {
  if (global.__TEST_DB__) {
    global.__TEST_DB__.close();
    global.__TEST_DB__ = null;
  }
}

/**
 * 重置测试数据库
 */
function resetTestDatabase(): void {
  if (global.__TEST_DB__ && global.__TEST_SQL__) {
    global.__TEST_DB__.close();
    global.__TEST_DB__ = new global.__TEST_SQL__.Database();
    createTestTables(global.__TEST_DB__);
  }
}

// 导出供测试使用
export { initTestDatabase, cleanupTestDatabase, resetTestDatabase };

// Jest 全局设置
export default async () => {
  await initTestDatabase();
};