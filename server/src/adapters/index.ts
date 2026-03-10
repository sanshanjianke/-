// ============================================
// 平台适配器模块导出
// ============================================

export { BaseAdapter, AdapterConfig, FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
export { BasePuppeteerAdapter, PuppeteerAdapterConfig } from './BasePuppeteerAdapter';
export { createAdapter, getSupportedPlatforms, getPlatformName, PlatformType } from './AdapterFactory';
export { GitHubAdapter } from './GitHubAdapter';
export { DiscordAdapter } from './DiscordAdapter';
export { TiebaAdapter } from './TiebaAdapter';
export { ZhihuAdapter } from './ZhihuAdapter';
export { BilibiliAdapter } from './BilibiliAdapter';
export { CSDNAdapter } from './CSDNAdapter';