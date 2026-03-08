// ============================================
// 工具函数 - 加密
// ============================================

import * as crypto from 'crypto';

// 加密算法
const ALGORITHM = 'aes-256-gcm';
// 密钥长度
const KEY_LENGTH = 32;
// IV长度
const IV_LENGTH = 16;
// 认证标签长度
const AUTH_TAG_LENGTH = 16;

/**
 * 从密钥字符串生成加密密钥
 */
function deriveKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * 加密数据
 * @param plaintext 明文
 * @param secret 密钥
 * @returns 加密后的字符串（格式：iv:authTag:ciphertext）
 */
export function encrypt(plaintext: string, secret: string): string {
  const key = deriveKey(secret);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * 解密数据
 * @param ciphertext 密文（格式：iv:authTag:ciphertext）
 * @param secret 密钥
 * @returns 解密后的明文
 */
export function decrypt(ciphertext: string, secret: string): string {
  const key = deriveKey(secret);
  const parts = ciphertext.split(':');

  if (parts.length !== 3) {
    throw new Error('Invalid ciphertext format');
  }

  const [ivHex, authTagHex, encrypted] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * 哈希数据（单向加密）
 * @param data 原始数据
 * @returns 哈希值
 */
export function hash(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * 验证哈希
 * @param data 原始数据
 * @param hashValue 哈希值
 * @returns 是否匹配
 */
export function verifyHash(data: string, hashValue: string): boolean {
  return hash(data) === hashValue;
}