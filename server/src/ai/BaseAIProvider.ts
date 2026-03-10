// ============================================
// AI服务基类
// ============================================

import { Comment, AnalyzeResult, ReplyStyle, AnalyzeConfig } from '../types';

export interface AIProviderConfig {
  provider: string;
  apiKey: string;
  baseUrl?: string;
  model: string;
  params?: {
    temperature?: number;
    maxTokens?: number;
  };
}

export abstract class BaseAIProvider {
  protected config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
  }

  /**
   * 分析评论
   */
  abstract analyze(comment: Comment, config: AnalyzeConfig): Promise<AnalyzeResult>;

  /**
   * 生成回复
   */
  abstract generateReply(comment: Comment, style: ReplyStyle): Promise<string>;

  /**
   * 测试连接
   */
  abstract testConnection(): Promise<{ success: boolean; latency?: number; message?: string }>;

  /**
   * 构建分析提示词
   */
  protected buildAnalyzePrompt(comment: Comment, config: AnalyzeConfig): string {
    let prompt = `请分析以下评论：

评论者: ${comment.userName}
评论内容: ${comment.content}

请从以下维度进行分析：`;

    const tasks: string[] = [];

    if (config.enableSentiment) {
      tasks.push(`1. 情感分析: 判断评论的情感倾向（positive/neutral/negative）`);
    }

    if (config.enableRiskAssessment) {
      tasks.push(`2. 风险评估: 判断评论的风险等级（low/medium/high）`);
    }

    if (config.enableCategoryDetection) {
      tasks.push(`3. 分类检测: 判断评论属于哪些类别`);
    }

    prompt += tasks.join('\n');

    prompt += `

请以JSON格式返回分析结果：
{
  "sentiment": "positive|neutral|negative",
  "riskLevel": "low|medium|high",
  "categories": ["分类1", "分类2"],
  "confidence": 0.0-1.0,
  "suggestedAction": "reply|delete|block|ignore",
  "suggestedReply": "建议的回复内容"
}`;

    if (config.customPrompt) {
      prompt += `\n\n额外要求: ${config.customPrompt}`;
    }

    return prompt;
  }

  /**
   * 构建回复生成提示词
   */
  protected buildReplyPrompt(comment: Comment, style: ReplyStyle): string {
    const toneMap: Record<string, string> = {
      friendly: '友好亲切',
      professional: '专业正式',
      humorous: '幽默风趣',
      custom: style.customPrompt || '自然得体'
    };

    let prompt = `你是一个社交媒体运营助手，需要回复以下评论。

评论者: ${comment.userName}
评论内容: ${comment.content}

回复要求：
- 语调: ${toneMap[style.tone] || '自然得体'}
- 长度: ${style.lengthLimit ? `不超过${style.lengthLimit}字` : '适中'}
${style.includeSignature ? '- 包含签名' : ''}

请直接返回回复内容。`;

    if (style.customPrompt) {
      prompt += `\n\n额外要求: ${style.customPrompt}`;
    }

    return prompt;
  }

  /**
   * 解析AI返回的JSON
   */
  protected parseJsonResponse(text: string): any {
    try {
      return JSON.parse(text);
    } catch {
      // 尝试提取JSON块
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }

      // 尝试提取花括号内容
      const braceMatch = text.match(/\{[\s\S]*\}/);
      if (braceMatch) {
        return JSON.parse(braceMatch[0]);
      }

      throw new Error('无法解析AI返回的JSON');
    }
  }

  /**
   * 解析分析结果
   */
  protected parseAnalyzeResult(data: any): AnalyzeResult {
    return {
      sentiment: data.sentiment || 'neutral',
      riskLevel: data.riskLevel || 'low',
      categories: Array.isArray(data.categories) ? data.categories : [],
      confidence: typeof data.confidence === 'number' ? data.confidence : 0.5,
      suggestedReply: data.suggestedReply,
      suggestedAction: data.suggestedAction || 'reply'
    };
  }
}