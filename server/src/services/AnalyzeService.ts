// ============================================
// 评论分析服务
// ============================================

import { BaseService } from './BaseService';
import { createAIProvider, AIProviderType } from '../ai';
import { AIProviderConfig } from '../ai/BaseAIProvider';
import aiConfigService from './AIConfigService';
import config from '../config';
import { decrypt } from '../utils/crypto';
import { Comment, AnalyzeResult, AnalyzeConfig, ReplyStyle } from '../types';
import logger from '../utils/logger';

export interface AnalysisOptions {
  enableSentiment?: boolean;
  enableRiskAssessment?: boolean;
  enableCategoryDetection?: boolean;
  customPrompt?: string;
}

export class AnalyzeService extends BaseService {
  /**
   * 分析单条评论
   */
  async analyzeComment(commentId: string, options: AnalysisOptions = {}): Promise<AnalyzeResult | null> {
    // 获取评论
    const comment = this.getOne<any>(
      'SELECT * FROM comments WHERE id = ?',
      [commentId]
    );
    if (!comment) {
      throw new Error('评论不存在');
    }

    // 获取活跃的AI配置
    const aiConfig = aiConfigService.getActive();
    if (!aiConfig) {
      throw new Error('没有可用的AI配置，请先配置AI服务');
    }

    // 获取解密后的API Key
    const apiKey = aiConfigService.getDecryptedApiKey(aiConfig.id);
    if (!apiKey) {
      throw new Error('API Key无效');
    }

    // 创建AI提供者
    const providerConfig: AIProviderConfig = {
      provider: aiConfig.provider,
      apiKey,
      baseUrl: aiConfig.baseUrl,
      model: aiConfig.model,
      params: aiConfig.config?.params
    };

    const provider = createAIProvider(
      aiConfig.provider as AIProviderType,
      providerConfig
    );

    // 构建分析配置
    const analyzeConfig: AnalyzeConfig = {
      enableSentiment: options.enableSentiment ?? true,
      enableRiskAssessment: options.enableRiskAssessment ?? true,
      enableCategoryDetection: options.enableCategoryDetection ?? true,
      customPrompt: options.customPrompt
    };

    // 映射评论数据
    const commentData: Comment = {
      id: comment.id,
      contentId: comment.content_id,
      platformCommentId: comment.platform_comment_id,
      userName: comment.user_name,
      content: comment.content,
      publishTime: new Date(comment.publish_time),
      status: comment.status,
      sentiment: comment.sentiment,
      riskLevel: comment.risk_level,
      categories: comment.categories ? JSON.parse(comment.categories) : [],
      createdAt: new Date(comment.created_at)
    };

    try {
      // 调用AI分析
      const result = await provider.analyze(commentData, analyzeConfig);

      // 更新评论的分析结果
      this.updateCommentAnalysis(commentId, result);

      logger.info(`评论分析完成: ${commentId}`, { result });
      return result;
    } catch (error) {
      logger.error(`评论分析失败: ${commentId}`, { error });
      throw error;
    }
  }

  /**
   * 批量分析评论
   */
  async analyzeBatch(commentIds: string[], options: AnalysisOptions = {}): Promise<{
    success: number;
    failed: number;
    results: Array<{ id: string; success: boolean; result?: AnalyzeResult; error?: string }>;
  }> {
    const results: Array<{ id: string; success: boolean; result?: AnalyzeResult; error?: string }> = [];
    let success = 0;
    let failed = 0;

    for (const id of commentIds) {
      try {
        const result = await this.analyzeComment(id, options);
        results.push({ id, success: true, result: result || undefined });
        success++;
      } catch (error) {
        results.push({
          id,
          success: false,
          error: error instanceof Error ? error.message : String(error)
        });
        failed++;
      }
    }

    return { success, failed, results };
  }

