# 26 · 2026 技术新动向：AI、后端与全栈

> 本章目标：快速了解截至 **2026 年 12 月**，AI 应用开发、Python 后端和前端领域出现了哪些新概念、新版本，
> 知道哪些值得现在就学，哪些先"知道有这回事"就够了。
> 预计学习时间：1~2 小时（以阅读为主，每一项都附了出处，感兴趣再深入）。

> **怎么读这一章**：技术更新很快，本章每一条都标了**成熟度**：
> 🟢 已稳定，可以放心用；🟡 已发布但还在快速变化；🔵 了解概念即可，暂时不用学。
> 涉及具体版本的内容，请以官方文档为准。本书的写作时间是 2026 年 12 月。

---

## 速览

| 领域 | 新东西 | 成熟度 | 本书相关章节 |
|---|---|---|---|
| AI | Harness 工程：Agent = 模型 + Harness | 🟢 | 29 |
| AI | 上下文工程（Context Engineering） | 🟢 | 31 |
| AI | 官方 Agent SDK 成为主流 | 🟢 | 12、32 |
| AI | MCP 2026-07-28 版：无状态核心、扩展机制 | 🟡 | 12 |
| AI | Agent Skills 开放标准 | 🟡 | 12 |
| AI | A2A 1.0：Agent 之间的通信协议 | 🔵 | — |
| AI | 推理强度（effort）取代"思考 token 预算" | 🟢 | 31 |
| AI | 结构化输出、护栏、人工确认成为标配 | 🟢 | 32 |
| AI | Eval（评测）与 AI 可观测性 | 🟡 | 31、32 |
| 后端 | Python 3.14 / 3.15 | 🟢 | 01 |
| 后端 | uv 与 `pyproject.toml` 标准化 | 🟢 | 28 |
| 后端 | FastAPI / 认证库的新推荐写法 | 🟢 | 04、06、27 |
| 后端 | PostgreSQL 19 与 pgvector | 🟢 | 09、28 |
| 全栈 | Vite 8 + Rolldown | 🟢 | 17 |
| 全栈 | Vue 3.6 Vapor Mode | 🟡 | 17 |
| 全栈 | 现代 CSS：嵌套、容器查询、`:has()` | 🟢 | 14 |

---

## 1. AI 应用开发

### 1.1 Harness 工程：模型只是 Agent 的一部分 🟢

2025~2026 年最重要的认知变化是：**同一个模型，放进不同的"外壳"，效果差别巨大**。
业界常用一个公式描述它：**Agent = Model + Harness**。Harness 指模型之外的一切：循环、工具、上下文管理、权限、记忆、错误恢复、反馈回路。

- Claude Code、Codex 这类编程 Agent 之所以好用，很大程度上靠的是 harness 设计
- 对开发者来说，这意味着**工程能力比"写提示词"更重要**：你写的工具、测试、`AGENTS.md`，都是 harness 的一部分

> 详见 [23 章](23-ai-coding-harness.md)；24 章你亲手写的循环、记忆、安全阀，就是一个最小的 harness。

### 1.2 上下文工程（Context Engineering）🟢

"提示词工程"的升级版。模型的上下文窗口虽然已经到了百万 token 级别，但**放进去的东西越多，模型越容易分心，费用也越高**。
上下文工程关心的是：每一次调用，**放什么进去、按什么顺序、旧内容怎么压缩、什么时候去检索**。

常见手法：系统提示保持稳定（便于提示词缓存）、旧对话压缩成摘要、长期信息做成"按需检索"的工具、
工具返回的结果尽量精简、把大任务拆给子 Agent 各自用干净的上下文去做。24 章的记忆设计就是一个完整的例子。

### 1.3 官方 Agent SDK 与托管 Agent 🟢

各大模型厂商都推出了自家 Agent SDK（OpenAI Agents SDK、Claude Agent SDK、Google ADK、Microsoft Agent Framework），
概念高度统一：**Agent / Tool / Session / Handoff / Guardrail / Tracing**。

更进一步的是**托管 Agent**：循环和工具运行环境都由厂商托管，你只需要配置 Agent，比如 Anthropic 的 Claude Managed Agents（Beta）。
好处是不用自己部署，代价是按运行时间计费、数据保存在厂商那里。

> 详见 [22 章第 7 节](22-ai-agents.md) 和 [25 章](25-agent-with-sdk.md)。

### 1.4 MCP 2026-07-28：无状态的新版本 🟡

MCP（Model Context Protocol）在 2025 年 12 月被捐给了 Linux 基金会旗下的 **Agentic AI Foundation（AAIF）**，成为厂商中立的标准。
2026 年 7 月 28 日发布的新版规范有几个大变化：

