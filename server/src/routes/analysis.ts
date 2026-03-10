// ============================================
// 分析流程路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import commentFetchService from '../services/CommentFetchService';
import analysisFlowService from '../services/AnalysisFlowService';
import replyConfirmService from '../services/ReplyConfirmService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator } from '../middleware/validator';

const router = Router();

/**
 * 获取指定内容的评论
 * POST /api/analysis/fetch/:contentId
 */
router.post(
  '/fetch/:contentId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { contentId } = req.params;
      const result = await commentFetchService.fetchCommentsForContent(contentId);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取所有活跃内容的评论
 * POST /api/analysis/fetch-all
 */
router.post(
  '/fetch-all',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await commentFetchService.fetchAllActiveContents();

      res.json({
        success: true,
        totalNew: result.total,
        processed: result.results.size
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 运行完整分析流程
 * POST /api/analysis/run
 */
router.post(
  '/run',
  bodyValidator({
    contentId: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { contentId } = req.body;
      const result = await analysisFlowService.runAnalysisFlow(contentId);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 分析待处理评论
 * POST /api/analysis/analyze-pending
 */
router.post(
  '/analyze-pending',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await analysisFlowService.analyzePendingComments();

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取处理统计
 * GET /api/analysis/stats
 */
router.get(
  '/stats',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = analysisFlowService.getProcessingStats();
      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 批量生成回复草稿
 * POST /api/analysis/generate-replies
 */
router.post(
  '/generate-replies',
  bodyValidator({
    commentIds: { required: true, type: 'array' },
    tone: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { commentIds, tone, lengthLimit } = req.body;
      const style = tone ? { tone, lengthLimit } : undefined;

      const result = await replyConfirmService.generateReplyDrafts(commentIds, style);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取待确认回复
 * GET /api/analysis/pending-replies
 */
router.get(
  '/pending-replies',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { limit = 50 } = req.query;
      const replies = replyConfirmService.getPendingReplies(Number(limit));

      res.json(replies);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 确认并发布回复
 * POST /api/analysis/confirm-reply/:replyId
 */
router.post(
  '/confirm-reply/:replyId',
  bodyValidator({
    content: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { replyId } = req.params;
      const { content } = req.body;

      const result = await replyConfirmService.confirmAndPublish(replyId, content);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 批准回复草稿
 * POST /api/analysis/approve-reply/:replyId
 */
router.post(
  '/approve-reply/:replyId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { replyId } = req.params;
      await replyConfirmService.approveDraft(replyId);

      res.json({ success: true, message: '回复已批准' });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 拒绝回复草稿
 * POST /api/analysis/reject-reply/:replyId
 */
router.post(
  '/reject-reply/:replyId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { replyId } = req.params;
      await replyConfirmService.rejectDraft(replyId);

      res.json({ success: true, message: '回复已拒绝' });
    } catch (error) {
      next(error);
    }
  }
);

export default router;