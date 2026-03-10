// ============================================
// 监控内容路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { ContentService, CreateContentDTO, UpdateContentDTO } from '../services/ContentService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const contentService = new ContentService();

/**
 * 获取监控内容列表
 * GET /api/contents
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query as any;
      const platform = req.query.platform as string;
      const status = req.query.status as string;
      const accountId = req.query.accountId as string;

      const result = contentService.getAll(page, pageSize, { platform, status, accountId });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取监控内容详情
 * GET /api/contents/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const content = contentService.getById(id);

      if (!content) {
        throw new AppError(404, '监控内容不存在');
      }

      res.json(content);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 添加监控内容
 * POST /api/contents
 */
router.post(
  '/',
  bodyValidator({
    platform: { required: true, type: 'string' },
    type: { required: true, type: 'string' },
    url: { required: true, type: 'string' },
    title: { required: false, type: 'string' },
    accountId: { required: true, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateContentDTO = req.body;
      const content = contentService.create(data);

      res.status(201).json(content);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新监控内容
 * PUT /api/contents/:id
 */
router.put(
  '/:id',
  bodyValidator({
    title: { required: false, type: 'string' },
    status: { required: false, type: 'string' },
    strategyId: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const data: UpdateContentDTO = req.body;

      const content = contentService.update(id, data);

      if (!content) {
        throw new AppError(404, '监控内容不存在');
      }

      res.json(content);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除监控内容
 * DELETE /api/contents/:id
 */
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const success = contentService.delete(id);

      if (!success) {
        throw new AppError(404, '监控内容不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 启用监控
 * POST /api/contents/:id/enable
 */
router.post(
  '/:id/enable',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const content = contentService.updateStatus(id, 'active');

      if (!content) {
        throw new AppError(404, '监控内容不存在');
      }

      res.json(content);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 停用监控
 * POST /api/contents/:id/disable
 */
router.post(
  '/:id/disable',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const content = contentService.updateStatus(id, 'inactive');

      if (!content) {
        throw new AppError(404, '监控内容不存在');
      }

      res.json(content);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 手动刷新内容
 * POST /api/contents/:id/refresh
 */
router.post(
  '/:id/refresh',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const content = contentService.updateLastSync(id);

      if (!content) {
        throw new AppError(404, '监控内容不存在');
      }

      // TODO: 触发实际的内容抓取任务

      res.json({
        success: true,
        message: '刷新任务已提交',
        content
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;