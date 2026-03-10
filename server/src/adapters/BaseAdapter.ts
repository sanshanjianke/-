// ============================================
// 平台适配器基类
// ============================================

import { Comment, Account, MonitoredContent } from '../types';

export interface AdapterConfig {
  accountId: string;
  cookies?: string;
  credentials?: Record<string, string>;
}

export interface FetchCommentsOptions {
  since?: Date;
  limit?: number;
  cursor?: string;
}

export interface FetchCommentsResult {
  comments: Comment[];
  hasMore: boolean;
  nextCursor?: string;
}

export interface ReplyResult {
  success: boolean;
  replyId?: string;
  message?: string;
}

export interface DeleteResult {
  success: boolean;
  message?: string;
}

export interface AccountValidationResult {
  valid: boolean;
  userName?: string;
  avatar?: string;
  message?: string;
}

/**
 * 平台适配器抽象基类
 * 所有平台适配器都需要继承此类并实现相应方法
 */
export abstract class BaseAdapter {
  protected config: AdapterConfig;
  protected platform: string;

  constructor(config: AdapterConfig, platform: string) {
    this.config = config;
    this.platform = platform;
  }

  /**
   * 验证账号有效性
   */
  abstract validateAccount(): Promise<AccountValidationResult>;

  /**
   * 获取评论列表
   */
  abstract fetchComments(
    content: MonitoredContent,
    options?: FetchCommentsOptions
  ): Promise<FetchCommentsResult>;

  /**
   * 发布回复
   */
  abstract postReply(
    comment: Comment,
    replyContent: string
  ): Promise<ReplyResult>;

  /**
   * 删除评论（仅主账号可用）
   */
  abstract deleteComment(comment: Comment): Promise<DeleteResult>;

  /**
   * 获取平台名称
   */
  getPlatform(): string {
    return this.platform;
  }

  /**
   * 检查是否需要登录
   */
  needsAuthentication(): boolean {
    return true;
  }

  /**
   * 获取平台支持的功能
   */
  getSupportedFeatures(): {
    fetchComments: boolean;
    postReply: boolean;
    deleteComment: boolean;
    likeComment: boolean;
    pinComment: boolean;
  } {
    return {
      fetchComments: true,
      postReply: true,
      deleteComment: false,
      likeComment: false,
      pinComment: false
    };
  }

  /**
   * 检查Cookie是否有效
   */
  async checkCookieValidity(): Promise<boolean> {
    const result = await this.validateAccount();
    return result.valid;
  }

  /**
   * 格式化评论数据
   */
  protected formatComment(data: {
    id: string;
    contentId: string;
    platformCommentId: string;
    userName: string;
    content: string;
    publishTime: Date | string;
    parentId?: string;
    likeCount?: number;
    replyCount?: number;
  }): Comment {
    return {
      id: data.id,
      contentId: data.contentId,
      platformCommentId: data.platformCommentId,
      userName: data.userName,
      content: data.content,
      publishTime: typeof data.publishTime === 'string'
        ? new Date(data.publishTime)
        : data.publishTime,
      status: 'pending',
      parentId: data.parentId,
      likeCount: data.likeCount || 0,
      replyCount: data.replyCount || 0,
      createdAt: new Date()
    };
  }

  /**
   * 日志记录
   */
  protected log(message: string, data?: any): void {
    console.log(`[${this.platform}] ${message}`, data || '');
  }

  /**
   * 错误处理
   */
  protected handleError(operation: string, error: unknown): Error {
    const message = error instanceof Error ? error.message : String(error);
    this.log(`${operation}失败: ${message}`);
    return new Error(`[${this.platform}] ${operation}失败: ${message}`);
  }

  /**
   * 延迟执行（用于防止频率限制）
   */
  protected async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 随机延迟（模拟人类行为）
   */
  protected async randomDelay(minMs: number, maxMs: number): Promise<void> {
    const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    return this.delay(delay);
  }
}