// ============================================
// AI配置路由
// ============================================

import { Router, Request, Response, NextFunction } from 'express';
import { AIConfigService, CreateAIConfigDTO, UpdateAIConfigDTO } from '../services/AIConfigService';
import { AppError } from '../middleware/errorHandler';
import { bodyValidator, paginationParser } from '../middleware/validator';

const router = Router();
const aiConfigService = new AIConfigService();

/**
 * 获取AI配置列表
 * GET /api/ai
 */
router.get(
  '/',
  paginationParser,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query as any;
      const provider = req.query.provider as string;

      const result = aiConfigService.getAll(page, pageSize, { provider });
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取AI配置详情
 * GET /api/ai/:id
 */
router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const config = aiConfigService.getById(id);

      if (!config) {
        throw new AppError(404, 'AI配置不存在');
      }

      res.json(config);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 添加AI配置
 * POST /api/ai
 */
router.post(
  '/',
  bodyValidator({
    name: { required: true, type: 'string' },
    provider: { required: true, type: 'string' },
    model: { required: true, type: 'string' },
    apiKey: { required: true, type: 'string' },
    baseUrl: { required: false, type: 'string' },
    config: { required: false, type: 'object' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data: CreateAIConfigDTO = req.body;
      const config = aiConfigService.create(data);

      res.status(201).json(config);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 更新AI配置
 * PUT /api/ai/:id
 */
router.put(
  '/:id',
  bodyValidator({
    name: { required: false, type: 'string' },
    model: { required: false, type: 'string' },
    apiKey: { required: false, type: 'string' },
    baseUrl: { required: false, type: 'string' },
    config: { required: false, type: 'object' },
    isActive: { required: false, type: 'boolean' }
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const data: UpdateAIConfigDTO = req.body;

      const config = aiConfigService.update(id, data);

      if (!config) {
        throw new AppError(404, 'AI配置不存在');
      }

      res.json(config);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 删除AI配置
 * DELETE /api/ai/:id
 */
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const success = aiConfigService.delete(id);

      if (!success) {
        throw new AppError(404, 'AI配置不存在');
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 测试AI配置
 * POST /api/ai/:id/test
 */
router.post(
  '/:id/test',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const config = aiConfigService.getById(id);

      if (!config) {
        throw new AppError(404, 'AI配置不存在');
      }

      // TODO: 实际测试逻辑需要AI Provider支持
      // 这里先返回模拟结果
      const testResult = await aiConfigService.testConnection(id);

      res.json({
        success: testResult.success,
        message: testResult.message,
        latency: testResult.latency
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * 获取可用的AI模型列表
 * GET /api/ai/providers/models
 */
router.get(
  '/providers/models',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // 返回支持的AI提供商和模型
      const providers = [
        {
          provider: 'openai',
          name: 'OpenAI',
          baseUrl: 'https://api.openai.com/v1',
          models: [
            { id: 'gpt-4o', name: 'GPT-4o' },
            { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
            { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
            { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
          ]
        },
        {
          provider: 'openai-compatible',
          name: 'OpenAI兼容 (中转/自定义)',
          baseUrl: '', // 用户自定义
          models: [], // 用户自定义模型名称
          description: '支持所有OpenAI兼容API，如各类中转服务、本地部署等'
        },
        {
          provider: 'claude',
          name: 'Claude (Anthropic)',
          baseUrl: 'https://api.anthropic.com/v1',
          models: [
            { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
            { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' },
            { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' }
          ]
        },
        {
          provider: 'deepseek',
          name: 'DeepSeek',
          baseUrl: 'https://api.deepseek.com/v1',
          models: [
            { id: 'deepseek-chat', name: 'DeepSeek Chat' },
            { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' }
          ]
        },
        {
          provider: 'qwen',
          name: '通义千问',
          baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
          models: [
            { id: 'qwen-turbo', name: '通义千问-Turbo' },
            { id: 'qwen-plus', name: '通义千问-Plus' },
            { id: 'qwen-max', name: '通义千问-Max' }
          ]
        },
        {
          provider: 'google',
          name: 'Google AI',
          baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
          models: [
            { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
            { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' }
          ]
        },
        {
          provider: 'ollama',
          name: 'Ollama (本地)',
          baseUrl: 'http://localhost:11434/v1',
          models: [] // 需要动态获取
        }
      ];

      res.json(providers);
    } catch (error) {
      next(error);
    }
  }
);

export default router;