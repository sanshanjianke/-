// ============================================
// GitHub适配器
// 使用GitHub REST API
// ============================================

import { BaseAdapter, AdapterConfig, FetchCommentsOptions, FetchCommentsResult, ReplyResult, DeleteResult, AccountValidationResult } from './BaseAdapter';
import { Comment, MonitoredContent } from '../types';
import { generateId } from '../utils/id';

interface GitHubComment {
  id: number;
  node_id: string;
  user: {
    login: string;
    avatar_url: string;
  };
  body: string;
  created_at: string;
  updated_at: string;
  html_url: string;
  reactions?: {
    total_count: number;
  };
}

interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  body: string;
  user: {
    login: string;
  };
  comments: number;
  created_at: string;
}

export class GitHubAdapter extends BaseAdapter {
  private token: string;

  constructor(config: AdapterConfig) {
    super(config, 'github');
    this.token = config.credentials?.token || config.cookies || '';
  }

  /**
   * 验证账号有效性
   */
  async validateAccount(): Promise<AccountValidationResult> {
    try {
      const response = await fetch('https://api.github.com/user', {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        return {
          valid: false,
          message: `GitHub API返回错误: ${response.status}`
        };
      }

      const user = await response.json() as { login: string; avatar_url: string };
      return {
        valid: true,
        userName: user.login,
        avatar: user.avatar_url,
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
   * 获取评论列表
   */
  async fetchComments(
    content: MonitoredContent,
    options?: FetchCommentsOptions
  ): Promise<FetchCommentsResult> {
    const { owner, repo, issueNumber } = this.parseContentUrl(content.url);

    if (!owner || !repo || !issueNumber) {
      throw new Error('无效的GitHub URL，格式应为: https://github.com/{owner}/{repo}/issues/{number}');
    }

    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
        {
          headers: this.getHeaders()
        }
      );

      if (!response.ok) {
        throw new Error(`获取评论失败: ${response.status}`);
      }

      const comments = await response.json() as GitHubComment[];

      let filteredComments = comments;
      if (options?.since) {
        const sinceTime = options.since.getTime();
        filteredComments = comments.filter(c =>
          new Date(c.created_at).getTime() > sinceTime
        );
      }

      const limit = options?.limit || 50;
      const limitedComments = filteredComments.slice(0, limit);

      return {
        comments: limitedComments.map(c => this.mapComment(c, content.id)),
        hasMore: filteredComments.length > limit
      };
    } catch (error) {
      this.handleError('获取评论', error);
      throw error;
    }
  }

  /**
   * 发布回复
   */
  async postReply(comment: Comment, replyContent: string): Promise<ReplyResult> {
    return {
      success: false,
      message: '需要content信息才能发布回复'
    };
  }

  /**
   * 发布评论到Issue
   */
  async postIssueComment(
    owner: string,
    repo: string,
    issueNumber: number,
    body: string
  ): Promise<ReplyResult> {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({ body })
        }
      );

      if (!response.ok) {
        const error = await response.text();
        return {
          success: false,
          message: `发布失败: ${response.status} ${error}`
        };
      }

      const result = await response.json() as { id: number };
      return {
        success: true,
        replyId: String(result.id),
        message: '评论发布成功'
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 删除评论
   */
  async deleteComment(comment: Comment): Promise<DeleteResult> {
    return {
      success: false,
      message: '需要更多信息才能删除评论'
    };
  }

  /**
   * 删除Issue评论
   */
  async deleteIssueComment(
    owner: string,
    repo: string,
    commentId: number
  ): Promise<DeleteResult> {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/issues/comments/${commentId}`,
        {
          method: 'DELETE',
          headers: this.getHeaders()
        }
      );

      if (response.status === 204) {
        return { success: true, message: '评论已删除' };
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
   * 获取Issue信息
   */
  async getIssue(owner: string, repo: string, issueNumber: number): Promise<GitHubIssue | null> {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`,
        {
          headers: this.getHeaders()
        }
      );

      if (!response.ok) return null;
      return await response.json() as GitHubIssue;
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
      likeComment: false,
      pinComment: false
    };
  }

  /**
   * 获取请求头
   */
  private getHeaders(): Record<string, string> {
    return {
      'Accept': 'application/vnd.github.v3+json',
      'Authorization': `Bearer ${this.token}`,
      'User-Agent': 'Comment-Manager/1.0'
    };
  }

  /**
   * 解析GitHub URL
   */
  private parseContentUrl(url: string): { owner: string | null; repo: string | null; issueNumber: number | null } {
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/issues\/(\d+)/);
    if (match) {
      return {
        owner: match[1],
        repo: match[2],
        issueNumber: parseInt(match[3], 10)
      };
    }
    return { owner: null, repo: null, issueNumber: null };
  }

  /**
   * 映射GitHub评论到通用评论格式
   */
  private mapComment(githubComment: GitHubComment, contentId: string): Comment {
    return this.formatComment({
      id: generateId(),
      contentId,
      platformCommentId: String(githubComment.id),
      userName: githubComment.user.login,
      content: githubComment.body,
      publishTime: new Date(githubComment.created_at),
      likeCount: githubComment.reactions?.total_count || 0
    });
  }
}