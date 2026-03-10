// ============================================
// AI服务工厂
// ============================================

import { BaseAIProvider, AIProviderConfig } from './BaseAIProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { ClaudeProvider } from './ClaudeProvider';

export type AIProviderType = 'openai' | 'openai-compatible' | 'deepseek' | 'qwen' | 'claude' | 'google' | 'ollama';

/**
 * 创建AI提供者实例
 */
export function createAIProvider(type: AIProviderType, config: AIProviderConfig): BaseAIProvider {
  switch (type) {
    case 'openai':
    case 'openai-compatible':
    case 'deepseek':
    case 'qwen':
    case 'google':
    case 'ollama':
      // 这些都使用OpenAI兼容API
      return new OpenAIProvider(config);

    case 'claude':
      return new ClaudeProvider(config);

    default:
      throw new Error(`不支持的AI提供者: ${type}`);
  }
}

/**
 * 获取默认配置
 */
export function getDefaultConfig(type: AIProviderType): Partial<AIProviderConfig> {
  switch (type) {
    case 'openai':
      return {
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    case 'openai-compatible':
      return {
        baseUrl: '', // 用户必须自定义
        model: '', // 用户必须自定义
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    case 'deepseek':
      return {
        baseUrl: 'https://api.deepseek.com/v1',
        model: 'deepseek-chat',
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    case 'qwen':
      return {
        baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        model: 'qwen-turbo',
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    case 'claude':
      return {
        baseUrl: 'https://api.anthropic.com/v1',
        model: 'claude-3-haiku-20240307',
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    case 'google':
      return {
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        model: 'gemini-2.0-flash',
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    case 'ollama':
      return {
        baseUrl: 'http://localhost:11434/v1',
        model: 'llama2',
        params: {
          temperature: 0.7,
          maxTokens: 1000
        }
      };

    default:
      return {};
  }
}

/**
 * 获取支持的AI提供者列表
 */
export function getSupportedProviders(): Array<{
  type: AIProviderType;
  name: string;
  description: string;
  implemented: boolean;
}> {
  return [
    {
      type: 'openai',
      name: 'OpenAI',
      description: 'GPT系列模型',
      implemented: true
    },
    {
      type: 'openai-compatible',
      name: 'OpenAI兼容 (中转/自定义)',
      description: '支持所有OpenAI兼容API，如各类中转服务、本地部署等',
      implemented: true
    },
    {
      type: 'deepseek',
      name: 'DeepSeek',
      description: 'DeepSeek系列模型',
      implemented: true
    },
    {
      type: 'qwen',
      name: '通义千问',
      description: '阿里云通义千问系列模型',
      implemented: true
    },
    {
      type: 'claude',
      name: 'Claude',
      description: 'Anthropic Claude系列模型',
      implemented: true
    },
    {
      type: 'google',
      name: 'Google AI',
      description: 'Gemini系列模型',
      implemented: true
    },
    {
      type: 'ollama',
      name: 'Ollama (本地)',
      description: '本地部署的开源模型',
      implemented: true
    }
  ];
}