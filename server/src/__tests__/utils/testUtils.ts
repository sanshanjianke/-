// ============================================
// 测试工具函数
// ============================================

import { jest } from '@jest/globals';

// 创建 mock 数据库实例
export const mockDb = {
  run: jest.fn(),
  prepare: jest.fn(() => ({
    bind: jest.fn(),
    step: jest.fn(() => false),
    getAsObject: jest.fn(() => ({})),
    free: jest.fn()
  })),
  exec: jest.fn(),
  close: jest.fn(),
  export: jest.fn(() => new Uint8Array())
};

// Mock database 模块
export const mockDatabase = () => {
  jest.mock('../database', () => ({
    getDatabase: () => mockDb,
    dbRun: jest.fn(),
    dbGet: jest.fn(),
    dbAll: jest.fn(),
    saveDatabase: jest.fn()
  }));
};

// Mock id 生成器
export const mockIdGenerator = (id: string = 'test-id-12345') => {
  jest.mock('../utils/id', () => ({
    generateId: () => id
  }));
};

// Mock 加密工具
export const mockCrypto = () => {
  jest.mock('../utils/crypto', () => ({
    encrypt: (text: string) => `encrypted:${text}`,
    decrypt: (text: string) => text.replace('encrypted:', '')
  }));
};

// Mock 配置
export const mockConfig = () => {
  jest.mock('../config', () => ({
    encryptionKey: 'test-encryption-key-32-characters!'
  }));
};