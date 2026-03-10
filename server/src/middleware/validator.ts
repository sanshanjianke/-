// ============================================
// 验证中间件
// ============================================

import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

// 字段验证配置
interface FieldConfig {
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'object' | 'array';
}

// 请求体验证中间件工厂
export function bodyValidator(fields: Record<string, FieldConfig>) {
  return (req: Request, res: Response, next: NextFunction) => {
    for (const [fieldName, config] of Object.entries(fields)) {
      const value = req.body[fieldName];

      if (config.required && (value === undefined || value === null)) {
        return next(new AppError(400, `${fieldName} 是必填字段`));
      }

      if (value !== undefined && value !== null && config.type) {
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== config.type) {
          return next(new AppError(400, `${fieldName} 类型必须是 ${config.type}`));
        }
      }
    }
    next();
  };
}

// 分页参数解析中间件
export function paginationParser(req: Request, res: Response, next: NextFunction) {
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = Math.min(parseInt(req.query.pageSize as string) || 20, 100);

  req.query.page = page.toString();
  req.query.pageSize = pageSize.toString();

  next();
}

// 验证函数类型
type Validator = (body: any) => { valid: boolean; message?: string };

// 验证中间件工厂
export function validateBody(validator: Validator) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = validator(req.body);
    if (!result.valid) {
      return next(new AppError(400, result.message || '参数验证失败'));
    }
    next();
  };
}

// 账号验证
export const validateAccount = validateBody((body) => {
  if (!body.platform || typeof body.platform !== 'string') {
    return { valid: false, message: '平台(platform)不能为空' };
  }
  if (!body.accountName || typeof body.accountName !== 'string') {
    return { valid: false, message: '账号名称(accountName)不能为空' };
  }
  if (!body.accountType || !['main', 'sub'].includes(body.accountType)) {
    return { valid: false, message: '账号类型(accountType)必须是main或sub' };
  }
  if (!body.credentials || typeof body.credentials !== 'string') {
    return { valid: false, message: '凭证(credentials)不能为空' };
  }
  return { valid: true };
});

// 监控内容验证
export const validateContent = validateBody((body) => {
  if (!body.accountId || typeof body.accountId !== 'string') {
    return { valid: false, message: '账号ID(accountId)不能为空' };
  }
  if (!body.platform || typeof body.platform !== 'string') {
    return { valid: false, message: '平台(platform)不能为空' };
  }
  if (!body.contentId || typeof body.contentId !== 'string') {
    return { valid: false, message: '内容ID(contentId)不能为空' };
  }
  return { valid: true };
});

// AI配置验证
export const validateAIConfig = validateBody((body) => {
  if (!body.provider || typeof body.provider !== 'string') {
    return { valid: false, message: '提供商(provider)不能为空' };
  }
  if (!body.model || typeof body.model !== 'string') {
    return { valid: false, message: '模型(model)不能为空' };
  }
  return { valid: true };
});

// 策略验证
export const validateStrategy = validateBody((body) => {
  if (!body.name || typeof body.name !== 'string') {
    return { valid: false, message: '策略名称(name)不能为空' };
  }
  if (!body.configJson || typeof body.configJson !== 'string') {
    return { valid: false, message: '策略配置(configJson)不能为空' };
  }
  return { valid: true };
});

// 白名单验证
export const validateWhitelist = validateBody((body) => {
  if (!body.platform || typeof body.platform !== 'string') {
    return { valid: false, message: '平台(platform)不能为空' };
  }
  if (!body.userIdentifier || typeof body.userIdentifier !== 'string') {
    return { valid: false, message: '用户标识(userIdentifier)不能为空' };
  }
  return { valid: true };
});

// 回复验证
export const validateReply = validateBody((body) => {
  if (!body.content || typeof body.content !== 'string') {
    return { valid: false, message: '回复内容(content)不能为空' };
  }
  if (body.content.length > 1000) {
    return { valid: false, message: '回复内容不能超过1000字符' };
  }
  return { valid: true };
});