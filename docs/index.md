---
layout: home

hero:
  name: AI 全栈学习手册
  text: FastAPI · SQLite · Python 后端 · AI Agent
  tagline: 为 0 基础学习者准备的「学习 + 速查 + 实践」系统，像读一本书一样从零到部署
  image:
    src: /logo.svg
    alt: AI 全栈学习手册
  actions:
    - theme: brand
      text: 开始学习 →
      link: /01-python-backend-basics
    - theme: alt
      text: Code Search 速查手册
      link: /handbook.html
      target: _blank

features:
  - icon: 📖
    title: 系统学习
    details: 28 章深度教程：后端 → 工程化 → 前端 → AI Agent → 从 0 写 Agent 项目实践，外加 2026 技术新动向。每章包含学习目标、完整代码示例、常见错误排查表和小练习。
    link: /01-python-backend-basics
    linkText: 从第 01 章开始
  - icon: 🔍
    title: 日常速查
    details: 200+ 条速查卡片，覆盖 Python / FastAPI / SQLite / Git / 前端三件套 / 工具链 / AI Agent，支持中英文关键词搜索、代码一键复制。
    link: /handbook.html
    linkText: 打开 Code Search
    target: _blank
  - icon: 🛠
    title: 动手实践
    details: 可运行的 Todo 全栈 demo（前后端齐备、带生产四件套），加上 24~25 章：从 0 手写带记忆的 Agent、用官方 SDK 做能操作 Todo API 的 Agent。
    link: /24-agent-from-scratch
    linkText: 查看项目实践
---

## 推荐学习路线

**按编号从 01 读到 28 就是推荐顺序**——侧边栏、页底"下一页"、下面的表格三者完全一致；
每一章只依赖它前面的章节，不会出现"先翻到后面去看一眼"的情况。

```
基础工具        后端主线              工程化落地                前端开发
──────────     ────────────────     ──────────────────     ──────────────────
01 Python  ──▶ 04 FastAPI 入门  ──▶ 08 配置与环境变量   ──▶ 14 HTML  15 CSS
02 Git         05 SQLite 基础        09 FastAPI 工程化         16 JavaScript
03 日志调试    06 FastAPI 进阶       10 测试与结构             17 JS 联调 ★
               07 整合实战 ★         11 后端代码组织           18 Vue 3
                                     12 部署入门               19 前端工程组织
                                     13 Poetry 与 Docker       20 Apple 设计美学
                                                                    │
         ┌──────────────────────────────────────────────────────────┘
         ▼
全栈进阶               AI 开发                                        附录（随时查）
─────────────         ───────────────────────────────────────       ───────────────
21 登录与认证   ──▶   22 AI Agent → 23 AI 编程助手与 Harness         27 VS Code 插件
                      24 手写记忆 Agent 🎓 → 25 SDK Agent 🎓          28 终端命令速查
                      26 2026 技术新动向
```

