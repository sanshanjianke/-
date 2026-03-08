// ============================================
// 应用入口
// ============================================

import express, { Express, Request, Response, NextFunction } from 'express';
import * as path from 'path';
import config from './config';
import { initDatabase, closeDatabase } from './database';
import { ensureDefaultUser } from './database/initUser';
import logger from './utils/logger';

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

// API路由（后续添加）
// app.use('/api/accounts', accountsRouter);
// app.use('/api/contents', contentsRouter);
// app.use('/api/comments', commentsRouter);
// app.use('/api/ai', aiRouter);
// app.use('/api/strategies', strategiesRouter);
// app.use('/api/whitelist', whitelistRouter);
// app.use('/api/logs', logsRouter);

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

// SPA回退路由
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// 错误处理
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error(`Error: ${err.message}`, { stack: err.stack });
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: err.message
    }
  });
});

// 404处理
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
function start() {
  // 初始化数据库
  initDatabase();

  // 确保默认用户存在
  ensureDefaultUser();

  // 启动HTTP服务
  app.listen(config.port, () => {
    logger.info(`Server started on http://localhost:${config.port}`);
    logger.info(`Environment: ${config.nodeEnv}`);
  });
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