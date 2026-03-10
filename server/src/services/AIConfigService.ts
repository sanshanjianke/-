// ============================================
// AI配置服务
// ============================================

import { BaseService } from './BaseService';
import { generateId } from '../utils/id';
import { encrypt, decrypt } from '../utils/crypto';
import config from '../config';
import { AIConfig } from '../types';

export interface CreateAIConfigDTO {
  name: string;
  provider: string;
  apiKey: string;
  baseUrl?: string;
  model: string;
  config?: Record<string, any>;
}

export interface UpdateAIConfigDTO {
  name?: string;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  config?: Record<string, any>;
  isActive?: boolean;
}

export interface AIConfigFilter {
  provider?: string;
}

export interface TestConnectionResult {
  success: boolean;
  message: string;
  latency?: number;
}

export class AIConfigService extends BaseService {
  /**
   * 创建AI配置
   */
  create(data: CreateAIConfigDTO): AIConfig {
    const id = generateId();
    const encryptedApiKey = data.apiKey ? encrypt(data.apiKey, config.encryptionKey) : null;

    this.runSql(`
      INSERT INTO ai_configs (id, user_id, name, provider, api_key, base_url, model, config, is_active)
      VALUES (?, 'default', ?, ?, ?, ?, ?, ?, 1)
    `, [
      id,
      data.name,
      data.provider,
      encryptedApiKey,
      data.baseUrl || null,
      data.model,
      data.config ? JSON.stringify(data.config) : null
    ]);

    return this.getById(id)!;
  }

  /**
   * 更新AI配置
   */
  update(id: string, data: UpdateAIConfigDTO): AIConfig | null {
    const aiConfig = this.getById(id);
    if (!aiConfig) return null;

    const updates: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.apiKey !== undefined) {
      updates.push('api_key = ?');
      values.push(data.apiKey ? encrypt(data.apiKey, config.encryptionKey) : null);
    }
    if (data.baseUrl !== undefined) {
      updates.push('base_url = ?');
      values.push(data.baseUrl);
    }
    if (data.model !== undefined) {
      updates.push('model = ?');
      values.push(data.model);
    }
    if (data.config !== undefined) {
      updates.push('config = ?');
      values.push(data.config ? JSON.stringify(data.config) : null);
    }
    if (data.isActive !== undefined) {
      updates.push('is_active = ?');
      values.push(data.isActive ? 1 : 0);
    }

    if (updates.length === 0) return aiConfig;

    values.push(id);
    this.runSql(`UPDATE ai_configs SET ${updates.join(', ')} WHERE id = ?`, values);

    return this.getById(id);
  }

  /**
   * 删除AI配置
   */
  delete(id: string): boolean {
    const aiConfig = this.getById(id);
    if (!aiConfig) return false;

    this.runSql('DELETE FROM ai_configs WHERE id = ?', [id]);
    return true;
  }

  /**
   * 获取所有AI配置（分页）
   */
  getAll(page: number = 1, pageSize: number = 20, filter?: AIConfigFilter): { data: AIConfig[]; total: number; page: number; pageSize: number } {
    let sql = 'SELECT * FROM ai_configs WHERE 1=1';
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter?.provider) {
      conditions.push('provider = ?');
      values.push(filter.provider);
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
   * 根据ID获取AI配置
   */
  getById(id: string): AIConfig | null {
    const row = this.getOne<any>('SELECT * FROM ai_configs WHERE id = ?', [id]);
    return row ? this.mapRow(row) : null;
  }

  /**
   * 获取活跃的AI配置
   */
  getActive(): AIConfig | null {
    const row = this.getOne<any>('SELECT * FROM ai_configs WHERE is_active = 1 LIMIT 1');
    return row ? this.mapRow(row) : null;
  }

  /**
   * 获取解密后的API Key
   */
  getDecryptedApiKey(id: string): string | null {
    const row = this.getOne<any>('SELECT api_key FROM ai_configs WHERE id = ?', [id]);
    if (!row || !row.api_key) return null;

    try {
      return decrypt(row.api_key, config.encryptionKey);
    } catch {
      return null;
    }
  }

  /**
   * 设置活跃配置
   */
  setActive(id: string): boolean {
    return this.transaction(() => {
      // 先将所有配置设为非活跃
      this.runSql('UPDATE ai_configs SET is_active = 0');
      // 再将指定配置设为活跃
      this.runSql('UPDATE ai_configs SET is_active = 1 WHERE id = ?', [id]);
      return true;
    });
  }

  /**
   * 测试AI连接
   */
  async testConnection(id: string): Promise<TestConnectionResult> {
    const aiConfig = this.getById(id);
    if (!aiConfig) {
      return { success: false, message: '配置不存在' };
    }

    const apiKey = this.getDecryptedApiKey(id);
    if (!apiKey) {
      return { success: false, message: 'API Key无效' };
    }

    const startTime = Date.now();

    try {
      // 根据不同的provider进行测试
      switch (aiConfig.provider) {
        case 'openai': {
          const response = await fetch('https://api.openai.com/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
          });
          if (response.ok) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `API返回错误: ${response.status}` };
        }

        case 'openai-compatible': {
          // OpenAI兼容API（中转/自定义）
          const baseUrl = aiConfig.baseUrl || '';
          if (!baseUrl) {
            return { success: false, message: '请填写自定义URL' };
          }
          const response = await fetch(`${baseUrl}/models`, {
            headers: { 'Authorization': `Bearer ${apiKey}` }
          });
          if (response.ok) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          // 某些中转服务不支持/models端点，尝试chat接口
          const chatResponse = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              model: aiConfig.model,
              messages: [{ role: 'user', content: 'hi' }],
              max_tokens: 1
            })
          });
          if (chatResponse.ok || chatResponse.status === 400) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `API返回错误: ${chatResponse.status}` };
        }

        case 'claude': {
          // Anthropic Claude API
          const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
              model: aiConfig.model,
              max_tokens: 1,
              messages: [{ role: 'user', content: 'hi' }]
            })
          });
          if (response.ok || response.status === 400) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `API返回错误: ${response.status}` };
        }

        case 'deepseek': {
          const response = await fetch('https://api.deepseek.com/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
          });
          if (response.ok) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `API返回错误: ${response.status}` };
        }

        case 'qwen': {
          // 通义千问使用OpenAI兼容API
          const response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
          });
          if (response.ok) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `API返回错误: ${response.status}` };
        }

        case 'google': {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
          );
          if (response.ok) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `API返回错误: ${response.status}` };
        }

        case 'ollama': {
          const baseUrl = aiConfig.baseUrl || 'http://localhost:11434';
          const response = await fetch(`${baseUrl}/api/tags`);
          if (response.ok) {
            return {
              success: true,
              message: '连接成功',
              latency: Date.now() - startTime
            };
          }
          return { success: false, message: `Ollama服务未响应: ${response.status}` };
        }

        default:
          return { success: false, message: '不支持的AI提供商' };
      }
    } catch (error) {
      return {
        success: false,
        message: `连接失败: ${error instanceof Error ? error.message : '未知错误'}`
      };
    }
  }

  /**
   * 映射数据库行到对象
   */
  private mapRow(row: any): AIConfig {
    return {
      id: row.id,
      userId: row.user_id,
      name: row.name,
      provider: row.provider,
      baseUrl: row.base_url,
      model: row.model,
      config: row.config ? (typeof row.config === 'string' ? JSON.parse(row.config) : row.config) : undefined,
      isActive: !!row.is_active,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }
}

export default new AIConfigService();