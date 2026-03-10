// ============================================
// 账号管理路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { AccountService, CreateAccountDTO, UpdateAccountDTO } from '../services/AccountService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const accountService = new AccountService();

/**
 * 获取账号列表
 * GET /api/accounts
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query as any;
      const platform = req.query.platform as string;
      const status = req.query.status as string;

      const result = accountService.getAll(page, pageSize, { platform, status });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取账号详情
 * GET /api/accounts/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const account = accountService.getById(id);

      if (!account) {
        throw new AppError(404, '账号不存在');
      }

      res.json(account);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 添加账号
 * POST /api/accounts
 */
router.post(
  '/',
  bodyValidator({
    platform: { required: true, type: 'string' },
    name: { required: true, type: 'string' },
    type: { required: true, type: 'string' },
    credentials: { required: true, type: 'object' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateAccountDTO = req.body;
      const account = accountService.create(data);

      res.status(201).json(account);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新账号
 * PUT /api/accounts/:id
 */
router.put(
  '/:id',
  bodyValidator({
    name: { required: false, type: 'string' },
    credentials: { required: false, type: 'object' },
    status: { required: false, type: 'string' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const data: UpdateAccountDTO = req.body;

      const account = accountService.update(id, data);

      if (!account) {
        throw new AppError(404, '账号不存在');
      }

      res.json(account);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除账号
 * DELETE /api/accounts/:id
 */
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const success = accountService.delete(id);

      if (!success) {
        throw new AppError(404, '账号不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 验证账号状态
 * POST /api/accounts/:id/verify
 */
router.post(
  '/:id/verify',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const account = accountService.getById(id);

      if (!account) {
        throw new AppError(404, '账号不存在');
      }

      // TODO: 实际验证账号逻辑需要平台适配器支持
      // 这里先返回模拟结果
      const verified = accountService.verify(id);

      res.json({
        success: verified,
        message: verified ? '账号验证成功' : '账号验证失败'
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;