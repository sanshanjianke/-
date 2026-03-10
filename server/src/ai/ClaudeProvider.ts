// ============================================
// Claude适配器 (Anthropic API)
// ============================================

import { BaseAIProvider, AIProviderConfig } from './BaseAIProvider';
import { Comment, AnalyzeResult, ReplyStyle, AnalyzeConfig } from '../types';

interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ClaudeResponse {
  content: Array<{
    type: 'text';
    text: string;
  }>;
  model: string;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

export class ClaudeProvider extends BaseAIProvider {
  private baseUrl: string;

  constructor(config: AIProviderConfig) {
    super(config);
    this.baseUrl = config.baseUrl || 'https://api.anthropic.com/v1';
  }

  /**
   * 分析评论
   */
  async analyze(comment: Comment, config: AnalyzeConfig): Promise<AnalyzeResult> {
    const prompt = this.buildAnalyzePrompt(comment, config);

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await this.sendMessage(messages, '你是一个专业的社交媒体评论分析师。请根据用户的要求分析评论，并以JSON格式返回结果。');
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

    const messages: ClaudeMessage[] = [
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await this.sendMessage(messages, '你是一个友好的社交媒体运营助手。请根据评论内容生成合适的回复。');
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
      // 发送一个最小请求来测试连接
      const response = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          model: this.config.model,
          max_tokens: 1,
          messages: [{ role: 'user', content: 'hi' }]
        })
      });

      const latency = Date.now() - startTime;

      if (response.ok || response.status === 400) {
        // 400可能是参数问题，但说明API Key有效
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
   * 发送消息
   */
  private async sendMessage(messages: ClaudeMessage[], systemPrompt: string): Promise<string> {
    const body = {
      model: this.config.model,
      max_tokens: this.config.params?.maxTokens ?? 1000,
      system: systemPrompt,
      messages
    };

    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API请求失败: ${response.status} ${error}`);
    }

    const data = await response.json() as ClaudeResponse;

    if (!data.content || data.content.length === 0) {
      throw new Error('API返回结果为空');
    }

    // 提取文本内容
    const textContent = data.content.find(c => c.type === 'text');
    if (!textContent) {
      throw new Error('API返回内容格式错误');
    }

    return textContent.text;
  }

  /**
   * 获取请求头
   */
  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.config.apiKey,
      'anthropic-version': '2023-06-01'
    };
  }
}