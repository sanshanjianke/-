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
  platform: string;
  contentId: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: Date;
  parentId?: string;
  replyTo?: string;
  extra?: Record<string, any>;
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

// 数据传输对象
export interface CreateAccountDTO {
  platform: string;
  accountName: string;
  accountType: 'main' | 'sub';
  credentials: string;
}

export interface UpdateAccountDTO {
  accountName?: string;
  credentials?: string;
  status?: 'active' | 'inactive';
}

// 数据库模型
export interface User {
  id: string;
  name: string;
  email?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Account {
  id: string;
  userId: string;
  platform: string;
  accountName: string;
  accountType: 'main' | 'sub';
  credentials: string;
  status: 'active' | 'inactive';
  createdAt: Date;
}

export interface PlatformConfig {
  id: string;
  userId: string;
  platform: string;
  configJson: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MonitoredContent {
  id: string;
  accountId: string;
  platform: string;
  contentId: string;
  contentUrl?: string;
  contentTitle?: string;
  pollInterval: number;
  lastCheckAt?: Date;
  status: 'active' | 'inactive';
  createdAt: Date;
}

export interface CommentRecord {
  id: string;
  platform: string;
  contentId: string;
  commentId: string;
  userName?: string;
  content: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  riskLevel?: 'low' | 'medium' | 'high';
  categories?: string;
  status: 'pending' | 'processed' | 'ignored';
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
}

export interface ActionLog {
  id: string;
  commentId?: string;
  accountId?: string;
  actionType: string;
  actionDetail?: string;
  aiGenerated: boolean;
  userConfirmed?: boolean;
  createdAt: Date;
}

export interface AIConfig {
  id: string;
  userId: string;
  provider: string;
  apiKey?: string;
  baseUrl?: string;
  model: string;
  params?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Strategy {
  id: string;
  userId: string;
  name: string;
  isDefault: boolean;
  configJson: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhitelistItem {
  id: string;
  userId: string;
  platform: string;
  userIdentifier: string;
  note?: string;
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