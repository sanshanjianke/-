// ============================================
// 平台适配器工厂
// ============================================

import { BaseAdapter, AdapterConfig } from './BaseAdapter';
import { GitHubAdapter } from './GitHubAdapter';
import { DiscordAdapter } from './DiscordAdapter';
import { TiebaAdapter } from './TiebaAdapter';
import { ZhihuAdapter } from './ZhihuAdapter';
import { BilibiliAdapter } from './BilibiliAdapter';
import { CSDNAdapter } from './CSDNAdapter';

export type PlatformType = 'github' | 'discord' | 'tieba' | 'zhihu' | 'bilibili' | 'csdn';

/**
 * 创建平台适配器实例
 */
export function createAdapter(platform: PlatformType, config: AdapterConfig): BaseAdapter {
  switch (platform) {
    case 'github':
      return new GitHubAdapter(config);

    case 'discord':
      return new DiscordAdapter(config);

    case 'tieba':
      return new TiebaAdapter(config);

    case 'zhihu':
      return new ZhihuAdapter(config);

    case 'bilibili':
      return new BilibiliAdapter(config);

    case 'csdn':
      return new CSDNAdapter(config);

    default:
      throw new Error(`不支持的平台: ${platform}`);
  }
}

/**
 * 获取支持的平台列表
 */
export function getSupportedPlatforms(): Array<{
  type: PlatformType;
  name: string;
  description: string;
  implemented: boolean;
  hasOfficialAPI: boolean;
}> {
  return [
    {
      type: 'github',
      name: 'GitHub',
      description: 'GitHub Issues/PR评论',
      implemented: true,
      hasOfficialAPI: true
    },
    {
      type: 'discord',
      name: 'Discord',
      description: 'Discord频道消息',
      implemented: true,
      hasOfficialAPI: true
    },
    {
      type: 'tieba',
      name: '百度贴吧',
      description: '贴吧帖子评论',
      implemented: true,
      hasOfficialAPI: false
    },
    {
      type: 'zhihu',
      name: '知乎',
      description: '知乎回答/文章评论',
      implemented: true,
      hasOfficialAPI: false
    },
    {
      type: 'bilibili',
      name: 'B站',
      description: 'B站视频评论',
      implemented: true,
      hasOfficialAPI: false
    },
    {
      type: 'csdn',
      name: 'CSDN',
      description: 'CSDN博客评论',
      implemented: true,
      hasOfficialAPI: false
    }
  ];
}

/**
 * 获取平台显示名称
 */
export function getPlatformName(platform: PlatformType): string {
  const names: Record<PlatformType, string> = {
    github: 'GitHub',
    discord: 'Discord',
    tieba: '百度贴吧',
    zhihu: '知乎',
    bilibili: 'B站',
    csdn: 'CSDN'
  };
  return names[platform] || platform;
}