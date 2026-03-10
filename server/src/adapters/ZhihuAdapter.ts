// ============================================
// 知乎适配器
// ============================================

import { Page } from 'puppeteer';
import { BasePuppeteerAdapter, PuppeteerAdapterConfig } from './BasePuppeteerAdapter';
import { FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

/**
 * 知乎适配器
 * 支持问题回答评论和文章评论的抓取和回复
 */
export class ZhihuAdapter extends BasePuppeteerAdapter {
  constructor(config: PuppeteerAdapterConfig) {
    super(config, 'zhihu');
  }

  protected getCookieDomain(): string {
    return '.zhihu.com';
  }

  /**
   * 验证账号有效性
   */
  async validateAccount(): Promise<AccountValidationResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();
      await this.safeGoto(page, 'https://www.zhihu.com/');

      // 等待页面加载
      await this.waitForPageLoad(page, 2000);

      // 检查是否已登录
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.AppHeader-profile',
        '.GlobalSideBar-user',
        '[data-za-detail-view-path-module="UserItem"]'
      ]);

      if (!isLoggedIn) {
        return {
          valid: false,
          message: '未登录或Cookie已过期'
        };
      }

      // 获取用户名
      const userName = await this.extractText(page, '.AppHeader-profile img')
        .then(alt => alt)
        .catch(() => null);

      return {
        valid: true,
        userName: userName || undefined
      };
    } catch (error) {
      logger.error(`[${this.platform}] Account validation failed:`, error);
      return {
        valid: false,
        message: error instanceof Error ? error.message : '验证失败'
      };
    } finally {
      if (page) await page.close();
    }
  }

  /**
   * 获取评论列表
   */
  async fetchComments(
    content: MonitoredContent,
    options?: FetchCommentsOptions
  ): Promise<FetchCommentsResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();

      // 解析URL类型
      const contentType = this.detectContentType(content.url);
      const normalizedUrl = this.normalizeZhihuUrl(content.url, contentType);

      await this.safeGoto(page, normalizedUrl);
      await this.waitForPageLoad(page, 2000);

      // 检查登录状态
      const loginRequired = await this.checkLoginRequired(page, [
        '.SignFlow',
        '.Login-required'
      ]);

      if (loginRequired) {
        // 知乎可能需要登录才能看评论
        logger.warn(`[${this.platform}] Login may be required for comments`);
      }

      // 滚动加载评论
      await this.scrollPage(page, 8, 1500);

      // 点击展开更多评论
      await this.expandComments(page);

      // 解析评论
      const comments = await this.parseComments(page, content.id, contentType);

      // 过滤指定时间后的评论
      let filteredComments = comments;
      if (options?.since) {
        filteredComments = comments.filter(c =>
          c.publishTime && new Date(c.publishTime) >= options.since!
        );
      }

      logger.info(`[${this.platform}] Fetched ${filteredComments.length} comments from ${content.url}`);

      return {
        comments: filteredComments,
        hasMore: await this.hasMoreComments(page),
        nextCursor: undefined
      };
    } catch (error) {
      logger.error(`[${this.platform}] Fetch comments failed:`, error);
      throw this.handleError('获取评论', error);
    } finally {
      if (page) await page.close();
    }
  }

  /**
   * 检测内容类型
   */
  private detectContentType(url: string): 'question' | 'article' | 'column' {
    if (url.includes('question')) {
      return 'question';
    } else if (url.includes('zhuanlan')) {
      return 'article';
    } else if (url.includes('column')) {
      return 'column';
    }
    return 'question';
  }

  /**
   * 标准化知乎URL
   */
  private normalizeZhihuUrl(url: string, type: string): string {
    // 移除锚点和查询参数
    return url.split('?')[0].split('#')[0];
  }

  /**
   * 展开评论
   */
  private async expandComments(page: Page): Promise<void> {
    try {
      // 点击"查看更多评论"按钮
      const expandButtons = await page.$$('.CommentsV2-expandButton, .CommentItem-expandButton');
      for (const btn of expandButtons) {
        try {
          await btn.click();
          await this.delay(500);
        } catch {
          continue;
        }
      }
    } catch {
      // 忽略错误
    }
  }

  /**
   * 解析评论列表
   */
  private async parseComments(
    page: Page,
    contentId: string,
    contentType: 'question' | 'article' | 'column'
  ): Promise<Comment[]> {
    const comments: Comment[] = [];

    try {
      // 知乎评论选择器
      const commentSelector = '.CommentItem, .Comment';

      const commentElements = await page.$$(commentSelector);

      for (const element of commentElements) {
        try {
          // 提取评论ID
          const commentId = await element.evaluate(el => {
            // 从data-id属性或从链接中提取
            return el.getAttribute('data-id') ||
                   el.id?.replace('comment-', '') ||
                   Math.random().toString(36).substr(2, 9);
          });

          // 提取评论内容
          const contentEl = await element.$('.CommentItem-content, .Comment-content, .RichText');
          const content = contentEl
            ? await element.evaluate(el => el.textContent?.trim() || '', contentEl)
            : '';

          if (!content || content.length < 2) continue;

          // 提取用户名
          const userName = await element.$eval('.UserLink-link, .AuthorInfo-name', el =>
            el.textContent?.trim() || '知乎用户'
          ).catch(() => '知乎用户');

          // 提取时间
          const timeStr = await element.$eval('.CommentItem-time, .Comment-time', el =>
            el.textContent?.trim() || ''
          ).catch(() => '');

          const publishTime = this.parseZhihuTime(timeStr);

          // 提取点赞数
          const likeCount = await element.$eval('.VoteButton--up, .LikeButton', el => {
            const text = el.textContent?.trim() || '0';
            const match = text.match(/(\d+)/);
            return match ? parseInt(match[1]) : 0;
          }).catch(() => 0);

          comments.push(this.formatComment({
            id: generateId(),
            contentId,
            platformCommentId: commentId,
            userName,
            content,
            publishTime,
            likeCount
          }));

        } catch (e) {
          continue;
        }
      }
    } catch (error) {
      logger.error(`[${this.platform}] Parse comments failed:`, error);
    }

    return comments;
  }

  /**
   * 解析知乎时间格式
   */
  private parseZhihuTime(timeStr: string): Date {
    try {
      // 格式: "2024-01-15"
      const dateMatch = timeStr.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (dateMatch) {
        return new Date(
          parseInt(dateMatch[1]),
          parseInt(dateMatch[2]) - 1,
          parseInt(dateMatch[3])
        );
      }

      // 格式: "昨天 12:30"
      if (timeStr.includes('昨天')) {
        const hourMatch = timeStr.match(/(\d{1,2}):(\d{2})/);
        if (hourMatch) {
          const now = new Date();
          return new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() - 1,
            parseInt(hourMatch[1]),
            parseInt(hourMatch[2])
          );
        }
      }

      // 格式: "3 小时前"
      const hoursAgoMatch = timeStr.match(/(\d+)\s*小时前/);
      if (hoursAgoMatch) {
        const now = new Date();
        return new Date(now.getTime() - parseInt(hoursAgoMatch[1]) * 60 * 60 * 1000);
      }

      // 格式: "30 分钟前"
      const minutesAgoMatch = timeStr.match(/(\d+)\s*分钟前/);
      if (minutesAgoMatch) {
        const now = new Date();
        return new Date(now.getTime() - parseInt(minutesAgoMatch[1]) * 60 * 1000);
      }

      return new Date();
    } catch {
      return new Date();
    }
  }

  /**
   * 检查是否有更多评论
   */
  private async hasMoreComments(page: Page): Promise<boolean> {
    try {
      const moreButton = await page.$('.PaginationButton-next, [aria-label="下一页"]');
      return moreButton !== null;
    } catch {
      return false;
    }
  }

  /**
   * 发布回复
   */
  async postReply(comment: Comment, replyContent: string): Promise<ReplyResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();

      // 导航到评论所在页面
      await this.safeGoto(page, `https://www.zhihu.com/comment/${comment.platformCommentId}`);
      await this.waitForPageLoad(page);

      // 检查登录状态
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.AppHeader-profile',
        '.GlobalSideBar-user'
      ]);

      if (!isLoggedIn) {
        return {
          success: false,
          message: '未登录，无法回复'
        };
      }

      // 找到回复按钮
      const replyButton = await page.$('.CommentItem-actionButton:contains("回复"), .ReplyButton');
      if (!replyButton) {
        return {
          success: false,
          message: '未找到回复按钮'
        };
      }

      // 点击回复按钮
      await replyButton.click();
      await this.delay(500);

      // 输入回复内容
      const editor = await page.$('.Input-wrapper textarea, .PublicEditor textarea');
      if (!editor) {
        return {
          success: false,
          message: '未找到编辑器'
        };
      }

      await editor.focus();
      await page.keyboard.type(replyContent, { delay: 50 });

      // 点击提交
      const submitBtn = await page.$('.Button--primary:contains("发布"), .SubmitButton');
      if (submitBtn) {
        await submitBtn.click();
        await this.delay(2000);
      }

      return {
        success: true,
        message: '回复成功'
      };
    } catch (error) {
      logger.error(`[${this.platform}] Post reply failed:`, error);
      return {
        success: false,
        message: error instanceof Error ? error.message : '回复失败'
      };
    } finally {
      if (page) await page.close();
    }
  }

  /**
   * 删除评论
   */
  async deleteComment(comment: Comment): Promise<DeleteResult> {
    // 知乎不支持删除他人评论
    return {
      success: false,
      message: '知乎不支持删除他人评论'
    };
  }

  /**
   * 获取平台支持的功能
   */
  getSupportedFeatures() {
    return {
      fetchComments: true,
      postReply: true,
      deleteComment: false,
      likeComment: false,
      pinComment: false
    };
  }
}