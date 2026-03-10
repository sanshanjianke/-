// ============================================
// CSDN适配器
// ============================================

import { Page } from 'puppeteer';
import { BasePuppeteerAdapter, PuppeteerAdapterConfig } from './BasePuppeteerAdapter';
import { FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

/**
 * CSDN适配器
 * 支持博客文章评论的抓取和回复
 */
export class CSDNAdapter extends BasePuppeteerAdapter {
  constructor(config: PuppeteerAdapterConfig) {
    super(config, 'csdn');
  }

  protected getCookieDomain(): string {
    return '.csdn.net';
  }

  /**
   * 验证账号有效性
   */
  async validateAccount(): Promise<AccountValidationResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();
      await this.safeGoto(page, 'https://www.csdn.net/');

      // 等待页面加载
      await this.waitForPageLoad(page, 2000);

      // 检查是否已登录
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.user-profile',
        '.nav-login',
        '.csdn-toolbar-default-user'
      ]);

      if (!isLoggedIn) {
        return {
          valid: false,
          message: '未登录或Cookie已过期'
        };
      }

      // 获取用户名
      const userName = await this.extractText(page, '.user-profile .name')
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

      // 标准化URL
      const articleUrl = this.normalizeCsdnUrl(content.url);
      await this.safeGoto(page, articleUrl);
      await this.waitForPageLoad(page, 3000);

      // 检查文章是否存在
      const articleError = await page.$('.error-page');
      if (articleError) {
        throw new Error('文章不存在或已删除');
      }

      // 等待评论区加载
      await page.waitForSelector('.comment-box, .comment-list', { timeout: 10000 }).catch(() => {});

      // 滚动加载评论
      await this.scrollPage(page, 8, 1500);

      // 解析评论
      const comments = await this.parseComments(page, content.id);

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
   * 标准化CSDN URL
   */
  private normalizeCsdnUrl(url: string): string {
    // 移除查询参数和锚点
    return url.split('?')[0].split('#')[0];
  }

  /**
   * 解析评论列表
   */
  private async parseComments(page: Page, contentId: string): Promise<Comment[]> {
    const comments: Comment[] = [];

    try {
      // CSDN评论选择器
      const commentSelector = '.comment-item, .comment';

      const commentElements = await page.$$(commentSelector);

      for (const element of commentElements) {
        try {
          // 提取评论ID
          const commentId = await element.evaluate(el => {
            return el.getAttribute('data-id') ||
                   el.getAttribute('id')?.replace('comment-', '') ||
                   Math.random().toString(36).substr(2, 9);
          });

          // 提取评论内容
          const contentEl = await element.$('.comment-content, .comment-body, p');
          const content = contentEl
            ? await page.evaluate(el => el.textContent?.trim() || '', contentEl)
            : '';

          if (!content || content.length < 2) continue;

          // 提取用户名
          const userName = await element.$eval('.user-name, .comment-username, a.username', el =>
            el.textContent?.trim() || 'CSDN用户'
          ).catch(() => 'CSDN用户');

          // 提取时间
          const timeStr = await element.$eval('.comment-time, .time, .date', el =>
            el.textContent?.trim() || ''
          ).catch(() => '');

          const publishTime = this.parseCsdnTime(timeStr);

          // 提取点赞数
          const likeCount = await element.$eval('.like, .zan, .comment-digg', el => {
            const text = el.textContent?.trim() || '0';
            const num = parseInt(text);
            return isNaN(num) ? 0 : num;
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
   * 解析CSDN时间格式
   */
  private parseCsdnTime(timeStr: string): Date {
    try {
      // 格式: "2024.01.15 12:30"
      const dateMatch = timeStr.match(/(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})/);
      if (dateMatch) {
        return new Date(
          parseInt(dateMatch[1]),
          parseInt(dateMatch[2]) - 1,
          parseInt(dateMatch[3]),
          parseInt(dateMatch[4]),
          parseInt(dateMatch[5])
        );
      }

      // 格式: "2024-01-15 12:30"
      const dateMatch2 = timeStr.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
      if (dateMatch2) {
        return new Date(
          parseInt(dateMatch2[1]),
          parseInt(dateMatch2[2]) - 1,
          parseInt(dateMatch2[3]),
          parseInt(dateMatch2[4]),
          parseInt(dateMatch2[5])
        );
      }

      // 格式: "01.15 12:30"
      const shortDateMatch = timeStr.match(/(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})/);
      if (shortDateMatch) {
        const now = new Date();
        return new Date(
          now.getFullYear(),
          parseInt(shortDateMatch[1]) - 1,
          parseInt(shortDateMatch[2]),
          parseInt(shortDateMatch[3]),
          parseInt(shortDateMatch[4])
        );
      }

      // 格式: "昨天 12:30"
      if (timeStr.includes('昨天')) {
        const hourMatch = timeStr.match(/(\d{2}):(\d{2})/);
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

      // 格式: "3小时前"
      const hoursAgoMatch = timeStr.match(/(\d+)\s*小时前/);
      if (hoursAgoMatch) {
        const now = new Date();
        return new Date(now.getTime() - parseInt(hoursAgoMatch[1]) * 60 * 60 * 1000);
      }

      // 格式: "30分钟前"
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
      const moreButton = await page.$('.pagination .next, .next-page');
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

      // 导航到评论所在文章页面
      await this.safeGoto(page, `https://blog.csdn.net/comment/${comment.platformCommentId}`);
      await this.waitForPageLoad(page);

      // 检查登录状态
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.user-profile',
        '.nav-login'
      ]);

      if (!isLoggedIn) {
        return {
          success: false,
          message: '未登录，无法回复'
        };
      }

      // 找到回复按钮
      const replyButton = await page.$('.comment-reply, .reply-btn');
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
      const editor = await page.$('.comment-textarea, textarea.reply-input');
      if (!editor) {
        return {
          success: false,
          message: '未找到编辑器'
        };
      }

      await editor.focus();
      await page.keyboard.type(replyContent, { delay: 50 });

      // 点击提交
      const submitBtn = await page.$('.comment-submit, .submit-btn');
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
    // CSDN不支持删除他人评论
    return {
      success: false,
      message: 'CSDN不支持删除他人评论'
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