| 顺序 | 章节 | 内容 | 预计时间 |
|---|---|---|---|
| **基础工具** | | | |
| 01 | [Python 后端基础](/01-python-backend-basics) | venv、类型注解、字典列表、异常、import | 2~3 小时 |
| 02 | [Git 版本控制](/02-git-basics) | init/add/commit、分支、撤销、GitHub | 2~3 小时 |
| 03 | [日志与调试](/03-logging-and-debugging) | logging 级别/文件/轮转、读 traceback、断点调试 | 3~4 小时 |
| **后端主线** | | | |
| 04 | [FastAPI 入门](/04-fastapi-basics) | 路由、路径/查询参数、请求体、/docs | 3~4 小时 |
| 05 | [SQLite 基础](/05-sqlite-basics) | SQL 增删改查、参数化查询、事务 | 3~4 小时 |
| 06 | [FastAPI 进阶](/06-fastapi-advanced) | Pydantic 校验、错误处理、CORS、Depends | 3~4 小时 |
| 07 | [整合实战](/07-fastapi-sqlite-crud) | 完整 CRUD API（与 demo 代码逐行对应） | 4~5 小时 |
| **工程化落地** | | | |
| 08 | [配置与环境变量](/08-config-and-env) | .env、pydantic-settings、密钥安全 | 2~3 小时 |
| 09 | [FastAPI 工程化](/09-fastapi-engineering) | 请求日志中间件、全局异常兜底、lifespan、后台任务 | 3~4 小时 |
| 10 | [测试与结构](/10-testing-and-structure) | curl、pytest、项目结构、进阶路线 | 2~3 小时 |
| 11 | [后端代码组织](/11-backend-engineering) | 分层思想、包结构、循环导入、service 层拆分时机 | 3~4 小时 |
| 12 | [部署入门](/12-deployment) | 生产运行、进程守护、Dockerfile、上线检查清单 | 3~4 小时 |
| 13 | [Poetry 与 Docker 入门](/13-poetry-and-docker) | 依赖管理（Poetry / uv）、Docker 镜像与容器、Docker Compose | 3~4 小时 |
| **前端开发** | | | |
| 14 | [HTML 基础](/14-html-basics) | 文档骨架、常用标签、语义化、表单 | 2~3 小时 |
| 15 | [CSS 基础](/15-css-basics) | 选择器、盒模型、Flex/Grid、响应式 | 3~4 小时 |
| 16 | [JavaScript 基础](/16-javascript-basics) | 变量函数、数组对象、DOM、事件（Python 对照讲解） | 3~4 小时 |
| 17 | [JS 网络与联调](/17-js-network-and-integration) | fetch、async/await、给 Todo API 写完整前端 ★ | 4~5 小时 |
| 18 | [Vue 3 入门](/18-vue-basics) | 响应式、指令、用 Vue 重写 Todo 页面 | 4~5 小时 |
| 19 | [前端工程组织](/19-frontend-engineering) | 文件夹分层、CSS 设计令牌、BEM 命名、JS 模块化（含 Vue 项目对照） | 3~4 小时 |
| 20 | [设计美学：Apple 风格](/20-apple-design) | HIG 三原则、8pt 留白、字阶、毛玻璃、Apple 风换肤实战 | 3~4 小时 |
| **全栈进阶** | | | |
| 21 | [用户登录与身份认证](/21-user-authentication) | 密码哈希、JWT、注册/登录接口、保护路由、前端令牌配合 | 4~5 小时 |
| **AI 开发** | | | |
| 22 | [AI Agent 开发](/22-ai-agents) | Agent 原理、Tool Use、MCP、Skill、LangChain、LangGraph、官方 Agent SDK | 4~6 小时 |
| 23 | [AI 编程助手与 Harness](/23-ai-coding-harness) | Harness 是什么、Claude Code 等工具、AGENTS.md、Hooks、安全底线 | 2~3 小时 |
| 24 | [项目实践①：手写带记忆的 Agent](/24-agent-from-scratch) | 不用框架：SQLite 短期/长期记忆、记忆工具、摘要压缩、离线测试 🎓 | 4~6 小时 |
| 25 | [项目实践②：用官方 SDK 写 Agent](/25-agent-with-sdk) | OpenAI Agents SDK：工具、Session、护栏、转交、人工确认、FastAPI 接口；Claude Agent SDK 对照 🎓 | 4~6 小时 |
| 26 | [2026 技术新动向](/26-whats-new-2026) | AI / 后端 / 全栈的新概念与新版本，标注成熟度 | 1~2 小时 |
| **附录** | | | |
| 27 | [VS Code 插件推荐](/27-vscode-extensions) | 必装插件（01 章时先装第 1~2 节）、SQLite/接口测试插件、代码架构可视化插件 | 按需查阅 |
| 28 | [终端命令速查与实战](/28-terminal-cheatsheet) | 文件/进程/端口/管道组合拳、sqlite3 进阶（备份/导出）、危险命令清单 | 按需查阅 |

> 📐 **编号 = 阅读顺序**：以后新增章节会插到合适的位置，后面的章节整体顺延改号，保证你永远只需要"往下翻"。
>
> 🎨 想先玩前端？HTML/CSS（14、15 章）没有后端依赖，可以提前看；从 17 章开始需要 07 章的后端 demo 能跑起来。

::: tip 学习方法建议
**每章边读边敲代码**（不要复制粘贴）；从 02 章开始每章练习完成后 `git commit` 一次；
读完 07 章一定把仓库里的 `demo/` 项目完整跑一遍，08、09 章会带你解锁 demo 里的"生产四件套"。
:::

## 三种使用方式

| 场景 | 用什么 | 怎么用 |
|---|---|---|
| 📖 **系统学习** | 左侧目录全部 28 章教程 | 按侧边栏顺序阅读，每章末尾有小练习 |
| 🔍 **日常速查** | 顶部导航 **Code Search** | 搜索中英文关键词，代码一键复制 |
| 🛠 **动手实践** | 仓库中的 `demo/` 目录 | 按 demo/README.md 的步骤跑起来，边学边改 |

## 学完之后

学完本系列，你将具备独立完成一个「前端 + FastAPI 后端 + SQLite 数据库」全栈应用，
并把它用 Git 管理、用 Docker 部署上线的完整能力——再加上 22 章的 AI Agent 知识地图和 24~25 章亲手写出的两个 Agent，
「后端 API + AI 能力」正是当下最有价值的全栈技能组合之一 🎉
