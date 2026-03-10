// ============================================
// 百度贴吧适配器
// ============================================

import { Page } from 'puppeteer';
import { BasePuppeteerAdapter, PuppeteerAdapterConfig } from './BasePuppeteerAdapter';
import { FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';
import logger from '../utils/logger';

/**
 * 百度贴吧适配器
 * 支持帖子评论的抓取和回复
 */
export class TiebaAdapter extends BasePuppeteerAdapter {
  constructor(config: PuppeteerAdapterConfig) {
    super(config, 'tieba');
  }

  protected getCookieDomain(): string {
    return '.tieba.baidu.com';
  }

  /**
   * 验证账号有效性
   */
  async validateAccount(): Promise<AccountValidationResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();
      await this.safeGoto(page, 'https://tieba.baidu.com/');

      // 检查是否已登录
      const isLoggedIn = await this.checkLoggedIn(page, [
        '.u_login',
        '.user_info',
        '#pb_user_name'
      ]);

      if (!isLoggedIn) {
        return {
          valid: false,
          message: '未登录或Cookie已过期'
        };
      }

      // 获取用户名
      const userName = await this.extractText(page, '.u_login_title a') ||
                       await this.extractText(page, '#pb_user_name');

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

      // 从URL解析贴吧帖子信息
      const tiebaUrl = this.normalizeTiebaUrl(content.url);
      await this.safeGoto(page, tiebaUrl);

      // 等待页面加载
      await this.waitForPageLoad(page, 2000);

      // 检查是否需要登录
      const loginRequired = await this.checkLoginRequired(page, [
        '.login_btn',
        '.pleasure Pleasure'
      ]);

      if (loginRequired) {
        throw new Error('需要登录才能访问此页面');
      }

      // 滚动加载评论
      await this.scrollPage(page, 5, 1500);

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
   * 解析评论列表
   */
  private async parseComments(page: Page, contentId: string): Promise<Comment[]> {
    const comments: Comment[] = [];

    try {
      // 获取所有评论元素
      const commentElements = await page.$$('.l_post');

      for (const element of commentElements) {
        try {
          // 提取评论ID
          const dataField = await element.evaluate(el => el.getAttribute('data-field'));
          if (!dataField) continue;

          let commentData: any;
          try {
            commentData = JSON.parse(dataField.replace(/&quot;/g, '"'));
          } catch {
            continue;
          }

          const postId = commentData?.content?.post_id?.toString() ||
                         commentData?.id?.toString();

          if (!postId) continue;

          // 提取评论内容
          const content = await element.$eval('.d_post_content', el =>
            el.textContent?.trim() || ''
          ).catch(() => '');

          if (!content) continue;

          // 提取用户名
          const userName = await element.$eval('.p_author_name', el =>
            el.textContent?.trim() || ''
          ).catch(() => '匿名用户');

          // 提取楼层
          const floor = await element.$eval('.j_jb_floor', el =>
            el.textContent?.trim() || ''
          ).catch(() => '');

          // 提取时间
          const timeStr = await element.$eval('.tail-info', el =>
            el.textContent?.trim() || ''
          ).catch(() => '');

          const publishTime = this.parseTiebaTime(timeStr);

          // 提取点赞数
          const likeCount = await element.$eval('.like_btn_num', el =>
            parseInt(el.textContent?.trim() || '0')
          ).catch(() => 0);

          comments.push(this.formatComment({
            id: generateId(),
            contentId,
            platformCommentId: postId,
            userName,
            content: this.cleanContent(content),
            publishTime,
            likeCount
          }));

        } catch (e) {
          // 单条评论解析失败，继续下一条
          continue;
        }
      }
    } catch (error) {
      logger.error(`[${this.platform}] Parse comments failed:`, error);
    }

    return comments;
  }

  /**
   * 清理评论内容
   */
  private cleanContent(content: string): string {
    return content
      .replace(/收起\s*$/, '')
      .replace(/展开\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * 解析贴吧时间格式
   */
  private parseTiebaTime(timeStr: string): Date {
    try {
      // 格式: "2024-1-15 12:30"
      const match = timeStr.match(/(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{1,2})/);
      if (match) {
        return new Date(
          parseInt(match[1]),
          parseInt(match[2]) - 1,
          parseInt(match[3]),
          parseInt(match[4]),
          parseInt(match[5])
        );
      }

      // 格式: "今天 12:30"
      if (timeStr.includes('今天')) {
        const hourMatch = timeStr.match(/(\d{1,2}):(\d{1,2})/);
        if (hourMatch) {
          const now = new Date();
          return new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            parseInt(hourMatch[1]),
            parseInt(hourMatch[2])
          );
        }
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
      const nextButton = await page.$('.next');
      return nextButton !== null;
    } catch {
      return false;
    }
  }

  /**
   * 标准化贴吧URL
   */
  private normalizeTiebaUrl(url: string): string {
    // 确保URL格式正确
    if (!url.includes('tieba.baidu.com')) {
      throw new Error('无效的贴吧URL');
    }

    // 移除锚点
    return url.split('#')[0];
  }

  /**
   * 发布回复
   */
  async postReply(comment: Comment, replyContent: string): Promise<ReplyResult> {
    let page: Page | null = null;

    try {
      page = await this.newPage();

      // 导航到评论所在帖子
      // 需要通过comment.contentId获取内容URL，这里简化处理
      const commentId = comment.platformCommentId || '';
      const contentUrl = `https://tieba.baidu.com/p/${commentId.split('_')[0]}`;
      await this.safeGoto(page, contentUrl);
      await this.waitForPageLoad(page);

      // 检查登录状态
      const isLoggedIn = await this.checkLoggedIn(page, ['.u_login', '.user_info']);
      if (!isLoggedIn) {
        return {
          success: false,
          message: '未登录，无法回复'
        };
      }

      // 找到回复按钮
      const replyButton = await page.$('.j_reply_btn');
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
      const editor = await page.$('.ueditor-editor');
      if (!editor) {
        return {
          success: false,
          message: '未找到编辑器'
        };
      }

      await editor.click();
      await page.keyboard.type(replyContent, { delay: 50 });

      // 点击提交
      const submitBtn = await page.$('.j_submit_btn');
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
    // 贴吧通常不支持删除他人评论，仅支持删除自己的帖子/回复
    return {
      success: false,
      message: '贴吧不支持删除他人评论'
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