- **无状态核心**：去掉了初始化握手，版本、身份、能力信息随每个请求一起发送。
  这让 MCP Server 能像普通 HTTP 接口一样部署在 Serverless / 边缘平台上（12 章的部署知识同样适用）
- **扩展机制**：可选功能以"扩展"形式单独演进，比如 **MCP Apps**（由 Server 提供交互界面）
- **废弃了一些旧功能**：Roots、Sampling、Logging 进入废弃流程（旧功能一般还会保留一段时间）
- **按固定节奏发布**：之后计划每年 3 月、9 月各发布一版

Python 官方 SDK `mcp` 也到了 2.x，`FastMCP` 改名为 `MCPServer`（22 章已更新）。

::: details 旧版：MCP 早期的"有状态会话"模型
2024~2025 年的 MCP 版本中，客户端和服务器要先完成一次 `initialize` 握手，建立会话，之后的请求都依赖这个会话状态。
这让服务器很难水平扩展，也是 2026 版改成无状态核心的主要原因。早期教程里的 `initialize` 流程、`Mcp-Session-Id` 等内容，看到时要知道它们属于旧版本。
:::

### 1.5 Agent Skills：可复用的"技能包" 🟡

Skill 是一个包含 `SKILL.md` 说明和脚本、模板等资源的文件夹，Agent 需要时才加载（渐进式加载）。
它最初由 Anthropic 提出，现在是开放标准（agentskills.io），多个 Agent 产品都能使用。
可以把它理解为"写给 Agent 看的操作手册 + 工具箱"。详见 22 章第 4 节。

### 1.6 A2A：Agent 和 Agent 之间怎么对话 🔵

**MCP 解决"Agent 怎么用工具"，A2A（Agent2Agent）解决"不同公司做的 Agent 之间怎么协作"**。
A2A 由 Google 发起，2025 年捐给 Linux 基金会，2026 年上半年发布了 1.0 版，主流云平台都已支持。

对初学者：知道这个概念即可。你在 25 章用的 Handoff 是**同一个程序内**的多 Agent 协作，A2A 是**跨网络、跨厂商**的版本。

### 1.7 推理模型：用"强度"代替"预算" 🟢

新一代模型普遍内置"先思考再回答"的能力，而且**由模型自己决定想多久**。以 Claude 为例：

- **自适应思考**（adaptive thinking）成为默认，开发者用 `effort` 参数（`low` / `medium` / `high` / `xhigh` / `max`）控制推理强度
- 简单任务用低强度（快、便宜），复杂的编程和 Agent 任务用高强度
- 模型的思考内容和产生它的对话**绑定**：把思考块发回 API 时，前面的对话不能被修改。所以 Agent 的历史最好"只追加、不修改"（24 章第 5.2 节）

::: details 旧版：用 budget_tokens 指定思考 token 预算
2025 年初的做法是 `thinking={"type": "enabled", "budget_tokens": 10000}`，由开发者手动指定模型最多能思考多少 token。
在最新的 Claude 模型上，这种写法已经不再被接受（会返回 400 错误），请改用自适应思考 + `effort`。
:::

### 1.8 产品级 Agent 的标配：结构化输出、护栏、人工确认、兜底 🟢

| 能力 | 解决什么问题 | 本书在哪用过 |
|---|---|---|
| 结构化输出 | 让模型按 JSON Schema / Pydantic 模型输出，程序直接读取 | 25 章 `output_type=TopicCheck` |
| 护栏（Guardrail） | 在输入/输出环节拦截不该处理的内容 | 25 章话题护栏 |
| 人工确认（Human-in-the-loop） | 删除、付款、发邮件等危险操作必须有人点头 | 25 章 `needs_approval` |
| 拒绝与兜底（Refusal / Fallback） | 模型出于安全原因拒绝时，优雅处理或自动换模型 | 24 章 `stop_reason == "refusal"`、第 8.1 节 |

### 1.9 Eval 与可观测性 🟡

**Eval（评测）**：准备一组固定的问题和"好答案的标准"，每次改了提示词、换了模型都跑一遍，用数字判断变好还是变坏。
它之于 Agent，就像 10 章的单元测试之于普通代码。单元测试检查"代码对不对"，Eval 检查"模型表现好不好"。

**可观测性**：OpenTelemetry 正在制定 **GenAI 语义约定**（`gen_ai.*` 属性），统一记录模型调用、token 用量、Agent 步骤。
截至 2026 年下半年它仍处于 **Development（未稳定）** 状态，但不少工具（包括一些编程 Agent）已经开始按它输出追踪数据。
现阶段的建议：先用好 SDK 自带的 Tracing（25 章）和 03 章的日志，等规范稳定后再统一迁移。

