// ============================================
// 工具函数 - ID生成
// ============================================

import { v4 as uuidv4 } from 'uuid';

/**
 * 生成唯一ID
 */
export function generateId(): string {
  return uuidv4();
}

/**
 * 生成短ID（用于显示）
 */
export function generateShortId(): string {
  return uuidv4().split('-')[0];
}