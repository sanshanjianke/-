// ============================================
// 数据库模块
// ============================================

import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js';
import * as path from 'path';
import * as fs from 'fs';
import config from '../config';
import logger from '../utils/logger';

// 数据库实例
let db: SqlJsDatabase | null = null;
let SQL: SqlJsStatic | null = null;

/**
 * 初始化数据库
 */
export async function initDatabase(): Promise<SqlJsDatabase> {
  if (db) {
    return db;
  }

  // 初始化 sql.js
  SQL = await initSqlJs();

  // 确保数据目录存在
  const dbPath = config.databasePath;
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // 如果数据库路径是目录而不是文件，需要清理
  if (fs.existsSync(dbPath) && fs.statSync(dbPath).isDirectory()) {
    fs.rmSync(dbPath, { recursive: true });
  }

  // 加载现有数据库或创建新的
  if (fs.existsSync(dbPath) && fs.statSync(dbPath).isFile()) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // 创建表结构
  createTables(db);

  // 保存到文件
  saveDatabase();

  logger.info(`Database initialized at ${config.databasePath}`);

  return db;
}

/**
 * 保存数据库到文件
 */
export function saveDatabase(): void {
  if (db && config.databasePath) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(config.databasePath, buffer);
  }
}

/**
 * 创建表结构
 */
function createTables(db: SqlJsDatabase): void {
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

  // 添加缺失的列（如果不存在）
  try { db.run('ALTER TABLE comments ADD COLUMN platform_comment_id TEXT'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN user_name TEXT'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN publish_time DATETIME'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN categories TEXT'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN suggested_action TEXT'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN suggested_reply TEXT'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN analyzed_at DATETIME'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN replied_at DATETIME'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN like_count INTEGER DEFAULT 0'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN reply_count INTEGER DEFAULT 0'); } catch {}
  try { db.run('ALTER TABLE comments ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP'); } catch {}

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

  // 操作日志表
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

  // AI模型配置表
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

  // 策略配置表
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

  // 创建索引
  createIndexes(db);

  logger.info('Database tables created');
}

/**
 * 创建索引
 */
function createIndexes(db: SqlJsDatabase): void {
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_comments_content_id ON comments(content_id)',
    'CREATE INDEX IF NOT EXISTS idx_comments_platform ON comments(platform)',
    'CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status)',
    'CREATE INDEX IF NOT EXISTS idx_comments_sentiment ON comments(sentiment)',
    'CREATE INDEX IF NOT EXISTS idx_comments_risk_level ON comments(risk_level)',
    'CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_logs_type ON logs(type)',
    'CREATE INDEX IF NOT EXISTS idx_logs_level ON logs(level)',
    'CREATE INDEX IF NOT EXISTS idx_logs_created_at ON logs(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_accounts_platform ON accounts(platform)',
    'CREATE INDEX IF NOT EXISTS idx_accounts_status ON accounts(status)',
    'CREATE INDEX IF NOT EXISTS idx_contents_account_id ON contents(account_id)',
    'CREATE INDEX IF NOT EXISTS idx_contents_platform ON contents(platform)',
    'CREATE INDEX IF NOT EXISTS idx_contents_status ON contents(status)',
    'CREATE INDEX IF NOT EXISTS idx_replies_comment_id ON replies(comment_id)',
    'CREATE INDEX IF NOT EXISTS idx_replies_status ON replies(status)',
    'CREATE INDEX IF NOT EXISTS idx_strategies_type ON strategies(type)',
    'CREATE INDEX IF NOT EXISTS idx_strategies_is_default ON strategies(is_default)',
    'CREATE INDEX IF NOT EXISTS idx_whitelist_platform ON whitelist(platform)',
    'CREATE INDEX IF NOT EXISTS idx_whitelist_type ON whitelist(type)'
  ];

  indexes.forEach(sql => db.run(sql));
}

/**
 * 获取数据库实例
 */
export function getDatabase(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * 关闭数据库连接
 */
export function closeDatabase(): void {
  if (db) {
    saveDatabase();
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}

// 数据库操作辅助函数
export const dbRun = (sql: string, params: any[] = []): void => {
  const database = getDatabase();
  database.run(sql, params);
  saveDatabase();
};

export const dbGet = (sql: string, params: any[] = []): any => {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
};

export const dbAll = (sql: string, params: any[] = []): any[] => {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  stmt.bind(params);
  const results: any[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
};

export default {
  init: initDatabase,
  get: getDatabase,
  close: closeDatabase,
  save: saveDatabase,
  run: dbRun,
  getOne: dbGet,
  getAll: dbAll
};