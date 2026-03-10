// ============================================
// 错误处理中间件
// ============================================

import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

// 应用错误类
export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(statusCode: number, message: string, code: string = 'APP_ERROR') {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

// 预定义错误
export const Errors = {
  INVALID_PARAMS: new AppError(400, '参数验证失败', 'INVALID_PARAMS'),
  NOT_FOUND: new AppError(404, '资源不存在', 'NOT_FOUND'),
  UNAUTHORIZED: new AppError(401, '未授权操作', 'UNAUTHORIZED'),
  ACCOUNT_NOT_FOUND: new AppError(404, '账号不存在', 'ACCOUNT_NOT_FOUND'),
  ACCOUNT_VERIFY_FAILED: new AppError(400, '账号验证失败', 'ACCOUNT_VERIFY_FAILED'),
  CONTENT_NOT_FOUND: new AppError(404, '监控内容不存在', 'CONTENT_NOT_FOUND'),
  COMMENT_NOT_FOUND: new AppError(404, '评论不存在', 'COMMENT_NOT_FOUND'),
  AI_CONFIG_NOT_FOUND: new AppError(404, 'AI配置不存在', 'AI_CONFIG_NOT_FOUND'),
  AI_CONNECTION_FAILED: new AppError(500, 'AI连接失败', 'AI_CONNECTION_FAILED'),
  PLATFORM_ERROR: new AppError(500, '平台操作失败', 'PLATFORM_ERROR'),
  PERMISSION_DENIED: new AppError(403, '权限不足', 'PERMISSION_DENIED'),
  INTERNAL_ERROR: new AppError(500, '服务器内部错误', 'INTERNAL_ERROR')
};

// 错误处理中间件
export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  logger.error(`Error: ${err.message}`);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message
      }
    });
  }

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: err.message
    }
  });
}

// 404处理
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: '资源不存在'
    }
  });
}