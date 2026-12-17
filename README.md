# AI 全栈学习手册

![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-blue)

为 0 基础全栈学习者准备的一套「学习 + 速查 + 实践」系统，覆盖 Python 后端开发核心：
**Python 基础、Git、日志与调试、FastAPI、SQLite、配置与工程化、部署**，进阶选修的 **AI Agent 开发**，以及从 0 写 Agent 的**项目实践**。

> 🌐 **在线阅读**：本项目是一个 VitePress 文档站，push 到 GitHub 后自动部署（见文末「网站开发与部署」）。

> 为了清空 Fable5 额度 >v<

## 三种使用方式

| 场景 | 用什么 | 怎么用 |
|---|---|---|
| 📖 **系统学习** | [在线教程](https://syonling.github.io/AI_Full_Stack_Learning_Handbook/) 或 [docs/](docs/) 全部 28 章文档 | 按下面的路线顺序阅读，每章末尾有小练习 |
| 🔍 **日常速查** | 网站导航栏 **Code Search**（即 [handbook.html](handbook.html)，本地也可双击打开） | 搜索关键词（中英文都行），代码一键复制 |
| 🛠 **动手实践** | [demo/](demo/) 可运行项目 | 按 [demo/README.md](demo/README.md) 的步骤跑起来，边学边改 |

## 推荐学习路线

**按编号从 01 读到 28 就是推荐顺序**——在线站点的侧边栏、页底"下一页"、下面的表格三者完全一致；
每一章只依赖它前面的章节，不会出现"先翻到后面去看一眼"的情况。

```
基础工具        后端主线              工程化落地                前端开发
──────────     ────────────────     ──────────────────     ──────────────────
01 Python  ──▶ 04 FastAPI 入门  ──▶ 08 配置与环境变量   ──▶    14 HTML  15 CSS
02 Git         05 SQLite 基础       09 FastAPI 工程化        16 JavaScript
03 日志调试      06 FastAPI 进阶      10 测试与结构            17 JS 联调 ★
               07 整合实战 ★         11 后端代码组织           18 Vue 3
                                   12 部署入门               19 前端工程组织
                                   13 Poetry 与 Docker     20 Apple 设计美学
                                                                    │
         ┌──────────────────────────────────────────────────────────┘
         ▼
全栈进阶               AI 开发                                        附录（随时查）
─────────────         ───────────────────────────────────────       ───────────────
21 登录与认证   ──▶     22 AI Agent → 23 AI 编程助手与 Harness          27 VS Code 插件
                      24 手写记忆 Agent 🎓 → 25 SDK Agent 🎓         28 终端命令速查
                      26 2026 技术新动向
```

| 顺序 | 章节 | 内容 | 预计时间 |
|---|---|---|---|
| **基础工具** | | | |
| 01 | [Python 后端基础](docs/01-python-backend-basics.md) | venv、类型注解、字典列表、异常、import | 2~3 小时 |
| 02 | [Git 版本控制](docs/02-git-basics.md) | init/add/commit、分支、撤销、GitHub | 2~3 小时 |
| 03 | [日志与调试](docs/03-logging-and-debugging.md) | logging 级别/文件/轮转、读 traceback、断点调试 | 3~4 小时 |
| **后端主线** | | | |
| 04 | [FastAPI 入门](docs/04-fastapi-basics.md) | 路由、路径/查询参数、请求体、/docs | 3~4 小时 |
| 05 | [SQLite 基础](docs/05-sqlite-basics.md) | SQL 增删改查、参数化查询、事务 | 3~4 小时 |
| 06 | [FastAPI 进阶](docs/06-fastapi-advanced.md) | Pydantic 校验、错误处理、CORS、Depends | 3~4 小时 |
| 07 | [整合实战](docs/07-fastapi-sqlite-crud.md) | 完整 CRUD API（与 demo 代码逐行对应） | 4~5 小时 |
| **工程化落地** | | | |
| 08 | [配置与环境变量](docs/08-config-and-env.md) | .env、pydantic-settings、密钥安全 | 2~3 小时 |
| 09 | [FastAPI 工程化](docs/09-fastapi-engineering.md) | 请求日志中间件、全局异常兜底、lifespan、后台任务 | 3~4 小时 |
| 10 | [测试与结构](docs/10-testing-and-structure.md) | curl、pytest、项目结构、进阶路线 | 2~3 小时 |
| 11 | [后端代码组织](docs/11-backend-engineering.md) | 分层思想、包结构、循环导入、service 层拆分时机 | 3~4 小时 |
| 12 | [部署入门](docs/12-deployment.md) | 生产运行、进程守护、Dockerfile、上线检查清单 | 3~4 小时 |
| 13 | [Poetry 与 Docker 入门](docs/13-poetry-and-docker.md) | 依赖管理（Poetry / uv）、Docker 镜像与容器、Docker Compose | 3~4 小时 |
| **前端开发** | | | |
| 14 | [HTML 基础](docs/14-html-basics.md) | 文档骨架、常用标签、语义化、表单 | 2~3 小时 |
| 15 | [CSS 基础](docs/15-css-basics.md) | 选择器、盒模型、Flex/Grid、响应式 | 3~4 小时 |
| 16 | [JavaScript 基础](docs/16-javascript-basics.md) | 变量函数、数组对象、DOM、事件（Python 对照讲解） | 3~4 小时 |
| 17 | [JS 网络与联调](docs/17-js-network-and-integration.md) | fetch、async/await、给 Todo API 写完整前端 ★ | 4~5 小时 |
| 18 | [Vue 3 入门](docs/18-vue-basics.md) | 响应式、指令、用 Vue 重写 Todo 页面 | 4~5 小时 |
| 19 | [前端工程组织](docs/19-frontend-engineering.md) | 文件夹分层、CSS 设计令牌、BEM 命名、JS 模块化（含 Vue 项目对照） | 3~4 小时 |
| 20 | [设计美学：Apple 风格](docs/20-apple-design.md) | HIG 三原则、8pt 留白、字阶、毛玻璃、Apple 风换肤实战 | 3~4 小时 |
| **全栈进阶** | | | |
| 21 | [用户登录与身份认证](docs/21-user-authentication.md) | 密码哈希、JWT、注册/登录接口、保护路由、前端令牌配合 | 4~5 小时 |
| **AI 开发** | | | |
| 22 | [AI Agent 开发](docs/22-ai-agents.md) | Agent 原理、Tool Use、MCP、Skill、LangChain、LangGraph、官方 Agent SDK | 4~6 小时 |
| 23 | [AI 编程助手与 Harness](docs/23-ai-coding-harness.md) | Harness 是什么、Claude Code 等工具、AGENTS.md、Hooks、安全底线 | 2~3 小时 |
| 24 | [项目实践①：手写带记忆的 Agent](docs/24-agent-from-scratch.md) | 不用框架：SQLite 短期/长期记忆、记忆工具、摘要压缩、离线测试 🎓 | 4~6 小时 |
| 25 | [项目实践②：用官方 SDK 写 Agent](docs/25-agent-with-sdk.md) | OpenAI Agents SDK：工具、Session、护栏、转交、人工确认、FastAPI 接口；Claude Agent SDK 对照 🎓 | 4~6 小时 |
| 26 | [2026 技术新动向](docs/26-whats-new-2026.md) | AI / 后端 / 全栈的新概念与新版本，标注成熟度 | 1~2 小时 |
| **附录** | | | |
| 27 | [VS Code 插件推荐](docs/27-vscode-extensions.md) | 必装插件（01 章时先装第 1~2 节）、SQLite/接口测试插件、代码架构可视化插件 | 按需查阅 |
| 28 | [终端命令速查与实战](docs/28-terminal-cheatsheet.md) | 文件/进程/端口/管道组合拳、sqlite3 进阶（备份/导出）、危险命令清单 | 按需查阅 |

> 📐 **编号 = 阅读顺序**：以后新增章节会插到合适的位置，后面的章节整体顺延改号，保证你永远只需要"往下翻"。
>
> 🎨 想先玩前端？HTML/CSS（14、15 章）没有后端依赖，可以提前看；从 17 章开始需要 07 章的后端 demo 能跑起来。

> 💡 学习方法建议：**每章边读边敲代码**（不要复制粘贴）；从 02 章开始每章练习完成后 `git commit` 一次；
> 读完 07 章一定把 [demo/](demo/) 完整跑一遍，08、09 章会带你解锁 demo 里的"生产四件套"。

## 学完之后：毕业项目路线

1. **热身**（17 章终极练习）：从零实现「规则版聊天小助手」——`POST /chat` 按关键词挑工具（报时 / 计算器 / 记笔记）并回复、`GET /chat` 查聊天记录，配一个聊天页面（14 章第 6 节的原型，18 章再用 Vue 重写）
2. **正餐**（24~25 章）：先不用任何框架，手写一个记得你是谁的 Agent（24 章）；再用官方 SDK 做一个能操作 Todo API、带护栏和人工确认的助手（25 章）
3. **上桌**：用 02 章的 Git 管理它、13 章的 Docker Compose 打包、12 章的方式部署它，做成你自己的产品

这就是「学以致用」的完整路线 🎉

## 目录结构

```
learning_from_claude/
├── README.md            ← 你在这里
├── handbook.html        ← 交互式速查手册（200+ 条目，可搜索）
├── docs/                ← 28 章深度文档 + VitePress 站点配置
│   ├── 01~03  基础工具（Python / Git / 日志与调试）
│   ├── 04~07  后端主线（FastAPI / SQLite / 整合实战）
│   ├── 08~13  工程化落地（配置 / 工程化 / 测试 / 代码组织 / 部署 / Poetry 与 Docker）
│   ├── 14~20  前端开发（HTML / CSS / JS / Vue / 工程组织 / Apple 设计）
│   ├── 21     全栈进阶（登录认证）
│   ├── 22~26  AI 开发（Agent / AI 编程助手 / 两个 Agent 项目实践 / 2026 新动向）
│   ├── 27~28  附录（VS Code 插件 / 终端命令速查）
│   └── _archive/  已隐藏的旧音频项目章节（不参与构建）
└── demo/                ← 可运行的 Todo CRUD API（带生产四件套）
    ├── README.md        ← 运行步骤
    ├── requirements.txt
    ├── .env.example     ← 配置模板（复制为 .env 使用）
    ├── app/
    │   ├── main.py      ← 路由 + 日志/中间件/异常兜底/lifespan
    │   ├── config.py    ← pydantic-settings 配置
    │   ├── database.py
    │   └── schemas.py
    └── frontend/        ← 原生 JS 前端页面（对应 17 章，直接双击打开）
        ├── index.html   ← 结构（14 章）
        ├── style.css    ← 样式（15 章）
        └── app.js       ← 行为：fetch 调用 Todo API（16/17 章）
```

## 网站开发与部署（VitePress）

```bash
npm install            # 首次
npm run docs:dev       # 本地开发，http://localhost:5173
npm run docs:build     # 构建（产物在 docs/.vitepress/dist）
npm run docs:preview   # 本地预览构建结果
```

**发布到 GitHub Pages（只需配置一次）：**

1. 以本目录为仓库根 `git init`，推送到 GitHub
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**
3. 之后每次 `git push`，[.github/workflows/deploy.yml](.github/workflows/deploy.yml) 自动构建并部署


## License

CC BY-NC 4.0 (Non-Commercial Use)