  /**
   * 生成回复建议
   */
  async generateReply(commentId: string, style: ReplyStyle): Promise<string> {
    // 获取评论
    const comment = this.getOne<any>(
      'SELECT * FROM comments WHERE id = ?',
      [commentId]
    );
    if (!comment) {
      throw new Error('评论不存在');
    }

    // 获取活跃的AI配置
    const aiConfig = aiConfigService.getActive();
    if (!aiConfig) {
      throw new Error('没有可用的AI配置，请先配置AI服务');
    }

    // 获取解密后的API Key
    const apiKey = aiConfigService.getDecryptedApiKey(aiConfig.id);
    if (!apiKey) {
      throw new Error('API Key无效');
    }

    // 创建AI提供者
    const providerConfig: AIProviderConfig = {
      provider: aiConfig.provider,
      apiKey,
      baseUrl: aiConfig.baseUrl,
      model: aiConfig.model,
      params: aiConfig.config?.params
    };

    const provider = createAIProvider(
      aiConfig.provider as AIProviderType,
      providerConfig
    );

    // 映射评论数据
    const commentData: Comment = {
      id: comment.id,
      contentId: comment.content_id,
      platformCommentId: comment.platform_comment_id,
      userName: comment.user_name,
      content: comment.content,
      publishTime: new Date(comment.publish_time),
      status: comment.status,
      sentiment: comment.sentiment,
      riskLevel: comment.risk_level,
      categories: comment.categories ? JSON.parse(comment.categories) : [],
      createdAt: new Date(comment.created_at)
    };

    try {
      const reply = await provider.generateReply(commentData, style);
      logger.info(`生成回复成功: ${commentId}`);
      return reply;
    } catch (error) {
      logger.error(`生成回复失败: ${commentId}`, { error });
      throw error;
    }
  }

  /**
   * 更新评论的分析结果
   */
  private updateCommentAnalysis(commentId: string, result: AnalyzeResult): void {
    this.runSql(`
      UPDATE comments SET
        sentiment = ?,
        risk_level = ?,
        categories = ?,
        analysis_result = ?,
        analyzed_at = datetime('now'),
        updated_at = datetime('now')
      WHERE id = ?
    `, [
      result.sentiment,
      result.riskLevel,
      JSON.stringify(result.categories),
      JSON.stringify(result),
      commentId
    ]);
  }

  /**
   * 获取待分析的评论
   */
  getPendingComments(limit: number = 50): any[] {
    return this.queryAll<any>(`
      SELECT * FROM comments
      WHERE analyzed_at IS NULL
      ORDER BY created_at DESC
      LIMIT ?
    `, [limit]);
  }

  /**
   * 获取高风险评论
   */
  getHighRiskComments(limit: number = 50): any[] {
    return this.queryAll<any>(`
      SELECT * FROM comments
      WHERE risk_level = 'high'
      ORDER BY created_at DESC
      LIMIT ?
    `, [limit]);
  }

  /**
   * 获取负面评论
   */
  getNegativeComments(limit: number = 50): any[] {
    return this.queryAll<any>(`
      SELECT * FROM comments
      WHERE sentiment = 'negative'
      ORDER BY created_at DESC
      LIMIT ?
    `, [limit]);
  }

  /**
   * 获取分析统计
   */
  getAnalysisStats(): {
    total: number;
    analyzed: number;
    pending: number;
    sentimentDistribution: Record<string, number>;
    riskDistribution: Record<string, number>;
  } {
    const total = this.getOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM comments'
    )?.count || 0;

    const analyzed = this.getOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM comments WHERE analyzed_at IS NOT NULL'
    )?.count || 0;

    const pending = total - analyzed;

    // 情感分布
    const sentimentRows = this.queryAll<{ sentiment: string; count: number }>(`
      SELECT sentiment, COUNT(*) as count
      FROM comments
      WHERE sentiment IS NOT NULL
      GROUP BY sentiment
    `);
    const sentimentDistribution: Record<string, number> = {};
    sentimentRows.forEach(row => {
      sentimentDistribution[row.sentiment] = row.count;
    });

    // 风险分布
    const riskRows = this.queryAll<{ risk_level: string; count: number }>(`
      SELECT risk_level, COUNT(*) as count
      FROM comments
      WHERE risk_level IS NOT NULL
      GROUP BY risk_level
    `);
    const riskDistribution: Record<string, number> = {};
    riskRows.forEach(row => {
      riskDistribution[row.risk_level] = row.count;
    });

    return {
      total,
      analyzed,
      pending,
      sentimentDistribution,
      riskDistribution
    };
  }
}

export default new AnalyzeService();