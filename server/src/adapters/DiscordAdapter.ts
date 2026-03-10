// ============================================
// Discord适配器
// 使用Discord REST API
// ============================================

import { BaseAdapter, AdapterConfig, FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';

interface DiscordMessage {
  id: string;
  channel_id: string;
  author: {
    id: string;
    username: string;
    avatar: string;
    discriminator: string;
  };
  content: string;
  timestamp: string;
  referenced_message?: DiscordMessage;
}

interface DiscordChannel {
  id: string;
  name: string;
  type: number;
  guild_id?: string;
}

export class DiscordAdapter extends BaseAdapter {
  private token: string;

  constructor(config: AdapterConfig) {
    super(config, 'discord');
    this.token = config.credentials?.token || config.cookies || '';
  }

  /**
   * 验证账号有效性
   */
  async validateAccount(): Promise<AccountValidationResult> {
    try {
      const response = await fetch('https://discord.com/api/v10/users/@me', {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        return {
          valid: false,
          message: `Discord API返回错误: ${response.status}`
        };
      }

      const user = await response.json() as { id: string; username: string; avatar: string; discriminator: string };
      return {
        valid: true,
        userName: `${user.username}#${user.discriminator}`,
        avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : undefined,
        message: '账号验证成功'
      };
    } catch (error) {
      return {
        valid: false,
        message: `验证失败: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * 获取评论列表（频道消息）
   */
  async fetchComments(
    content: MonitoredContent,
    options?: FetchCommentsOptions
  ): Promise<FetchCommentsResult> {
    const channelId = this.parseContentUrl(content.url);

    if (!channelId) {
      throw new Error('无效的Discord URL，格式应为: https://discord.com/channels/{guild_id}/{channel_id}');
    }

    try {
      const params = new URLSearchParams({
        limit: String(options?.limit || 50)
      });

      if (options?.cursor) {
        params.append('before', options.cursor);
      }

      const response = await fetch(
        `https://discord.com/api/v10/channels/${channelId}/messages?${params}`,
        {
          headers: this.getHeaders()
        }
      );

      if (!response.ok) {
        throw new Error(`获取消息失败: ${response.status}`);
      }

      const messages = await response.json() as DiscordMessage[];

      let filteredMessages = messages;
      if (options?.since) {
        const sinceTime = options.since.getTime();
        filteredMessages = messages.filter(m =>
          new Date(m.timestamp).getTime() > sinceTime
        );
      }

      // 使用最早的消息ID作为下一页游标
      const hasMore = messages.length === (options?.limit || 50);
      const nextCursor = hasMore && messages.length > 0 ? messages[messages.length - 1].id : undefined;

      return {
        comments: filteredMessages.map(m => this.mapMessage(m, content.id)),
        hasMore,
        nextCursor
      };
    } catch (error) {
      this.handleError('获取消息', error);
      throw error;
    }
  }

  /**
   * 发布回复
   */
  async postReply(comment: Comment, replyContent: string): Promise<ReplyResult> {
    return {
      success: false,
      message: '需要channel信息才能发布回复'
    };
  }

  /**
   * 发送消息到频道
   */
  async sendMessage(
    channelId: string,
    content: string,
    replyToMessageId?: string
  ): Promise<ReplyResult> {
    try {
      const body: any = { content };

      // 如果是回复消息
      if (replyToMessageId) {
        body.message_reference = {
          message_id: replyToMessageId
        };
      }

      const response = await fetch(
        `https://discord.com/api/v10/channels/${channelId}/messages`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(body)
        }
      );

      if (!response.ok) {
        const error = await response.text();
        return {
          success: false,
          message: `发送失败: ${response.status} ${error}`
        };
      }

      const result = await response.json() as { id: string };
      return {
        success: true,
        replyId: result.id,
        message: '消息发送成功'
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 删除评论（消息）
   */
  async deleteComment(comment: Comment): Promise<DeleteResult> {
    return {
      success: false,
      message: '需要channel信息才能删除消息'
    };
  }

  /**
   * 删除频道消息
   */
  async deleteMessage(channelId: string, messageId: string): Promise<DeleteResult> {
    try {
      const response = await fetch(
        `https://discord.com/api/v10/channels/${channelId}/messages/${messageId}`,
        {
          method: 'DELETE',
          headers: this.getHeaders()
        }
      );

      if (response.status === 204) {
        return { success: true, message: '消息已删除' };
      }

      const error = await response.text();
      return {
        success: false,
        message: `删除失败: ${response.status} ${error}`
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 获取频道信息
   */
  async getChannel(channelId: string): Promise<DiscordChannel | null> {
    try {
      const response = await fetch(
        `https://discord.com/api/v10/channels/${channelId}`,
        {
          headers: this.getHeaders()
        }
      );

      if (!response.ok) return null;
      return await response.json() as DiscordChannel;
    } catch {
      return null;
    }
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
      deleteComment: true,
      likeComment: false, // Discord没有点赞功能
      pinMessage: true // Discord可以置顶消息
    } as any;
  }

  /**
   * 获取请求头
   */
  private getHeaders(): Record<string, string> {
    return {
      'Authorization': `Bot ${this.token}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * 解析Discord URL
   */
  private parseContentUrl(url: string): string | null {
    // 支持格式: https://discord.com/channels/{guild_id}/{channel_id}
    const match = url.match(/discord\.com\/channels\/\d+\/(\d+)/);
    if (match) {
      return match[1]; // 返回channel_id
    }
    return null;
  }

  /**
   * 映射Discord消息到通用评论格式
   */
  private mapMessage(message: DiscordMessage, contentId: string): Comment {
    return this.formatComment({
      id: generateId(),
      contentId,
      platformCommentId: message.id,
      userName: message.author.username,
      content: message.content,
      publishTime: new Date(message.timestamp),
      parentId: message.referenced_message?.id
    });
  }
}