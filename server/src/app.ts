// ============================================
// 应用入口
// ============================================

import express, { Express, Request, Response, NextFunction } from 'express';
import * as path from 'path';
import config from './config';
import { initDatabase, closeDatabase } from './database';
import { ensureDefaultUser } from './database/initUser';
import logger from './utils/logger';
import { errorHandler } from './middleware/errorHandler';

// 导入路由
import accountsRouter from './routes/accounts';
import contentsRouter from './routes/contents';
import commentsRouter from './routes/comments';
import aiRouter from './routes/ai';
import strategiesRouter from './routes/strategies';
import whitelistRouter from './routes/whitelist';
import logsRouter from './routes/logs';
import analysisRouter from './routes/analysis';

// 创建Express应用
const app: Express = express();

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志
app.use((req: Request, res: Response, next: NextFunction) => {
  logger.http(`${req.method} ${req.path}`);
  next();
});

// API路由
app.use('/api/accounts', accountsRouter);
app.use('/api/contents', contentsRouter);
app.use('/api/comments', commentsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/strategies', strategiesRouter);
app.use('/api/whitelist', whitelistRouter);
app.use('/api/logs', logsRouter);
app.use('/api/analysis', analysisRouter);

// 健康检查
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString()
    }
  });
});

// 系统状态
app.get('/api/status', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      version: '1.0.0',
      uptime: process.uptime(),
      environment: config.nodeEnv
    }
  });
});

// 静态文件服务（前端构建产物）
const clientDistPath = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDistPath));

// SPA回退路由（非API请求）
app.get('*', (req: Request, res: Response, next: NextFunction) => {
  // 如果是API请求但没匹配到路由，交给下一个中间件处理
  if (req.path.startsWith('/api/')) {
    return next();
  }
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// 错误处理中间件
app.use(errorHandler);

// 404处理（API请求）
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Resource not found'
    }
  });
});

// 启动服务器
async function start() {
  try {
    // 初始化数据库
    await initDatabase();

    // 确保默认用户存在
    ensureDefaultUser();

    // 启动HTTP服务
    app.listen(config.port, () => {
      logger.info(`Server started on http://localhost:${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down...');
  closeDatabase();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down...');
  closeDatabase();
  process.exit(0);
});

export { app, start };