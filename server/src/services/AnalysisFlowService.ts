// ============================================
// 分析流程服务
// 整合评论获取、AI分析、结果存储
// ============================================

import { BaseService } from './BaseService';
import analyzeService from './AnalyzeService';
import commentFetchService from './CommentFetchService';
import logger from '../utils/logger';

export interface AnalysisFlowResult {
  fetched: number;
  analyzed: number;
  errors: string[];
}

export class AnalysisFlowService extends BaseService {
  /**
   * 执行完整的分析流程
   * 1. 获取新评论
   * 2. 分析评论
   * 3. 存储结果
   */
  async runAnalysisFlow(contentId?: string): Promise<AnalysisFlowResult> {
    const result: AnalysisFlowResult = {
      fetched: 0,
      analyzed: 0,
      errors: []
    };

    try {
      // 步骤1: 获取评论
      if (contentId) {
        const fetchResult = await commentFetchService.fetchCommentsForContent(contentId);
        result.fetched = fetchResult.new;
        result.errors.push(...fetchResult.errors);
      } else {
        const fetchResult = await commentFetchService.fetchAllActiveContents();
        result.fetched = fetchResult.total;
      }

      logger.info(`评论获取完成: ${result.fetched} 条新评论`);

      // 步骤2: 分析待处理的评论
      const analyzeResult = await this.analyzePendingComments();
      result.analyzed = analyzeResult.analyzed;
      result.errors.push(...analyzeResult.errors);

      logger.info(`评论分析完成: ${result.analyzed} 条已分析`);

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.errors.push(`分析流程失败: ${errorMsg}`);
      logger.error('分析流程失败', { error: errorMsg });
    }

    return result;
  }

  /**
   * 分析所有待处理的评论
   */
  async analyzePendingComments(): Promise<{ analyzed: number; errors: string[] }> {
    const result = { analyzed: 0, errors: [] as string[] };

    // 获取未分析的评论
    const pendingComments = this.queryAll<any>(
      'SELECT id FROM comments WHERE analyzed_at IS NULL ORDER BY created_at DESC LIMIT 50'
    );

    for (const comment of pendingComments) {
      try {
        await analyzeService.analyzeComment(comment.id);
        result.analyzed++;

        // 添加延迟，避免API调用过快
        await this.delay(500);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        result.errors.push(`分析评论失败: ${comment.id} - ${errorMsg}`);
      }
    }

    return result;
  }

  /**
   * 分析指定内容的评论
   */
  async analyzeCommentsForContent(contentId: string): Promise<{ analyzed: number; errors: string[] }> {
    const result = { analyzed: 0, errors: [] as string[] };

    const comments = this.queryAll<any>(
      'SELECT id FROM comments WHERE content_id = ? AND analyzed_at IS NULL',
      [contentId]
    );

    for (const comment of comments) {
      try {
        await analyzeService.analyzeComment(comment.id);
        result.analyzed++;
        await this.delay(500);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        result.errors.push(`分析评论失败: ${comment.id}`);
      }
    }

    return result;
  }

  /**
   * 获取需要处理的评论统计
   */
  getProcessingStats(): {
    pendingAnalysis: number;
    pendingReply: number;
    highRisk: number;
    negative: number;
  } {
    const pendingAnalysis = this.getOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM comments WHERE analyzed_at IS NULL'
    )?.count || 0;

    const pendingReply = this.getOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM comments WHERE suggested_action = \'reply\' AND replied_at IS NULL'
    )?.count || 0;

    const highRisk = this.getOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM comments WHERE risk_level = \'high\''
    )?.count || 0;

    const negative = this.getOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM comments WHERE sentiment = \'negative\''
    )?.count || 0;

    return { pendingAnalysis, pendingReply, highRisk, negative };
  }

  /**
   * 延迟
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default new AnalysisFlowService();