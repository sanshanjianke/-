// ============================================
// 评论管理路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { CommentService, CreateCommentDTO, UpdateCommentDTO } from '../services/CommentService';
import { ReplyService, CreateReplyDTO } from '../services/ReplyService';
import analyzeService from '../services/AnalyzeService';
import commentFetchService from '../services/CommentFetchService';
import analysisFlowService from '../services/AnalysisFlowService';
import replyConfirmService from '../services/ReplyConfirmService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const commentService = new CommentService();
const replyService = new ReplyService();

/**
 * 获取评论列表
 * GET /api/comments
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query as any;
      const contentId = req.query.contentId as string;
      const status = req.query.status as string;
      const sentiment = req.query.sentiment as string;
      const riskLevel = req.query.riskLevel as string;

      const result = commentService.getAll(page, pageSize, {
        contentId,
        status,
        sentiment,
        riskLevel
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取评论详情
 * GET /api/comments/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const comment = commentService.getById(id);

      if (!comment) {
        throw new AppError(404, '评论不存在');
      }

      // 获取关联的回复
      const replies = replyService.getByCommentId(id);

      res.json({ ...comment, replies });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 创建评论
 * POST /api/comments
 */
router.post(
  '/',
  bodyValidator({
    contentId: { required: true, type: 'string' },
    platform: { required: true, type: 'string' },
    externalId: { required: true, type: 'string' },
    content: { required: true, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateCommentDTO = req.body;
      const comment = commentService.create(data);

      res.status(201).json(comment);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 批量导入评论
 * POST /api/comments/batch
 */
router.post(
  '/batch',
  bodyValidator({
    comments: { required: true, type: 'array' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { comments } = req.body;
      const result = commentService.batchCreate(comments as CreateCommentDTO[]);

      res.status(201).json({
        success: true,
        count: result.length,
        comments: result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新评论
 * PUT /api/comments/:id
 */
router.put(
  '/:id',
  bodyValidator({
    status: { required: false, type: 'string' },
    sentiment: { required: false, type: 'string' },
    riskLevel: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const data: UpdateCommentDTO = req.body;

      const comment = commentService.update(id, data);

      if (!comment) {
        throw new AppError(404, '评论不存在');
      }

      res.json(comment);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除评论（本地记录）
 * DELETE /api/comments/:id
 */
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const success = commentService.delete(id);

      if (!success) {
        throw new AppError(404, '评论不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新评论分析结果
 * PUT /api/comments/:id/analysis
 */
router.put(
  '/:id/analysis',
  bodyValidator({
    sentiment: { required: false, type: 'string' },
    riskLevel: { required: false, type: 'string' },
    analysisResult: { required: false, type: 'object' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { sentiment, riskLevel, analysisResult } = req.body;

      const comment = commentService.updateAnalysis(id, {
        sentiment,
        riskLevel,
        analysisResult
      });

      if (!comment) {
        throw new AppError(404, '评论不存在');
      }

      res.json(comment);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取评论的回复列表
 * GET /api/comments/:id/replies
 */
router.get(
  '/:id/replies',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const comment = commentService.getById(id);

      if (!comment) {
        throw new AppError(404, '评论不存在');
      }

      const replies = replyService.getByCommentId(id);
      res.json(replies);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 创建回复草稿
 * POST /api/comments/:id/replies
 */
router.post(
  '/:id/replies',
  bodyValidator({
    accountId: { required: true, type: 'string' },
    content: { required: true, type: 'string' },
    style: { required: false, type: 'string' },
    aiGenerated: { required: false, type: 'boolean' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const comment = commentService.getById(id);

      if (!comment) {
        throw new AppError(404, '评论不存在');
      }

      const data: CreateReplyDTO = {
        commentId: id,
        ...req.body
      };

      const reply = replyService.create(data);
      res.status(201).json(reply);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新回复状态为待确认
 * POST /api/comments/:commentId/replies/:replyId/pending
 */
router.post(
  '/:commentId/replies/:replyId/pending',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { replyId } = req.params;
      const reply = replyService.update(replyId, { status: 'pending' });

      if (!reply) {
        throw new AppError(404, '回复不存在');
      }

      res.json(reply);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 发布回复
 * POST /api/comments/:commentId/replies/:replyId/publish
 */
router.post(
  '/:commentId/replies/:replyId/publish',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { commentId, replyId } = req.params;
      const comment = commentService.getById(commentId);

      if (!comment) {
        throw new AppError(404, '评论不存在');
      }

      const reply = replyService.getById(replyId);
      if (!reply) {
        throw new AppError(404, '回复不存在');
      }

      // TODO: 实际发布逻辑需要平台适配器支持

      const publishedReply = replyService.publish(replyId);
      res.json(publishedReply);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除回复
 * DELETE /api/comments/:commentId/replies/:replyId
 */
router.delete(
  '/:commentId/replies/:replyId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { replyId } = req.params;
      const success = replyService.delete(replyId);

      if (!success) {
        throw new AppError(404, '回复不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// 分析流程相关API
// ============================================

/**
 * 分析单条评论
 * POST /api/comments/:id/analyze
 */
router.post(
  '/:id/analyze',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await analyzeService.analyzeComment(id);

      res.json({
        success: true,
        result
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 批量分析评论
 * POST /api/comments/analyze-batch
 */
router.post(
  '/analyze-batch',
  bodyValidator({
    commentIds: { required: true, type: 'array' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { commentIds } = req.body;
      const result = await analyzeService.analyzeBatch(commentIds);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 生成回复草稿
 * POST /api/comments/:id/generate-reply
 */
router.post(
  '/:id/generate-reply',
  bodyValidator({
    tone: { required: false, type: 'string' },
    lengthLimit: { required: false, type: 'number' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const style = req.body;

      const draft = await replyConfirmService.generateReplyDraft(id, style);

      res.status(201).json(draft);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取待确认的回复列表
 * GET /api/comments/replies/pending
 */
router.get(
  '/replies/pending',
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
 * POST /api/replies/:id/confirm
 */
router.post(
  '/replies/:id/confirm',
  bodyValidator({
    content: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { content } = req.body;

      const result = await replyConfirmService.confirmAndPublish(id, content);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取处理统计
 * GET /api/comments/stats/processing
 */
router.get(
  '/stats/processing',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = analysisFlowService.getProcessingStats();
      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
);

export default router;