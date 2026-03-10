// ============================================
// 日志路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { LogService, CreateLogDTO } from '../services/LogService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const logService = new LogService();

/**
 * 获取日志列表
 * GET /api/logs
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 50 } = req.query as any;
      const level = req.query.level as string;
      const type = req.query.type as string;
      const accountId = req.query.accountId as string;
      const contentId = req.query.contentId as string;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const result = logService.getAll(page, pageSize, {
        level,
        type,
        accountId,
        contentId,
        startDate,
        endDate
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取日志详情
 * GET /api/logs/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const log = logService.getById(id);

      if (!log) {
        throw new AppError(404, '日志不存在');
      }

      res.json(log);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 创建日志
 * POST /api/logs
 */
router.post(
  '/',
  bodyValidator({
    type: { required: true, type: 'string' },
    level: { required: true, type: 'string' },
    message: { required: true, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateLogDTO = req.body;
      const log = logService.create(data);

      res.status(201).json(log);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取日志统计
 * GET /api/logs/stats/overview
 */
router.get(
  '/stats/overview',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const stats = logService.getStats(days);

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取日志统计（按类型分组）
 * GET /api/logs/stats/by-type
 */
router.get(
  '/stats/by-type',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const stats = logService.getStatsByType(days);

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取日志统计（按级别分组）
 * GET /api/logs/stats/by-level
 */
router.get(
  '/stats/by-level',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const stats = logService.getStatsByLevel(days);

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 清理旧日志
 * DELETE /api/logs/cleanup
 */
router.delete(
  '/cleanup',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const deleted = logService.cleanup(days);

      res.json({
        success: true,
        deletedCount: deleted,
        message: `已删除 ${days} 天前的 ${deleted} 条日志`
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 批量删除日志
 * DELETE /api/logs/batch
 */
router.delete(
  '/batch',
  bodyValidator({
    ids: { required: true, type: 'array' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ids } = req.body;
      let deleted = 0;

      for (const id of ids) {
        if (logService.delete(id)) {
          deleted++;
        }
      }

      res.json({
        success: true,
        deletedCount: deleted,
        message: `已删除 ${deleted} 条日志`
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;