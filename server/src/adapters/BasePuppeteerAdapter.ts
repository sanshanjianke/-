// ============================================
// Puppeteer适配器基类
// 用于需要浏览器模拟的平台
// ============================================

import puppeteer, { Browser, Page, BrowserContext, Cookie } from 'puppeteer';
import { BaseAdapter, AdapterConfig, FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import logger from '../utils/logger';

export interface PuppeteerAdapterConfig extends AdapterConfig {
  headless?: boolean;
  cookies?: string; // JSON字符串格式的cookies
}

/**
 * Puppeteer适配器抽象基类
 * 提供浏览器实例管理和通用页面操作方法
 */
export abstract class BasePuppeteerAdapter extends BaseAdapter {
  protected puppeteerConfig: PuppeteerAdapterConfig;
  protected browser: Browser | null = null;
  protected context: BrowserContext | null = null;

  constructor(config: PuppeteerAdapterConfig, platform: string) {
    super(config, platform);
    this.puppeteerConfig = {
      headless: true,
      ...config
    };
  }

  /**
   * 初始化浏览器实例
   */
  protected async initBrowser(): Promise<Browser> {
    if (this.browser) {
      return this.browser;
    }

    this.browser = await puppeteer.launch({
      headless: this.puppeteerConfig.headless !== false,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920,1080'
      ],
      defaultViewport: {
        width: 1920,
        height: 1080
      }
    });

    // 创建浏览器上下文
    this.context = await this.browser.createBrowserContext();

    // 如果有cookies，设置它们
    if (this.puppeteerConfig.cookies) {
      await this.setCookies(this.puppeteerConfig.cookies);
    }

    logger.info(`[${this.platform}] Browser initialized`);
    return this.browser;
  }

  /**
   * 创建新页面
   */
  protected async newPage(): Promise<Page> {
    const browser = await this.initBrowser();
    const page = this.context
      ? await this.context.newPage()
      : await browser.newPage();

    // 设置用户代理
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    // 设置额外的HTTP头
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
    });

    return page;
  }

  /**
   * 设置Cookies
   */
  protected async setCookies(cookiesJson: string): Promise<void> {
    if (!this.context) {
      throw new Error('Browser context not initialized');
    }

    try {
      const cookies = typeof cookiesJson === 'string'
        ? JSON.parse(cookiesJson)
        : cookiesJson;

      const puppeteerCookies: Cookie[] = cookies.map((cookie: any) => ({
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain || this.getCookieDomain(),
        path: cookie.path || '/',
        expires: cookie.expires ? Math.floor(new Date(cookie.expires).getTime() / 1000) : undefined,
        httpOnly: cookie.httpOnly || false,
        secure: cookie.secure || false,
        sameSite: cookie.sameSite || 'Lax' as const
      }));

      await this.context.setCookie(...puppeteerCookies);
      logger.debug(`[${this.platform}] Cookies set: ${puppeteerCookies.length} cookies`);
    } catch (error) {
      logger.error(`[${this.platform}] Failed to set cookies:`, error);
      throw error;
    }
  }

  /**
   * 获取当前Cookies
   */
  protected async getCookies(): Promise<Cookie[]> {
    if (!this.context) {
      throw new Error('Browser context not initialized');
    }
    return await this.context.cookies();
  }

  /**
   * 获取Cookie域
   */
  protected abstract getCookieDomain(): string;

  /**
   * 关闭浏览器
   */
  async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.context = null;
      logger.info(`[${this.platform}] Browser closed`);
    }
  }

  /**
   * 等待页面加载
   */
  protected async waitForPageLoad(page: Page, waitTime: number = 2000): Promise<void> {
    await page.waitForNetworkIdle({ timeout: 30000 }).catch(() => {});
    await this.delay(waitTime);
  }

  /**
   * 安全导航到页面
   */
  protected async safeGoto(page: Page, url: string, options?: {
    waitUntil?: 'load' | 'domcontentloaded' | 'networkidle0' | 'networkidle2';
    timeout?: number;
  }): Promise<void> {
    const navigationOptions = {
      waitUntil: options?.waitUntil || 'domcontentloaded' as const,
      timeout: options?.timeout || 60000
    };

    try {
      await page.goto(url, navigationOptions);
    } catch (error) {
      if (error instanceof Error && error.message.includes('timeout')) {
        logger.warn(`[${this.platform}] Page load timeout, continuing anyway: ${url}`);
      } else {
        throw error;
      }
    }
  }

  /**
   * 滚动页面以加载更多内容
   */
  protected async scrollPage(page: Page, times: number = 3, delayMs: number = 1000): Promise<void> {
    for (let i = 0; i < times; i++) {
      await page.evaluate('window.scrollBy(0, window.innerHeight)');
      await this.delay(delayMs);
    }
  }

  /**
   * 检查是否需要登录
   */
  protected async checkLoginRequired(page: Page, loginSelectors: string[]): Promise<boolean> {
    for (const selector of loginSelectors) {
      const element = await page.$(selector);
      if (element) {
        return true;
      }
    }
    return false;
  }

  /**
   * 检查是否已登录
   */
  protected async checkLoggedIn(page: Page, loggedInSelectors: string[]): Promise<boolean> {
    for (const selector of loggedInSelectors) {
      const element = await page.$(selector);
      if (element) {
        return true;
      }
    }
    return false;
  }

  /**
   * 提取页面文本
   */
  protected async extractText(page: Page, selector: string): Promise<string | null> {
    try {
      const element = await page.$(selector);
      if (element) {
        return await page.evaluate(el => el.textContent?.trim() || null, element);
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * 提取多个元素文本
   */
  protected async extractTexts(page: Page, selector: string): Promise<string[]> {
    try {
      return await page.$$eval(selector, elements =>
        elements.map(el => el.textContent?.trim() || '').filter(Boolean)
      );
    } catch {
      return [];
    }
  }

  /**
   * 清理资源
   */
  async cleanup(): Promise<void> {
    await this.closeBrowser();
  }
}