---

## 2. Python 后端

### 2.1 Python 3.14 与 3.15 🟢

**Python 3.14**（2025 年 10 月）中值得知道的：

| 特性 | 一句话 |
|---|---|
| **自由线程（free-threaded）版正式支持**（PEP 779） | 去掉 GIL 的 Python（`python3.14t`）从实验状态转为官方支持，多线程能真正并行跑 CPU 计算 |
| **模板字符串 t-string**（PEP 750） | `t"Hello {name}"` 返回一个 `Template` 对象而不是字符串，可以在拼接前做转义，例如防 SQL 注入、防 XSS |
| **注解延迟求值**（PEP 649 / 749） | 类型注解在用到时才求值，前向引用不再需要加引号 |
| `compression.zstd`（PEP 784） | 标准库内置 Zstandard 压缩 |
| `concurrent.interpreters`（PEP 734） | 在同一个进程里运行多个相互隔离的解释器 |

```python
# Python 3.14+：t-string 的值在拼接之前可以被检查和处理
name = "<script>"
template = t"Hello {name}"
print(type(template).__name__)   # Template
print(template.values)           # ('<script>',)
```

**Python 3.15**（2026 年 10 月 9 日发布）的亮点：

- **显式懒加载导入**（PEP 810）：`lazy import 模块名`，用到时才真正加载，命令行工具和大型应用启动更快
- **`frozendict` 内置类型**（PEP 814）：不可修改的字典
- **`sentinel` 内置类型**（PEP 661）：用来表示"没有传值"之类的特殊标记值
- **默认使用 UTF-8 编码**（PEP 686）：`open()` 不写 `encoding` 也默认 UTF-8，Windows 上的中文乱码问题少了一大类
- **Tachyon 采样分析器**（PEP 799）：不改代码、不重启，就能分析正在运行的 Python 进程慢在哪
- 官方 macOS 安装包默认附带自由线程版

> **该用哪个版本？** 新项目用 **3.13 或 3.14** 最稳妥：主流库都已支持。3.15 刚发布不久，
> 等你用的库（尤其是带 C 扩展的）都声明支持后再升级。FastAPI 最新版要求 **Python 3.11+**。

### 2.2 工具链：uv 与 pyproject.toml 🟢

- **uv** 已经成为很多新项目的默认选择：一个工具管 Python 版本、虚拟环境、依赖和锁文件，速度很快
- **`pyproject.toml` 统一了项目配置**：Poetry 2.x 也改用标准的 `[project]` 表；开发依赖有了标准写法 `[dependency-groups]`（PEP 735）
- **Ruff** 成为事实标准的 linter + formatter（11 章、27 章）

> 详见 [13 章](13-poetry-and-docker.md)。`requirements.txt` 依然能用，但新项目推荐 uv 或 Poetry。

### 2.3 FastAPI 与周边库的新推荐写法 🟢

本书在这次更新中已经改成了当前推荐的写法，这里汇总一下：

| 以前常见的写法 | 现在推荐 | 章节 |
|---|---|---|
| `pip install fastapi uvicorn` + `uvicorn main:app --reload` | `pip install "fastapi[standard]"` + `fastapi dev main.py` | 04 |
| `db = Depends(get_db)` | `Annotated[sqlite3.Connection, Depends(get_db)]` | 06 |
| `TestClient(app)` | `with TestClient(app) as client:`（会触发 lifespan） | 10 |
| passlib + bcrypt | **pwdlib + Argon2** | 27 |
| python-jose | **PyJWT** | 27 |
| `datetime.utcnow()` | `datetime.now(timezone.utc)` | 27 |
| `docker-compose` + `version:` 字段 | `docker compose` + 不写 `version` | 28 |

### 2.4 PostgreSQL 19 与向量检索 🟢

**PostgreSQL 19**（2026 年 11 月 19 日发布）：

- `REPACK (CONCURRENTLY)`：不阻塞读写地整理表、回收空间
- `pg_plan_advice` 扩展：引导查询计划器，让关键查询的执行计划更稳定
- `UPDATE` / `DELETE` 支持 `FOR PORTION OF`：方便处理"某段时间内有效"的数据（时态数据）
- 有外键检查时插入性能明显提升
- 安全方面：使用 MD5 密码认证会收到警告，应改用 SCRAM

> 生产环境的建议：大版本刚发布时，可以等第一个小版本（19.1）再升级。学习用 Docker 跑 `postgres:18` 或 `postgres:19` 都可以（13 章）。

