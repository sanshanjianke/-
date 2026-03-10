// ============================================
// 配置管理
// ============================================

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// 加载环境变量
dotenv.config();

// 配置接口
interface Config {
  // 服务配置
  port: number;
  nodeEnv: string;

  // 数据库配置
  databasePath: string;

  // 日志配置
  logLevel: string;

  // 加密密钥
  encryptionKey: string;

  // 数据目录
  dataDir: string;
}

// 确保数据目录存在
function ensureDataDir(dataDir: string): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const logsDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }
}

// 获取或生成加密密钥
function getOrCreateEncryptionKey(): string {
  const key = process.env.ENCRYPTION_KEY;

  if (key) {
    return key;
  }

  // 生成新密钥
  const newKey = require('crypto').randomBytes(32).toString('hex');

  // 写入.env文件
  const envPath = path.join(process.cwd(), '.env');
  const envExamplePath = path.join(process.cwd(), '.env.example');

  let envContent = '';
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  } else if (fs.existsSync(envExamplePath)) {
    envContent = fs.readFileSync(envExamplePath, 'utf8');
  }

  // 添加或更新密钥
  if (envContent.includes('ENCRYPTION_KEY=')) {
    envContent = envContent.replace(
      /ENCRYPTION_KEY=.*/,
      `ENCRYPTION_KEY=${newKey}`
    );
  } else {
    envContent += `\n# 加密密钥（自动生成，请勿泄露）\nENCRYPTION_KEY=${newKey}\n`;
  }

  fs.writeFileSync(envPath, envContent);

  return newKey;
}

// 数据目录 - DATABASE_PATH 应该是数据库目录，不是文件路径
const dataDir = path.resolve(process.env.DATABASE_PATH || './data');

// 确保数据目录存在
ensureDataDir(dataDir);

// 配置对象
const config: Config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: path.join(dataDir, 'comment-manager.db'),
  logLevel: process.env.LOG_LEVEL || 'info',
  encryptionKey: getOrCreateEncryptionKey(),
  dataDir
};

export default config;