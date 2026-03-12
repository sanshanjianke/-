# API 文档

> 评论区智能管理系统 RESTful API 文档
>
> 最后更新：2026-03-10

---

## 基础信息

- **Base URL**: `http://localhost:3001/api`
- **Content-Type**: `application/json`
- **认证方式**: 当前版本无需认证（单用户模式）

## 通用响应格式

### 成功响应

```json
{
  "id": "xxx",
  "field1": "value1",
  "field2": "value2"
}
```

### 分页响应

```json
{
  "data": [...],
  "total": 100,
  "page": 1,
  "pageSize": 20
}
```

### 错误响应

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "资源不存在"
  }
}
```

### HTTP 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 204 | 删除成功（无返回内容） |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 409 | 资源冲突（如重复创建） |
| 500 | 服务器内部错误 |

---

## 一、账号管理 API

### 1.1 获取账号列表

**GET** `/api/accounts`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |
| platform | string | 否 | 平台筛选 |
| status | string | 否 | 状态筛选 |

**响应示例**

```json
{
  "data": [
    {
      "id": "account-xxx",
      "userId": "default",
      "platform": "github",
      "name": "我的GitHub账号",
      "type": "main",
      "status": "active",
      "createdAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

### 1.2 获取账号详情

**GET** `/api/accounts/:id`

**响应示例**

```json
{
  "id": "account-xxx",
  "userId": "default",
  "platform": "github",
  "name": "我的GitHub账号",
  "type": "main",
  "status": "active",
  "createdAt": "2026-03-10T00:00:00.000Z"
}
```

### 1.3 添加账号

**POST** `/api/accounts`

**请求体**

```json
{
  "platform": "github",
  "name": "我的GitHub账号",
  "type": "main",
  "credentials": {
    "token": "ghp_xxxx"
  }
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| platform | string | 是 | 平台标识（github/discord/tieba/zhihu/bilibili/csdn） |
| name | string | 是 | 账号名称 |
| type | string | 是 | 账号类型（main/sub） |
| credentials | object | 是 | 认证信息（根据平台不同） |

**响应**: 201 Created

### 1.4 更新账号

**PUT** `/api/accounts/:id`

**请求体**

```json
{
  "name": "新名称",
  "credentials": { ... },
  "status": "inactive"
}
```

### 1.5 删除账号

**DELETE** `/api/accounts/:id`

**响应**: 204 No Content

### 1.6 验证账号

**POST** `/api/accounts/:id/verify`

验证账号是否有效。

**响应示例**

```json
{
  "success": true,
  "message": "账号验证成功"
}
```

---

## 二、监控内容 API

### 2.1 获取监控内容列表

**GET** `/api/contents`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |
| platform | string | 否 | 平台筛选 |
| status | string | 否 | 状态筛选 |
| accountId | string | 否 | 账号ID筛选 |

**响应示例**

```json
{
  "data": [
    {
      "id": "content-xxx",
      "accountId": "account-xxx",
      "platform": "github",
      "type": "issue",
      "url": "https://github.com/owner/repo/issues/1",
      "title": "Issue标题",
      "externalId": "123",
      "strategyId": "strategy-xxx",
      "status": "active",
      "lastSyncAt": "2026-03-10T00:00:00.000Z",
      "createdAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

### 2.2 获取监控内容详情

**GET** `/api/contents/:id`

### 2.3 添加监控内容

**POST** `/api/contents`

**请求体**

```json
{
  "platform": "github",
  "type": "issue",
  "url": "https://github.com/owner/repo/issues/1",
  "title": "Issue标题",
  "accountId": "account-xxx"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| platform | string | 是 | 平台标识 |
| type | string | 是 | 内容类型（issue/pr/discussion/post/video/article） |
| url | string | 是 | 内容URL |
| title | string | 否 | 内容标题 |
| accountId | string | 是 | 绑定的账号ID |

**响应**: 201 Created

### 2.4 更新监控内容

**PUT** `/api/contents/:id`

**请求体**

```json
{
  "title": "新标题",
  "status": "active",
  "strategyId": "strategy-xxx"
}
```

### 2.5 删除监控内容

**DELETE** `/api/contents/:id`

**响应**: 204 No Content

### 2.6 启用监控

**POST** `/api/contents/:id/enable`

### 2.7 停用监控

**POST** `/api/contents/:id/disable`

### 2.8 手动刷新

**POST** `/api/contents/:id/refresh`

触发手动获取评论。

**响应示例**

```json
{
  "success": true,
  "message": "刷新任务已提交",
  "content": { ... }
}
```

---

## 三、评论管理 API

### 3.1 获取评论列表

**GET** `/api/comments`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |
| contentId | string | 否 | 监控内容ID筛选 |
| status | string | 否 | 状态筛选 |
| sentiment | string | 否 | 情感筛选（positive/neutral/negative） |
| riskLevel | string | 否 | 风险等级筛选（low/medium/high） |

**响应示例**

```json
{
  "data": [
    {
      "id": "comment-xxx",
      "contentId": "content-xxx",
      "platform": "github",
      "externalId": "comment-123",
      "authorName": "用户名",
      "authorId": "user-123",
      "content": "评论内容",
      "parentId": null,
      "sentiment": "neutral",
      "riskLevel": "low",
      "analysisResult": { ... },
      "status": "new",
      "createdAt": "2026-03-10T00:00:00.000Z",
      "fetchedAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

### 3.2 获取评论详情

**GET** `/api/comments/:id`

响应包含关联的回复列表。

### 3.3 创建评论

**POST** `/api/comments`

**请求体**

```json
{
  "contentId": "content-xxx",
  "platform": "github",
  "externalId": "comment-123",
  "content": "评论内容"
}
```

### 3.4 批量导入评论

**POST** `/api/comments/batch`

**请求体**

```json
{
  "comments": [
    {
      "contentId": "content-xxx",
      "platform": "github",
      "externalId": "comment-1",
      "content": "评论1"
    },
    {
      "contentId": "content-xxx",
      "platform": "github",
      "externalId": "comment-2",
      "content": "评论2"
    }
  ]
}
```

**响应示例**

```json
{
  "success": true,
  "count": 2,
  "comments": [...]
}
```

### 3.5 更新评论

**PUT** `/api/comments/:id`

**请求体**

```json
{
  "status": "processed",
  "sentiment": "positive",
  "riskLevel": "low"
}
```

### 3.6 删除评论

**DELETE** `/api/comments/:id`

**响应**: 204 No Content

### 3.7 更新评论分析结果

**PUT** `/api/comments/:id/analysis`

**请求体**

```json
{
  "sentiment": "positive",
  "riskLevel": "low",
  "analysisResult": {
    "confidence": 0.95,
    "keywords": ["帮助", "感谢"]
  }
}
```

### 3.8 分析单条评论

**POST** `/api/comments/:id/analyze`

调用 AI 分析评论情感和风险等级。

**响应示例**

```json
{
  "success": true,
  "result": {
    "sentiment": "positive",
    "riskLevel": "low",
    "categories": ["感谢", "反馈"],
    "confidence": 0.95
  }
}
```

### 3.9 批量分析评论

**POST** `/api/comments/analyze-batch`

**请求体**

```json
{
  "commentIds": ["comment-1", "comment-2"]
}
```

### 3.10 生成回复草稿

**POST** `/api/comments/:id/generate-reply`

**请求体**

```json
{
  "tone": "friendly",
  "lengthLimit": 200
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| tone | string | 否 | 回复语气（friendly/professional/humorous/custom） |
| lengthLimit | number | 否 | 字数限制 |

**响应示例**

```json
{
  "id": "reply-xxx",
  "commentId": "comment-xxx",
  "content": "感谢您的反馈...",
  "aiGenerated": true,
  "status": "draft"
}
```

---

## 四、回复管理 API

### 4.1 获取评论的回复列表

**GET** `/api/comments/:id/replies`

### 4.2 创建回复草稿

**POST** `/api/comments/:id/replies`

**请求体**

```json
{
  "accountId": "account-xxx",
  "content": "回复内容",
  "style": "friendly",
  "aiGenerated": false
}
```

**响应**: 201 Created

### 4.3 发布回复

**POST** `/api/comments/:commentId/replies/:replyId/publish`

将回复发布到平台。

### 4.4 删除回复

**DELETE** `/api/comments/:commentId/replies/:replyId`

**响应**: 204 No Content

### 4.5 获取待确认回复列表

**GET** `/api/comments/replies/pending`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| limit | number | 否 | 数量限制，默认 50 |

### 4.6 确认并发布回复

**POST** `/api/replies/:id/confirm`

**请求体**

```json
{
  "content": "修改后的回复内容（可选）"
}
```

---

## 五、AI 配置 API

### 5.1 获取AI配置列表

**GET** `/api/ai`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |
| provider | string | 否 | 提供商筛选 |

**响应示例**

```json
{
  "data": [
    {
      "id": "aiconfig-xxx",
      "userId": "default",
      "name": "GPT-4配置",
      "provider": "openai",
      "baseUrl": null,
      "model": "gpt-4",
      "config": { "temperature": 0.7 },
      "isActive": true,
      "createdAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

### 5.2 获取AI配置详情

**GET** `/api/ai/:id`

### 5.3 添加AI配置

**POST** `/api/ai`

**请求体**

```json
{
  "name": "GPT-4配置",
  "provider": "openai",
  "model": "gpt-4",
  "apiKey": "sk-xxx",
  "baseUrl": "https://api.openai.com/v1",
  "config": {
    "temperature": 0.7,
    "maxTokens": 2000
  }
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 配置名称 |
| provider | string | 是 | 提供商（openai/claude/deepseek/qwen/google/ollama/openai-compatible） |
| model | string | 是 | 模型名称 |
| apiKey | string | 是 | API密钥 |
| baseUrl | string | 否 | 自定义API地址 |
| config | object | 否 | 其他配置参数 |

**响应**: 201 Created

### 5.4 更新AI配置

**PUT** `/api/ai/:id`

**请求体**

```json
{
  "name": "新名称",
  "model": "gpt-4-turbo",
  "isActive": true
}
```

### 5.5 删除AI配置

**DELETE** `/api/ai/:id`

**响应**: 204 No Content

### 5.6 测试AI配置

**POST** `/api/ai/:id/test`

测试 AI 配置是否可用。

**响应示例**

```json
{
  "success": true,
  "message": "连接成功",
  "latency": 150
}
```

### 5.7 获取可用AI模型列表

**GET** `/api/ai/providers/models`

获取系统支持的所有 AI 提供商和模型。

**响应示例**

```json
[
  {
    "provider": "openai",
    "name": "OpenAI",
    "baseUrl": "https://api.openai.com/v1",
    "models": [
      { "id": "gpt-4o", "name": "GPT-4o" },
      { "id": "gpt-4-turbo", "name": "GPT-4 Turbo" }
    ]
  },
  {
    "provider": "claude",
    "name": "Claude (Anthropic)",
    "baseUrl": "https://api.anthropic.com/v1",
    "models": [
      { "id": "claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet" }
    ]
  }
]
```

---

## 六、策略配置 API

### 6.1 获取策略列表

**GET** `/api/strategies`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |
| type | string | 否 | 策略类型筛选 |
| isDefault | string | 否 | 是否默认策略（true/false） |

**响应示例**

```json
{
  "data": [
    {
      "id": "strategy-xxx",
      "userId": "default",
      "name": "默认回复策略",
      "type": "reply",
      "description": "自动回复策略",
      "rules": {
        "keywords": ["帮助", "问题"],
        "autoReply": true
      },
      "isDefault": true,
      "createdAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

### 6.2 获取策略详情

**GET** `/api/strategies/:id`

### 6.3 创建策略

**POST** `/api/strategies`

**请求体**

```json
{
  "name": "自动回复策略",
  "type": "reply",
  "rules": {
    "keywords": ["帮助", "问题"],
    "autoReply": true,
    "replyTemplate": "感谢您的反馈..."
  },
  "description": "用于自动回复用户问题"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 策略名称 |
| type | string | 是 | 策略类型（reply/filter/notify） |
| rules | object | 是 | 策略规则 |
| description | string | 否 | 策略描述 |

**响应**: 201 Created

### 6.4 更新策略

**PUT** `/api/strategies/:id`

**请求体**

```json
{
  "name": "新名称",
  "rules": { ... },
  "description": "新描述"
}
```

### 6.5 删除策略

**DELETE** `/api/strategies/:id`

**响应**: 204 No Content

### 6.6 设置为默认策略

**POST** `/api/strategies/:id/default`

将策略设置为其类型的默认策略。

### 6.7 获取默认策略

**GET** `/api/strategies/default/:type`

获取指定类型的默认策略。

### 6.8 复制策略

**POST** `/api/strategies/:id/copy`

**请求体**

```json
{
  "name": "策略副本"
}
```

**响应**: 201 Created

---

## 七、白名单 API

### 7.1 获取白名单列表

**GET** `/api/whitelist`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20 |
| platform | string | 否 | 平台筛选 |
| type | string | 否 | 类型筛选 |

**响应示例**

```json
{
  "data": [
    {
      "id": "whitelist-xxx",
      "userId": "default",
      "platform": "github",
      "type": "user",
      "identifier": "trusted-user",
      "name": "可信用户",
      "reason": "项目贡献者",
      "createdAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

### 7.2 获取白名单详情

**GET** `/api/whitelist/:id`

### 7.3 添加白名单

**POST** `/api/whitelist`

**请求体**

```json
{
  "platform": "github",
  "type": "user",
  "identifier": "trusted-user",
  "name": "可信用户",
  "reason": "项目贡献者"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| platform | string | 是 | 平台标识 |
| type | string | 是 | 类型（user/keyword） |
| identifier | string | 是 | 标识符（用户名或关键词） |
| name | string | 否 | 显示名称 |
| reason | string | 否 | 加入原因 |

**响应**: 201 Created

### 7.4 批量添加白名单

**POST** `/api/whitelist/batch`

**请求体**

```json
{
  "items": [
    {
      "platform": "github",
      "type": "user",
      "identifier": "user1"
    },
    {
      "platform": "github",
      "type": "user",
      "identifier": "user2"
    }
  ]
}
```

**响应示例**

```json
{
  "success": 2,
  "failed": 0,
  "results": [...],
  "errors": []
}
```

### 7.5 更新白名单

**PUT** `/api/whitelist/:id`

**请求体**

```json
{
  "name": "新名称",
  "reason": "新原因"
}
```

### 7.6 删除白名单

**DELETE** `/api/whitelist/:id`

**响应**: 204 No Content

### 7.7 检查是否在白名单

**POST** `/api/whitelist/check`

**请求体**

```json
{
  "platform": "github",
  "type": "user",
  "identifier": "some-user"
}
```

**响应示例**

```json
{
  "inWhitelist": true,
  "item": { ... }
}
```

### 7.8 导出白名单

**GET** `/api/whitelist/export`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| platform | string | 否 | 按平台筛选导出 |

---

## 八、日志 API

### 8.1 获取日志列表

**GET** `/api/logs`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 50 |
| level | string | 否 | 日志级别（info/warn/error） |
| type | string | 否 | 日志类型 |
| accountId | string | 否 | 关联账号ID |
| contentId | string | 否 | 关联内容ID |
| startDate | string | 否 | 开始日期 |
| endDate | string | 否 | 结束日期 |

**响应示例**

```json
{
  "data": [
    {
      "id": "log-xxx",
      "type": "comment_fetch",
      "level": "info",
      "message": "成功获取 10 条评论",
      "data": { ... },
      "accountId": "account-xxx",
      "contentId": "content-xxx",
      "createdAt": "2026-03-10T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 50
}
```

### 8.2 获取日志详情

**GET** `/api/logs/:id`

### 8.3 创建日志

**POST** `/api/logs`

**请求体**

```json
{
  "type": "custom",
  "level": "info",
  "message": "自定义日志消息"
}
```

**响应**: 201 Created

### 8.4 获取日志统计概览

**GET** `/api/logs/stats/overview`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| days | number | 否 | 统计天数，默认 7 |

**响应示例**

```json
{
  "total": 100,
  "byLevel": {
    "info": 80,
    "warn": 15,
    "error": 5
  }
}
```

### 8.5 获取日志统计（按类型）

**GET** `/api/logs/stats/by-type`

### 8.6 获取日志统计（按级别）

**GET** `/api/logs/stats/by-level`

### 8.7 清理旧日志

**DELETE** `/api/logs/cleanup`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| days | number | 否 | 保留天数，默认 30 |

**响应示例**

```json
{
  "success": true,
  "deletedCount": 50,
  "message": "已删除 30 天前的 50 条日志"
}
```

### 8.8 批量删除日志

**DELETE** `/api/logs/batch`

**请求体**

```json
{
  "ids": ["log-1", "log-2", "log-3"]
}
```

---

## 九、分析流程 API

### 9.1 获取指定内容的评论

**POST** `/api/analysis/fetch/:contentId`

从平台获取指定监控内容的最新评论。

**响应示例**

```json
{
  "total": 10,
  "new": 3,
  "results": [...]
}
```

### 9.2 获取所有活跃内容的评论

**POST** `/api/analysis/fetch-all`

批量获取所有活跃监控内容的评论。

**响应示例**

```json
{
  "success": true,
  "totalNew": 25,
  "processed": 5
}
```

### 9.3 运行完整分析流程

**POST** `/api/analysis/run`

**请求体**

```json
{
  "contentId": "content-xxx"
}
```

如果不指定 contentId，则处理所有活跃内容。

**响应示例**

```json
{
  "fetched": 10,
  "analyzed": 8,
  "repliesGenerated": 5,
  "errors": []
}
```

### 9.4 分析待处理评论

**POST** `/api/analysis/analyze-pending`

分析所有未处理的评论。

### 9.5 获取处理统计

**GET** `/api/analysis/stats`

**响应示例**

```json
{
  "pending": 10,
  "analyzing": 2,
  "completed": 50,
  "failed": 1
}
```

### 9.6 批量生成回复草稿

**POST** `/api/analysis/generate-replies`

**请求体**

```json
{
  "commentIds": ["comment-1", "comment-2"],
  "tone": "friendly",
  "lengthLimit": 200
}
```

### 9.7 获取待确认回复

**GET** `/api/analysis/pending-replies`

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| limit | number | 否 | 数量限制，默认 50 |

### 9.8 确认并发布回复

**POST** `/api/analysis/confirm-reply/:replyId`

**请求体**

```json
{
  "content": "修改后的内容（可选）"
}
```

### 9.9 批准回复草稿

**POST** `/api/analysis/approve-reply/:replyId`

批准回复草稿，等待发布。

### 9.10 拒绝回复草稿

**POST** `/api/analysis/reject-reply/:replyId`

拒绝回复草稿。

---

## 十、支持的平台

| 平台 | 标识 | 实现方式 | 功能支持 |
|------|------|----------|----------|
| GitHub | `github` | REST API | 评论获取、回复发布 |
| Discord | `discord` | REST API | 消息获取、回复发布 |
| 百度贴吧 | `tieba` | Puppeteer | 评论获取、回复发布 |
| 知乎 | `zhihu` | Puppeteer | 评论获取、回复发布 |
| B站 | `bilibili` | Puppeteer | 评论获取、回复发布 |
| CSDN | `csdn` | Puppeteer | 评论获取、回复发布 |

---

## 十一、支持的 AI 提供商

| 提供商 | 标识 | 说明 |
|--------|------|------|
| OpenAI | `openai` | GPT 系列模型 |
| OpenAI兼容 | `openai-compatible` | 支持所有 OpenAI 兼容 API |
| Claude | `claude` | Anthropic Claude 系列模型 |
| DeepSeek | `deepseek` | DeepSeek 系列模型 |
| 通义千问 | `qwen` | 阿里云通义千问系列模型 |
| Google AI | `google` | Gemini 系列模型 |
| Ollama | `ollama` | 本地部署开源模型 |

---

## 十二、错误码参考

| 错误码 | HTTP状态码 | 说明 |
|--------|------------|------|
| BAD_REQUEST | 400 | 请求参数错误 |
| NOT_FOUND | 404 | 资源不存在 |
| CONFLICT | 409 | 资源冲突 |
| INTERNAL_ERROR | 500 | 服务器内部错误 |

---

## 十三、开发调试

### 启动开发服务器

```bash
cd server
npm run dev
```

### 测试 API

推荐使用 Postman 或 curl 进行 API 测试：

```bash
# 获取账号列表
curl http://localhost:3001/api/accounts

# 创建账号
curl -X POST http://localhost:3001/api/accounts \
  -H "Content-Type: application/json" \
  -d '{"platform":"github","name":"测试账号","type":"main","credentials":{"token":"test-token"}}'
```