**pgvector**：PostgreSQL 的向量扩展。把文本转成向量（embedding）存进数据库，就能做"按语义相似度搜索"。
24 章第 8 节说的"把关键词检索升级成向量检索"，最常见的做法就是 PostgreSQL + pgvector，不需要再引入一个单独的向量数据库。

---

## 3. 前端与全栈

### 3.1 Vite 8 + Rolldown 🟢

Vite 8（2026 年 3 月）把底层打包器统一换成了用 Rust 写的 **Rolldown**（2026 年 5 月发布 1.0），生产构建明显变快。
对使用者来说几乎无感：`npm create vue@latest` 创建的项目照常使用，配置文件写法基本不变。

### 3.2 Vue 3.6 与 Vapor Mode 🟡

**Vapor Mode** 是 Vue 的一种新编译方式：不使用虚拟 DOM，直接生成操作真实 DOM 的代码，性能和包体积更好。
它是**按组件选择开启**的，和普通组件可以混用。

截至本书写作时，能查到的最新资料显示 Vue 3.6 仍处于 **RC（候选版）** 阶段，稳定版是 3.5.x。
学习 18 章的内容不受影响，因为 Vapor Mode 用的仍是同样的 `<script setup>` 和 Composition API 写法。
是否已发布稳定版，请查看 npm 上 `vue` 包的最新版本。

### 3.3 现代 CSS：很多以前要靠预处理器或 JS 的事，原生就能做 🟢

| 特性 | 作用 | 示例 |
|---|---|---|
| **CSS 嵌套** | 像 Sass 一样在规则里写子规则 | `.card { & .title { font-weight: 600; } }` |
| **容器查询** | 按**父容器**宽度而不是屏幕宽度来调整样式，组件真正"自适应" | `@container (min-width: 400px) { ... }` |
| **`:has()`** | "父选择器"：根据子元素状态改变父元素样式 | `.todo:has(input:checked) { opacity: .5; }` |
| `backdrop-filter` | 毛玻璃效果，Safari 18 起不再需要 `-webkit-` 前缀 | 20 章 Liquid Glass |

这些特性在主流浏览器中都已支持，可以直接在 15 章的练习里使用。

---

## 4. 给初学者的学习建议

**现在就值得投入的**（按顺序）：

1. **把基础打牢**：HTTP、SQL、Python、测试。新工具层出不穷，但 01~10 章的内容十年内都不会过时
2. **会用 AI 编程助手，并且会验证它的产出**（23 章）：测试和代码审查能力比以往更重要
3. **亲手写一遍 Agent 循环和记忆**（24 章），再用一个官方 SDK 做项目（25 章）
4. **工具链现代化**：uv、Ruff、Docker Compose（13 章）

**知道就行、暂时不用追的**：A2A、OpenTelemetry GenAI 约定的细节、自由线程 Python、Vapor Mode。
等你真的遇到"多个 Agent 跨服务协作""CPU 密集型多线程""前端性能瓶颈"这些问题时，再回来查。

> **一个判断新技术的简单方法**：看它解决的问题你现在有没有。没有，就先放进"知道有这回事"的清单。

---

## 延伸资源

**AI**：

- MCP 2026-07-28 版发布说明：<https://blog.modelcontextprotocol.io/posts/2026-07-28/>
- Anthropic：在 Claude 中支持 MCP 2026-07-28：<https://claude.com/blog/bringing-mcp-2026-07-28-to-claude>
- Agent Skills 开放标准：<https://agentskills.io>
- A2A 一周年（v1.0）：<https://opensource.googleblog.com/2026/04/a-year-of-open-collaboration-celebrating-the-anniversary-of-a2a.html>
- Anthropic：Effective context engineering for AI agents：<https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- OpenTelemetry GenAI 语义约定：<https://opentelemetry.io/docs/specs/semconv/gen-ai/>

**后端**：

- What's new in Python 3.15：<https://docs.python.org/3/whatsnew/3.15.html>
- What's new in Python 3.14：<https://docs.python.org/3/whatsnew/3.14.html>
- PostgreSQL 19 发布公告：<https://www.postgresql.org/about/news/postgresql-19-released-3449/>
- PostgreSQL 19 发行说明：<https://www.postgresql.org/docs/19/release-19.html>
- pgvector：<https://github.com/pgvector/pgvector>

**前端**：

- Vite 8 发布公告：<https://vite.dev/blog/announcing-vite8>
- Vue 发布记录：<https://github.com/vuejs/core/releases>

---

> 正文到此结束 🎉 后面是两章附录，随时查阅：[27 · VS Code 插件推荐](27-vscode-extensions.md)、[28 · 终端命令速查与实战](28-terminal-cheatsheet.md)。
