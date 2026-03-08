# 网站评论区智能管理系统

一个AI驱动的评论智能管理工具，实现评论自动审核、智能回复、情绪管控等功能。

## 功能特性

- **多平台支持**：支持百度贴吧、知乎、B站、CSDN、GitHub、Discord等
- **AI评论分析**：情感分析、风险评估、恶意检测
- **智能回复**：AI生成回复，支持多种风格
- **主/子账号分离**：主账号处理敏感操作，子账号仅自动回复
- **多AI模型支持**：支持Claude、OpenAI、Gemini等

## 环境要求

- Node.js 18+
- npm 或 yarn

## 快速开始

### Windows

双击 `start.bat` 或在命令行运行：

```bash
start.bat
```

### Linux/Mac

```bash
chmod +x start.sh
./start.sh
```

### 开发模式

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

## 项目结构

```
comment-manager/
├── server/                # 后端代码
│   ├── src/
│   │   ├── index.ts      # 入口文件
│   │   ├── app.ts        # Express应用
│   │   ├── routes/       # API路由
│   │   ├── services/     # 业务服务
│   │   ├── adapters/     # 平台适配器
│   │   ├── ai/           # AI服务
│   │   ├── database/     # 数据库
│   │   ├── utils/        # 工具函数
│   │   └── types/        # 类型定义
│   └── package.json
│
├── client/                # 前端代码
│   ├── src/
│   │   ├── pages/        # 页面
│   │   ├── components/   # 组件
│   │   └── stores/       # 状态管理
│   └── package.json
│
├── data/                  # 数据目录
│   └── comment-manager.db # SQLite数据库
│
├── start.bat              # Windows启动脚本
├── start.sh               # Linux/Mac启动脚本
└── package.json           # 项目配置
```

## 配置

首次启动会自动创建配置文件 `.env`，默认配置：

```env
PORT=3000
DATABASE_PATH=./data/comment-manager.db
LOG_LEVEL=info
NODE_ENV=development
```

## 使用说明

1. 启动服务后，打开浏览器访问 `http://localhost:3000`
2. 在配置页面添加AI模型（需要API Key）
3. 添加平台账号（导入Cookie或Token）
4. 绑定要监控的内容
5. 配置处理策略
6. 开始监控

## 文档

- [需求分析](需求分析.md)
- [功能规约](功能规约.md)
- [技术规约](技术规约.md)
- [开发计划](开发计划.md)

## 技术栈

- **后端**：Node.js + Express + TypeScript
- **前端**：React + Ant Design + Zustand
- **数据库**：SQLite
- **浏览器自动化**：Puppeteer

## License

MIT