// ============================================
// OpenAI兼容适配器
// 支持OpenAI、DeepSeek、通义千问等兼容API
// ============================================

import { BaseAIProvider, AIProviderConfig } from './BaseAIProvider';
import { Comment, AnalyzeResult, ReplyStyle, AnalyzeConfig } from '../types';

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class OpenAIProvider extends BaseAIProvider {
  private baseUrl: string;

  constructor(config: AIProviderConfig) {
    super(config);
    this.baseUrl = config.baseUrl || 'https://api.openai.com/v1';
  }

  /**
   * 分析评论
   */
  async analyze(comment: Comment, config: AnalyzeConfig): Promise<AnalyzeResult> {
    const prompt = this.buildAnalyzePrompt(comment, config);

    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: '你是一个专业的社交媒体评论分析师。请根据用户的要求分析评论，并以JSON格式返回结果。'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await this.chatCompletion(messages);
      const data = this.parseJsonResponse(response);
      return this.parseAnalyzeResult(data);
    } catch (error) {
      throw new Error(`分析评论失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 生成回复
   */
  async generateReply(comment: Comment, style: ReplyStyle): Promise<string> {
    const prompt = this.buildReplyPrompt(comment, style);

    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: '你是一个友好的社交媒体运营助手。请根据评论内容生成合适的回复。'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await this.chatCompletion(messages);
      return response.trim();
    } catch (error) {
      throw new Error(`生成回复失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 测试连接
   */
  async testConnection(): Promise<{ success: boolean; latency?: number; message?: string }> {
    const startTime = Date.now();

    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      const latency = Date.now() - startTime;

      if (response.ok) {
        return {
          success: true,
          latency,
          message: `连接成功，延迟 ${latency}ms`
        };
      } else {
        const error = await response.text();
        return {
          success: false,
          latency,
          message: `连接失败: ${response.status} ${error}`
        };
      }
    } catch (error) {
      return {
        success: false,
        latency: Date.now() - startTime,
        message: `连接失败: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * 发送聊天请求
   */
  private async chatCompletion(messages: OpenAIMessage[]): Promise<string> {
    const body = {
      model: this.config.model,
      messages,
      temperature: this.config.params?.temperature ?? 0.7,
      max_tokens: this.config.params?.maxTokens ?? 1000
    };

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API请求失败: ${response.status} ${error}`);
    }

    const data = await response.json() as OpenAIResponse;

    if (!data.choices || data.choices.length === 0) {
      throw new Error('API返回结果为空');
    }

    return data.choices[0].message.content;
  }

  /**
   * 获取请求头
   */
  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`
    };
  }
}