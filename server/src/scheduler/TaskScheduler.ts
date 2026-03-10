// ============================================
// 任务调度器
// ============================================

import logger from '../utils/logger';

export type TaskType = 'fetch_comments' | 'analyze_comments' | 'auto_reply' | 'cleanup';

export type TaskStatus = 'idle' | 'running' | 'paused' | 'error';

export interface TaskConfig {
  id: string;
  type: TaskType;
  interval: number; // 毫秒
  enabled: boolean;
  lastRun?: Date;
  nextRun?: Date;
  error?: string;
  metadata?: Record<string, any>;
}

export interface TaskResult {
  success: boolean;
  message?: string;
  data?: any;
  error?: string;
}

type TaskHandler = (config: TaskConfig) => Promise<TaskResult>;

/**
 * 任务调度器
 * 用于管理定时任务，如获取评论、分析评论等
 */
export class TaskScheduler {
  private tasks: Map<string, NodeJS.Timeout> = new Map();
  private taskConfigs: Map<string, TaskConfig> = new Map();
  private handlers: Map<TaskType, TaskHandler> = new Map();
  private status: TaskStatus = 'idle';

  constructor() {
    // 注册内置任务处理器
    this.registerHandler('fetch_comments', this.handleFetchComments.bind(this));
    this.registerHandler('analyze_comments', this.handleAnalyzeComments.bind(this));
    this.registerHandler('auto_reply', this.handleAutoReply.bind(this));
    this.registerHandler('cleanup', this.handleCleanup.bind(this));
  }

  /**
   * 注册任务处理器
   */
  registerHandler(type: TaskType, handler: TaskHandler): void {
    this.handlers.set(type, handler);
    logger.info(`任务处理器已注册: ${type}`);
  }

  /**
   * 添加任务
   */
  addTask(config: TaskConfig): void {
    if (this.tasks.has(config.id)) {
      throw new Error(`任务已存在: ${config.id}`);
    }

    this.taskConfigs.set(config.id, config);
    logger.info(`任务已添加: ${config.id}`, { type: config.type, interval: config.interval });

    if (config.enabled) {
      this.startTask(config.id);
    }
  }

  /**
   * 移除任务
   */
  removeTask(taskId: string): void {
    this.stopTask(taskId);
    this.taskConfigs.delete(taskId);
    logger.info(`任务已移除: ${taskId}`);
  }

  /**
   * 启动任务
   */
  startTask(taskId: string): void {
    const config = this.taskConfigs.get(taskId);
    if (!config) {
      throw new Error(`任务不存在: ${taskId}`);
    }

    if (this.tasks.has(taskId)) {
      logger.warn(`任务已在运行: ${taskId}`);
      return;
    }

    config.enabled = true;
    config.nextRun = new Date(Date.now() + config.interval);

    const timer = setInterval(async () => {
      await this.executeTask(taskId);
    }, config.interval);

    this.tasks.set(taskId, timer);
    logger.info(`任务已启动: ${taskId}`, { interval: config.interval });
  }

  /**
   * 停止任务
   */
  stopTask(taskId: string): void {
    const timer = this.tasks.get(taskId);
    if (timer) {
      clearInterval(timer);
      this.tasks.delete(taskId);
      logger.info(`任务已停止: ${taskId}`);
    }

    const config = this.taskConfigs.get(taskId);
    if (config) {
      config.enabled = false;
      config.nextRun = undefined;
    }
  }

  /**
   * 执行任务
   */
  private async executeTask(taskId: string): Promise<TaskResult> {
    const config = this.taskConfigs.get(taskId);
    if (!config) {
      return { success: false, error: `任务不存在: ${taskId}` };
    }

    const handler = this.handlers.get(config.type);
    if (!handler) {
      return { success: false, error: `未找到处理器: ${config.type}` };
    }

    logger.info(`开始执行任务: ${taskId}`, { type: config.type });
    config.lastRun = new Date();
    this.status = 'running';

    try {
      const result = await handler(config);
      config.nextRun = new Date(Date.now() + config.interval);
      config.error = undefined;
      this.status = 'idle';

      logger.info(`任务执行完成: ${taskId}`, { success: result.success });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      config.error = errorMessage;
      this.status = 'error';

      logger.error(`任务执行失败: ${taskId}`, { error: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  /**
   * 手动触发任务
   */
  async runTaskNow(taskId: string): Promise<TaskResult> {
    return this.executeTask(taskId);
  }

  /**
   * 获取任务状态
   */
  getTaskStatus(taskId: string): TaskConfig | undefined {
    return this.taskConfigs.get(taskId);
  }

  /**
   * 获取所有任务状态
   */
  getAllTasks(): TaskConfig[] {
    return Array.from(this.taskConfigs.values());
  }

  /**
   * 获取调度器状态
   */
  getSchedulerStatus(): TaskStatus {
    return this.status;
  }

  /**
   * 暂停所有任务
   */
  pauseAll(): void {
    this.tasks.forEach((timer, taskId) => {
      this.stopTask(taskId);
    });
    this.status = 'paused';
    logger.info('所有任务已暂停');
  }

  /**
   * 恢复所有任务
   */
  resumeAll(): void {
    this.taskConfigs.forEach((config, taskId) => {
      if (config.enabled) {
        this.startTask(taskId);
      }
    });
    this.status = 'idle';
    logger.info('所有任务已恢复');
  }

  /**
   * 停止所有任务
   */
  stopAll(): void {
    this.tasks.forEach((timer, taskId) => {
      this.stopTask(taskId);
    });
    this.status = 'idle';
    logger.info('所有任务已停止');
  }

  // ============================================
  // 内置任务处理器
  // ============================================

  /**
   * 获取评论处理器
   */
  private async handleFetchComments(config: TaskConfig): Promise<TaskResult> {
    // TODO: 实现获取评论逻辑
    logger.debug('执行获取评论任务', { config });
    return {
      success: true,
      message: '获取评论任务执行成功'
    };
  }

  /**
   * 分析评论处理器
   */
  private async handleAnalyzeComments(config: TaskConfig): Promise<TaskResult> {
    // TODO: 实现分析评论逻辑
    logger.debug('执行分析评论任务', { config });
    return {
      success: true,
      message: '分析评论任务执行成功'
    };
  }

  /**
   * 自动回复处理器
   */
  private async handleAutoReply(config: TaskConfig): Promise<TaskResult> {
    // TODO: 实现自动回复逻辑
    logger.debug('执行自动回复任务', { config });
    return {
      success: true,
      message: '自动回复任务执行成功'
    };
  }

  /**
   * 清理任务处理器
   */
  private async handleCleanup(config: TaskConfig): Promise<TaskResult> {
    // TODO: 实现清理逻辑
    logger.debug('执行清理任务', { config });
    return {
      success: true,
      message: '清理任务执行成功'
    };
  }
}

// 创建默认调度器实例
const scheduler = new TaskScheduler();

// 添加默认任务
scheduler.addTask({
  id: 'default_fetch_comments',
  type: 'fetch_comments',
  interval: 5 * 60 * 1000, // 5分钟
  enabled: false
});

scheduler.addTask({
  id: 'default_analyze_comments',
  type: 'analyze_comments',
  interval: 10 * 60 * 1000, // 10分钟
  enabled: false
});

scheduler.addTask({
  id: 'default_auto_reply',
  type: 'auto_reply',
  interval: 15 * 60 * 1000, // 15分钟
  enabled: false
});

scheduler.addTask({
  id: 'default_cleanup',
  type: 'cleanup',
  interval: 24 * 60 * 60 * 1000, // 24小时
  enabled: false
});

export default scheduler;