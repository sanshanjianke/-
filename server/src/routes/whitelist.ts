// ============================================
// 白名单路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { WhitelistService, CreateWhitelistDTO, UpdateWhitelistDTO } from '../services/WhitelistService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const whitelistService = new WhitelistService();

/**
 * 获取白名单列表
 * GET /api/whitelist
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query as any;
      const platform = req.query.platform as string;
      const type = req.query.type as string;

      const result = whitelistService.getAll(page, pageSize, { platform, type });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取白名单详情
 * GET /api/whitelist/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const item = whitelistService.getById(id);

      if (!item) {
        throw new AppError(404, '白名单项不存在');
      }

      res.json(item);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 添加白名单
 * POST /api/whitelist
 */
router.post(
  '/',
  bodyValidator({
    platform: { required: true, type: 'string' },
    type: { required: true, type: 'string' },
    identifier: { required: true, type: 'string' },
    name: { required: false, type: 'string' },
    reason: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateWhitelistDTO = req.body;

      // 检查是否已存在
      const existing = whitelistService.getByIdentifier(data.platform, data.type, data.identifier);
      if (existing) {
        throw new AppError(409, '该白名单项已存在');
      }

      const item = whitelistService.create(data);
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 批量添加白名单
 * POST /api/whitelist/batch
 */
router.post(
  '/batch',
  bodyValidator({
    items: { required: true, type: 'array' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { items } = req.body;
      const results: any[] = [];
      const errors: any[] = [];

      for (const item of items) {
        try {
          const existing = whitelistService.getByIdentifier(item.platform, item.type, item.identifier);
          if (existing) {
            errors.push({ item, error: '已存在' });
            continue;
          }
          const created = whitelistService.create(item);
          results.push(created);
        } catch (error) {
          errors.push({ item, error: String(error) });
        }
      }

      res.status(201).json({
        success: results.length,
        failed: errors.length,
        results,
        errors
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新白名单
 * PUT /api/whitelist/:id
 */
router.put(
  '/:id',
  bodyValidator({
    name: { required: false, type: 'string' },
    reason: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const data: UpdateWhitelistDTO = req.body;

      const item = whitelistService.update(id, data);

      if (!item) {
        throw new AppError(404, '白名单项不存在');
      }

      res.json(item);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除白名单
 * DELETE /api/whitelist/:id
 */
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const success = whitelistService.delete(id);

      if (!success) {
        throw new AppError(404, '白名单项不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 检查是否在白名单中
 * POST /api/whitelist/check
 */
router.post(
  '/check',
  bodyValidator({
    platform: { required: true, type: 'string' },
    type: { required: true, type: 'string' },
    identifier: { required: true, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { platform, type, identifier } = req.body;
      const item = whitelistService.getByIdentifier(platform, type, identifier);

      res.json({
        inWhitelist: !!item,
        item: item || null
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 导出白名单
 * GET /api/whitelist/export
 */
router.get(
  '/export',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const platform = req.query.platform as string;
      const items = whitelistService.getAll(1, 10000, { platform });

      res.json(items.data);
    } catch (error) {
      next(error);
    }
  }
);

export default router;