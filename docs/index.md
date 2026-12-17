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
    details: 可运行的 Todo 全栈 demo（前后端齐备、带生产四件套），加上 31~32 章：从 0 手写带记忆的 Agent、用官方 SDK 做能操作 Todo API 的 Agent。
    link: /31-agent-from-scratch
    linkText: 查看项目实践
---

## 推荐学习路线

```
基础工具              后端主线                        工程化落地
─────────            ─────────────────────────      ─────────────────
01 Python      ──▶   04 FastAPI 入门                08 配置与环境变量
02 Git               05 SQLite 基础          ──▶    09 FastAPI 工程化
03 日志与调试         06 FastAPI 进阶                10 测试与结构
28 Poetry/Docker     07 整合实战（跑 demo！）        11 部署入门
29 AI 编程助手                                       20 代码组织 · 27 登录认证
30 VS Code 插件                                          │
                                                         ▼
                              12 AI Agent 开发（进阶选修）· 33 2026 新动向
                                                         │
                                                         ▼
                              项目实践：31 手写带记忆的 Agent → 32 用官方 SDK 写 Agent
```

| 顺序 | 章节 | 内容 | 预计时间 |
|---|---|---|---|
| 01 | [Python 后端基础](/01-python-backend-basics) | venv、类型注解、字典列表、异常、import | 2~3 小时 |
| 02 | [Git 版本控制](/02-git-basics) | init/add/commit、分支、撤销、GitHub | 2~3 小时 |
| 03 | [日志与调试](/03-logging-and-debugging) | logging 级别/文件/轮转、读 traceback、断点调试 | 3~4 小时 |
| 04 | [FastAPI 入门](/04-fastapi-basics) | 路由、路径/查询参数、请求体、/docs | 3~4 小时 |
| 05 | [SQLite 基础](/05-sqlite-basics) | SQL 增删改查、参数化查询、事务 | 3~4 小时 |
| 06 | [FastAPI 进阶](/06-fastapi-advanced) | Pydantic 校验、错误处理、CORS、Depends | 3~4 小时 |
| 07 | [整合实战](/07-fastapi-sqlite-crud) | 完整 CRUD API（与 demo 代码逐行对应） | 4~5 小时 |
| 08 | [配置与环境变量](/08-config-and-env) | .env、pydantic-settings、密钥安全 | 2~3 小时 |
| 09 | [FastAPI 工程化](/09-fastapi-engineering) | 请求日志中间件、全局异常兜底、lifespan、后台任务 | 3~4 小时 |
| 10 | [测试与结构](/10-testing-and-structure) | curl、pytest、项目结构、进阶路线 | 2~3 小时 |
| 11 | [部署入门](/11-deployment) | 生产运行、进程守护、Docker、上线检查清单 | 3~4 小时 |
| 12 | [AI Agent 开发](/12-ai-agents) | Agent 原理、Tool Use、MCP、Skill、LangChain、LangGraph、官方 Agent SDK | 4~6 小时 |
| 13 | [HTML 基础](/13-html-basics) | 文档骨架、常用标签、语义化、表单 | 2~3 小时 |
| 14 | [CSS 基础](/14-css-basics) | 选择器、盒模型、Flex/Grid、响应式 | 3~4 小时 |
| 15 | [JavaScript 基础](/15-javascript-basics) | 变量函数、数组对象、DOM、事件（Python 对照讲解） | 3~4 小时 |
| 16 | [JS 网络与联调](/16-js-network-and-integration) | fetch、async/await、给 Todo API 写完整前端 ★ | 4~5 小时 |
| 17 | [Vue 3 入门](/17-vue-basics) | 响应式、指令、用 Vue 重写 Todo 页面 | 4~5 小时 |
| 18 | [前端工程组织](/18-frontend-engineering) | 文件夹分层、CSS 设计令牌、BEM 命名、JS 模块化（含 Vue 项目对照） | 3~4 小时 |
| 19 | [设计美学：Apple 风格](/19-apple-design) | HIG 三原则、8pt 留白、字阶、毛玻璃、Apple 风换肤实战 | 3~4 小时 |
| 20 | [后端代码组织](/20-backend-engineering) | 分层思想、包结构、循环导入、service 层拆分时机（属「工程化落地」组，学完 10 章即可读） | 3~4 小时 |
| 27 | [用户登录与身份认证](/27-user-authentication) | 密码哈希、JWT、注册/登录接口、保护路由、前端令牌配合（属「工程化落地」组，排在 20 章之后）| 4~5 小时 |
| 28 | [Poetry 与 Docker 入门](/28-poetry-and-docker) | 依赖管理（Poetry / uv）、Docker 镜像与容器、Docker Compose（属「基础工具」组，学完 07 章再读效果最好） | 3~4 小时 |
| 29 | [AI 编程助手与 Harness](/29-ai-coding-harness) | Harness 是什么、Claude Code 等工具、AGENTS.md、Hooks、安全底线（属「基础工具」组） | 2~3 小时 |
| 30 | [VS Code 插件推荐](/30-vscode-extensions) | 必装插件、SQLite/接口测试插件、代码架构可视化插件（属「基础工具」组） | 1~2 小时 |
| 33 | [2026 技术新动向](/33-whats-new-2026) | AI / 后端 / 全栈的新概念与新版本，标注成熟度（属「进阶选修」组） | 1~2 小时 |
| 31 | [项目实践①：手写带记忆的 Agent](/31-agent-from-scratch) | 不用框架：SQLite 短期/长期记忆、记忆工具、摘要压缩、离线测试 🎓 | 4~6 小时 |
| 32 | [项目实践②：用官方 SDK 写 Agent](/32-agent-with-sdk) | OpenAI Agents SDK：工具、Session、护栏、转交、人工确认、FastAPI 接口；Claude Agent SDK 对照 🎓 | 4~6 小时 |
| 26 | [终端命令速查与实战](/26-terminal-cheatsheet) | 附录：文件/进程/端口/管道组合拳、sqlite3 进阶（备份/导出）、危险命令清单 | 按需查阅 |

> 🎨 **前端章节（13~17）无需按总编号顺序等待**——HTML/CSS 没有任何前置依赖，可与后端章节并行学习；
> 16 章需要后端 demo 能跑起来（07 章），17 章需要先完成 16 章。
>
> 📐 文件编号是**永久 ID**（只增不改），后加入的章节按内容归入对应分组，表格里标注了建议阅读位置。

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
并把它用 Git 管理、用 Docker 部署上线的完整能力——再加上 12 章的 AI Agent 知识地图和 31~32 章亲手写出的两个 Agent，
「后端 API + AI 能力」正是当下最有价值的全栈技能组合之一 🎉
