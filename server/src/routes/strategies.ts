// ============================================
// 策略配置路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { StrategyService, CreateStrategyDTO, UpdateStrategyDTO } from '../services/StrategyService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const strategyService = new StrategyService();

/**
 * 获取策略列表
 * GET /api/strategies
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query as any;
      const type = req.query.type as string;
      const isDefault = req.query.isDefault as string;

      const result = strategyService.getAll(page, pageSize, {
        type,
        isDefault: isDefault === 'true' ? true : isDefault === 'false' ? false : undefined
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取策略详情
 * GET /api/strategies/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const strategy = strategyService.getById(id);

      if (!strategy) {
        throw new AppError(404, '策略不存在');
      }

      res.json(strategy);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 添加策略
 * POST /api/strategies
 */
router.post(
  '/',
  bodyValidator({
    name: { required: true, type: 'string' },
    type: { required: true, type: 'string' },
    rules: { required: true, type: 'object' },
    description: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateStrategyDTO = req.body;
      const strategy = strategyService.create(data);

      res.status(201).json(strategy);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新策略
 * PUT /api/strategies/:id
 */
router.put(
  '/:id',
  bodyValidator({
    name: { required: false, type: 'string' },
    rules: { required: false, type: 'object' },
    description: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const data: UpdateStrategyDTO = req.body;

      const strategy = strategyService.update(id, data);

      if (!strategy) {
        throw new AppError(404, '策略不存在');
      }

      res.json(strategy);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除策略
 * DELETE /api/strategies/:id
 */
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const success = strategyService.delete(id);

      if (!success) {
        throw new AppError(404, '策略不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 设置为默认策略
 * POST /api/strategies/:id/default
 */
router.post(
  '/:id/default',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const strategy = strategyService.setDefault(id);

      if (!strategy) {
        throw new AppError(404, '策略不存在');
      }

      res.json(strategy);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取默认策略
 * GET /api/strategies/default/:type
 */
router.get(
  '/default/:type',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { type } = req.params;
      const strategy = strategyService.getDefault(type);

      if (!strategy) {
        throw new AppError(404, '该类型暂无默认策略');
      }

      res.json(strategy);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 复制策略
 * POST /api/strategies/:id/copy
 */
router.post(
  '/:id/copy',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { name } = req.body;

      const strategy = strategyService.getById(id);
      if (!strategy) {
        throw new AppError(404, '策略不存在');
      }

      const newStrategy = strategyService.create({
        name: name || `${strategy.name} (副本)`,
        type: strategy.type,
        rules: strategy.rules,
        description: strategy.description
      });

      res.status(201).json(newStrategy);
    } catch (error) {
      next(error);
    }
  }
);

export default router;