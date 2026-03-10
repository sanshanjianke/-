// ============================================
// 类型定义文件
// ============================================

// Cookie结构
export interface Cookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires?: number;
  httpOnly?: boolean;
  secure?: boolean;
}

// 账号状态
export interface AccountStatus {
  isOnline: boolean;
  lastCheckAt: Date;
  error?: string;
}

// 平台适配器接口
export interface BaseAdapter {
  platform: string;
  login(): Promise<boolean>;
  getComments(contentId: string, options?: FetchOptions): Promise<Comment[]>;
  postReply(commentId: string, content: string): Promise<boolean>;
  deleteComment(commentId: string): Promise<boolean>;
  blockUser(userId: string): Promise<boolean>;
  checkStatus(): Promise<AccountStatus>;
}

// 评论结构
export interface Comment {
  id: string;
  platform?: string;
  contentId: string;
  platformCommentId?: string;
  userId?: string;
  userName: string;
  content: string;
  publishTime?: Date;
  status?: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  riskLevel?: 'low' | 'medium' | 'high';
  categories?: string[];
  parentId?: string;
  replyTo?: string;
  likeCount?: number;
  replyCount?: number;
  extra?: Record<string, any>;
  createdAt: Date;
}

// 获取选项
export interface FetchOptions {
  since?: Date;
  limit?: number;
  offset?: number;
}

// 分析配置
export interface AnalyzeConfig {
  enableSentiment: boolean;
  enableRiskAssessment: boolean;
  enableCategoryDetection: boolean;
  customPrompt?: string;
}

// 回复风格
export interface ReplyStyle {
  tone: 'friendly' | 'professional' | 'humorous' | 'custom';
  customPrompt?: string;
  lengthLimit?: number;
  includeSignature?: boolean;
}

// AI服务接口
export interface AIProvider {
  provider: string;
  analyze(comment: Comment, config: AnalyzeConfig): Promise<AnalyzeResult>;
  generateReply(comment: Comment, style: ReplyStyle): Promise<string>;
  testConnection(): Promise<boolean>;
}

// 分析结果
export interface AnalyzeResult {
  sentiment: 'positive' | 'neutral' | 'negative';
  riskLevel: 'low' | 'medium' | 'high';
  categories: string[];
  confidence: number;
  suggestedReply?: string;
  suggestedAction?: 'reply' | 'delete' | 'block' | 'ignore';
}

// AI模型配置
export interface AIModelConfig {
  id: string;
  provider: string;
  apiKey: string;
  baseUrl?: string;
  model: string;
  params?: {
    temperature?: number;
    maxTokens?: number;
  };
  isActive: boolean;
}

// 定时任务
export interface Task {
  id: string;
  type: 'fetch_comments' | 'check_account' | 'cleanup_logs';
  contentId?: string;
  accountId?: string;
  interval: number;
  lastRunAt?: Date;
  nextRunAt: Date;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

// 数据库模型
export interface User {
  id: string;
  name: string;
  email?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface Account {
  id: string;
  userId?: string;
  platform: string;
  name: string;
  type?: 'main' | 'sub';
  status: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface Content {
  id: string;
  accountId: string;
  platform: string;
  type: string;
  url: string;
  title?: string;
  externalId?: string;
  strategyId?: string;
  status: string;
  lastSyncAt?: Date;
  createdAt: Date;
  updatedAt?: Date;
}

// 监控内容（用于适配器）
export interface MonitoredContent {
  id: string;
  accountId: string;
  platform: string;
  type: string;
  url: string;
  title?: string;
  externalId?: string;
  status: string;
  lastSyncAt?: Date;
}

export interface CommentRecord {
  id: string;
  contentId: string;
  platform: string;
  externalId: string;
  authorName?: string;
  authorId?: string;
  content: string;
  parentId?: string;
  sentiment?: string;
  riskLevel?: string;
  analysisResult?: any;
  status: string;
  createdAt: Date;
  fetchedAt: Date;
}

export interface Reply {
  id: string;
  commentId: string;
  accountId: string;
  content: string;
  style?: string;
  aiGenerated: boolean;
  status: 'draft' | 'pending' | 'published' | 'failed';
  publishedAt?: Date;
  createdAt: Date;
  updatedAt?: Date;
}

export interface Log {
  id: string;
  type: string;
  level: string;
  message: string;
  data?: any;
  accountId?: string;
  contentId?: string;
  createdAt: Date;
}

export interface AIConfig {
  id: string;
  userId?: string;
  name: string;
  provider: string;
  baseUrl?: string;
  model: string;
  config?: any;
  isActive: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export interface Strategy {
  id: string;
  userId?: string;
  name: string;
  type: string;
  description?: string;
  rules: any;
  isDefault: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export interface Whitelist {
  id: string;
  userId?: string;
  platform: string;
  type: string;
  identifier: string;
  name?: string;
  reason?: string;
  createdAt: Date;
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaginatedResponse<T> {
  list: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}