// ============================================
// B站(Bilibili)适配器
// ============================================

import { Page } from 'puppeteer';
import { BasePuppeteerAdapter, PuppeteerAdapterConfig } from './BasePuppeteerAdapter';
import { FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

/**
 * B站适配器
 * 支持视频评论的抓取和回复
 */
export class BilibiliAdapter extends BasePuppeteerAdapter {
  constructor(config: PuppeteerAdapterConfig) {
    super(config, 'bilibili');
  }

  protected getCookieDomain(): string {
    return '.bilibili.com';
  }

  /**
   * 验证账号有效性
   */
  async validateAccount(): Promise<AccountValidationResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();
      await this.safeGoto(page, 'https://www.bilibili.com/');

      // 等待页面加载
      await this.waitForPageLoad(page, 2000);

      // 检查是否已登录
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.header-avatar-wrap',
        '.user-con',
        '.nav-user-center'
      ]);

      if (!isLoggedIn) {
        return {
          valid: false,
          message: '未登录或Cookie已过期'
        };
      }

      // 获取用户名
      const userName = await this.extractText(page, '.header-avatar-wrap--container img')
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

      // 从URL提取视频BV号
      const bvid = this.extractBvid(content.url);
      if (!bvid) {
        throw new Error('无法从URL提取视频ID');
      }

      const videoUrl = `https://www.bilibili.com/video/${bvid}`;
      await this.safeGoto(page, videoUrl);
      await this.waitForPageLoad(page, 3000);

      // 检查视频是否存在
      const videoError = await page.$('.error-container');
      if (videoError) {
        throw new Error('视频不存在或已删除');
      }

      // 等待评论区加载
      await page.waitForSelector('.comment, .bb-comment', { timeout: 10000 }).catch(() => {});

      // 滚动加载评论
      await this.scrollPage(page, 10, 1500);

      // 切换到评论标签页
      await this.clickCommentTab(page);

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
   * 从URL提取BV号
   */
  private extractBvid(url: string): string | null {
    // 匹配 BV号格式: BVxxxxxxxxxx
    const bvMatch = url.match(/BV[a-zA-Z0-9]{10}/);
    if (bvMatch) {
      return bvMatch[0];
    }

    // 匹配 av号格式: av12345678
    const avMatch = url.match(/av(\d+)/);
    if (avMatch) {
      return `av${avMatch[1]}`;
    }

    return null;
  }

  /**
   * 点击评论标签页
   */
  private async clickCommentTab(page: Page): Promise<void> {
    try {
      // 尝试点击评论数量区域
      const commentTab = await page.$('.comment-title, .b-head-t');
      if (commentTab) {
        await commentTab.click();
        await this.delay(500);
      }
    } catch {
      // 忽略
    }
  }

  /**
   * 解析评论列表
   */
  private async parseComments(page: Page, contentId: string): Promise<Comment[]> {
    const comments: Comment[] = [];

    try {
      // B站评论选择器
      const commentSelector = '.list-item, .comment-item';

      const commentElements = await page.$$(commentSelector);

      for (const element of commentElements) {
        try {
          // 提取评论ID
          const commentId = await element.evaluate(el => {
            return el.getAttribute('data-id') ||
                   el.id?.replace('comment-', '') ||
                   Math.random().toString(36).substr(2, 9);
          });

          // 提取评论内容
          const contentEl = await element.$('.text-con, .comment-text');
          const content = contentEl
            ? await page.evaluate(el => el.textContent?.trim() || '', contentEl)
            : '';

          if (!content || content.length < 2) continue;

          // 提取用户名
          const userName = await element.$eval('.user-name, .name', el =>
            el.textContent?.trim() || 'B站用户'
          ).catch(() => 'B站用户');

          // 提取时间
          const timeStr = await element.$eval('.time, .comment-time', el =>
            el.textContent?.trim() || ''
          ).catch(() => '');

          const publishTime = this.parseBilibiliTime(timeStr);

          // 提取点赞数
          const likeCount = await element.$eval('.like, .zan', el => {
            const text = el.textContent?.trim() || '0';
            const num = parseInt(text);
            return isNaN(num) ? 0 : num;
          }).catch(() => 0);

          // 提取回复数
          const replyCount = await element.$eval('.reply, .huifu', el => {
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
            likeCount,
            replyCount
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
   * 解析B站时间格式
   */
  private parseBilibiliTime(timeStr: string): Date {
    try {
      // 格式: "2024-01-15 12:30"
      const dateMatch = timeStr.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
      if (dateMatch) {
        return new Date(
          parseInt(dateMatch[1]),
          parseInt(dateMatch[2]) - 1,
          parseInt(dateMatch[3]),
          parseInt(dateMatch[4]),
          parseInt(dateMatch[5])
        );
      }

      // 格式: "01-15 12:30"
      const shortDateMatch = timeStr.match(/(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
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
      const moreButton = await page.$('.pagination-btn.next, .next-page');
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

      // 导航到评论所在视频页面
      // 需要从comment中获取视频ID
      const commentId = comment.platformCommentId || '';
      const videoUrl = `https://www.bilibili.com/video/${commentId.split('_')[0]}`;
      await this.safeGoto(page, videoUrl);
      await this.waitForPageLoad(page);

      // 检查登录状态
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.header-avatar-wrap',
        '.nav-user-center'
      ]);

      if (!isLoggedIn) {
        return {
          success: false,
          message: '未登录，无法回复'
        };
      }

      // 找到回复按钮
      const replyButton = await page.$('.reply-btn, .huifu');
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
      const editor = await page.$('.reply-area-textarea, textarea.reply-area');
      if (!editor) {
        return {
          success: false,
          message: '未找到编辑器'
        };
      }

      await editor.focus();
      await page.keyboard.type(replyContent, { delay: 50 });

      // 点击提交
      const submitBtn = await page.$('.reply-box-send, .submit-btn');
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
    // B站不支持删除他人评论
    return {
      success: false,
      message: 'B站不支持删除他人评论'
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