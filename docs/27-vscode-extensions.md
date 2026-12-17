# 27 · VS Code 插件推荐：把编辑器打造成趁手的兵器

> 本章目标：装好一套适合本书（Python 后端 + 前端三件套 + AI）的 VS Code 插件，每个都知道**怎么用、什么时候用**；
> 再玩两个"把代码画成图"的可视化插件，从更高的视角看懂项目。
> 预计学习时间：1~2 小时（边装边试）。本章是附录：第 1~2 节（安装方法和 Python 必装插件）建议在 01 章时就看，
> 其余插件可以学到对应章节时再回来装（表格里标了对应章节）；第 4 节的可视化插件需要先跑通 07 章的 demo。

---

## 学习目标

1. 会安装、禁用、卸载插件，知道怎么判断一个插件是否可信
2. 装好 Python 开发"必装四件套"，并开启保存时自动格式化
3. 会用插件直接查看 SQLite 数据库、在编辑器里发 HTTP 请求测接口
4. 会用 Git 可视化插件看提交历史
5. 会用架构可视化插件把 demo 项目"画"出来

---

## 1. 插件怎么装？怎么挑？

### 1.1 安装方式

- **图形界面**：左侧活动栏的「扩展」图标（`Cmd + Shift + X`）→ 搜索名字 → Install
- **命令行**（适合一次装多个）：

  ```bash
  code --install-extension charliermarsh.ruff     # 参数是插件 ID，在插件详情页的 "Identifier" 处查看
  code --list-extensions                          # 列出已装的插件
  ```

  如果提示 `code: command not found`：VS Code 里按 `Cmd + Shift + P` → 输入 *Shell Command: Install 'code' command in PATH*。

### 1.2 挑插件的安全意识（重要）

**VS Code 插件拥有和你一样的电脑权限**：能读写你的文件、能联网。2025 年起已出现多起"恶意插件偷取密钥"的事件。装之前看三样：

| 看什么 | 放心的信号 | 警惕的信号 |
|---|---|---|
| 发布者 | 带蓝色认证勾的官方发布者（Microsoft、GitHub、Anthropic 等） | 名字和知名插件只差一两个字母 |
| 安装量与评分 | 百万级安装、评价多 | 安装量很少、刚发布不久 |
| 源码 | 详情页有 GitHub 仓库链接、开源 | 没有源码、权限描述含糊 |

安装量少不一定是坏插件（新插件都是从 0 开始的），但这类插件请**先在练习项目里试用**，别在存有重要密钥的项目里装。

---

## 2. 必装：Python 开发四件套

| 插件 | ID | 干什么 |
|---|---|---|
| **Python** | `ms-python.python` | Python 支持的总入口：选解释器、跑代码、测试面板 |
| **Pylance** | `ms-python.vscode-pylance` | 智能补全、跳转定义、类型提示报错（01 章类型注解的"实时检查员"） |
| **Python Debugger** | `ms-python.debugpy` | 断点调试（03 章第 6.2 节用的就是它） |
| **Ruff** | `charliermarsh.ruff` | 格式化 + 代码检查二合一（11 章讲过 Ruff） |

装 Python 插件时会自动带上 Pylance 和 Python Debugger。

### 2.1 第一件事：选对解释器

右下角状态栏会显示当前用的 Python。点它（或 `Cmd + Shift + P` → *Python: Select Interpreter*），
选**项目里的 `.venv`**。选错了会出现"代码明明能运行，编辑器却满屏红线说找不到 fastapi"。

### 2.2 保存时自动格式化

`Cmd + Shift + P` → *Preferences: Open User Settings (JSON)*，加入：

```json
{
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff",
    "editor.formatOnSave": true,
    "editor.codeActionsOnSave": {
      "source.organizeImports": "explicit"
    }
  }
}
```

从此每次 `Cmd + S`，缩进、空格、引号自动统一，import 自动排序。
（前端文件同理用 Prettier，见 19 章第 6 节。）

---

## 3. 强烈推荐：后端开发效率插件

### 3.1 SQLite Viewer（`qwtel.sqlite-viewer`）：不用命令行看数据库

装好后，在资源管理器里**直接点击 `demo/todos.db`**，就会以表格形式打开，可以排序、筛选。
05 章的 `sqlite3` 命令行仍然要会，但日常"看一眼数据对不对"用它最快。

> 注意：它适合"看"。改数据请用 SQL 或接口，别在查看器里手改——你会绕过所有校验逻辑。

### 3.2 REST Client（`humao.rest-client`）：在编辑器里测接口

在 demo 里新建一个 `todos.http` 文件：

```http
### 新建待办
POST http://127.0.0.1:8000/todos
Content-Type: application/json

{"title": "learn rest client"}

### 查看全部
GET http://127.0.0.1:8000/todos

### 标记完成
PUT http://127.0.0.1:8000/todos/1
Content-Type: application/json

{"done": true}
```

每个 `###` 上方会出现一个 **Send Request** 链接，点一下右侧就显示响应。
它和 10 章的 curl、`/docs` 是同一件事，好处是**请求可以保存成文件、进 Git**，下次直接点。

> 喜欢图形界面的话，**Thunder Client**（`rangav.vscode-thunder-client`）是类似 Postman 的选择。

### 3.3 Error Lens（`usernamehw.errorlens`）：报错直接显示在行尾

不用再把鼠标悬停在红色波浪线上——错误信息直接以醒目的颜色写在那一行的末尾。新手看到错误更快，改得也更快。

### 3.4 Container Tools（`ms-azuretools.vscode-containers`）：可视化管理 Docker

配合 13 章使用：左侧出现容器面板，能看到所有镜像、容器、卷，右键即可启动/停止/查看日志/进入容器；
编辑 `Dockerfile` 和 `compose.yaml` 时有补全和检查。

::: details 旧版：Docker 插件（`ms-azuretools.vscode-docker`）
2025 年起微软把 Docker 插件的核心功能迁到了新的 **Container Tools** 插件（同时支持 Docker 和 Podman 等）。
旧的 Docker 插件仍可安装，但新功能都在 Container Tools 里，新装直接选它即可。
:::

### 3.5 Even Better TOML（`tamasfe.even-better-toml`）

给 `pyproject.toml`（13 章）加上语法高亮和格式检查，写错括号、引号立刻提示。

---

## 4. 有趣又实用：把代码"画"出来

读别人的项目时，最难的是"一上来不知道从哪看起"。下面几个插件能把代码结构画成图。

### 4.1 Git Graph（`mhutchie.git-graph`）：看懂分支历史

装好后点左下角状态栏的 **Git Graph**，提交历史和分支会画成一张彩色的"地铁线路图"：
哪里开了分支、哪里合并了，一目了然。02 章的 `git log --oneline`、`merge` 在这里都看得见。
点任意一个提交，可以看到它改了哪些文件。

> 想要更多功能（每行代码是谁、什么时候改的），可以再装 **GitLens**（`eamodio.gitlens`）。

### 4.2 Codebase Architecture Visualizer（`cubha.codebase-arch-viz`）：一键画出项目架构

**它能做什么**：静态分析你的项目，自动生成几张交互式架构图——路由层级（带 GET/POST 标记）、
页面与组件的关系、数据表与外键关系、每个接口的调用时序图。支持 FastAPI（会识别路由和 Pydantic 模型）。

**怎么用**：

1. 安装插件后，用 VS Code 打开 `demo/` 文件夹
2. 点击左侧活动栏出现的 **Codebase Viz** 图标 → **Analyze Project**
   （或 `Cmd + Shift + P` → *Codebase Viz: Analyze Project*）
3. 在生成的页面里切换不同的标签页查看各张图
4. 如果前后端是两个文件夹：都加进同一个工作区，Analyze 时先选前端项目，再选配对的后端项目

**几点说明**：

- 默认是纯本地静态分析，**不需要 API key**。插件里也提供"接入大模型增强分析"的选项，需要你自己填 key——学习阶段用不上，不建议开
- 它对数据表的识别基于 SQLAlchemy 模型；demo 用的是原生 `sqlite3`（05 章），所以数据表那张图可能是空的——这正好说明 ORM（10 章进阶路线）的一个好处：结构对工具"可见"
- 分析结果缓存在项目里的 `.codebase-viz/` 文件夹，记得加进 `.gitignore`
- 这是个人开发者的新插件（写作时安装量约 140），按第 1.2 节的建议先在练习项目里试用

**玩法建议**：先**自己在纸上画**一遍 demo 的结构（`app/` 下的四个文件 + 各个接口），再用插件生成，对比哪里画错了——这比直接看图收获大得多。

### 4.3 APISentry（`apisentry.apisentry-vscode`）：前后端接口"对账"

**它能做什么**：同时扫描前端的请求代码（`fetch`、Axios）和后端的路由（支持 FastAPI、Flask、Django REST Framework、Express），
找出两边**对不上**的地方，比如：

- 前端发的是 `POST`，后端这个路径只接受 `PUT`
- 前端请求了一个后端根本不存在的路径
- 请求体的字段和后端 Pydantic 模型不一致

这类错误正是 17 章"前后端联调"最常遇到的问题，平时要等到浏览器 Network 面板报 404/405/422 才发现。

**怎么用**：

1. 用 VS Code 打开同时包含前后端的文件夹（对 demo 来说就是 `demo/`，前端在 `frontend/`、后端在 `app/`）
2. 点击底部状态栏的 **APISentry** 盾牌图标，或 `Cmd + Shift + P` → *APISentry: Scan Workspace*
3. 在侧边栏的 **API Contract Guard** 面板查看结果，有问题的代码行会直接标出
4. 想看全部接口的对照表：*APISentry: Open Contract Explorer*

**几点说明**：

- 它主要面向 React / Next.js 项目设计，对 demo 这种原生 JS 前端的识别可能不完整；
  像 `` `${API}/todos/${id}` `` 这种拼接出来的 URL，静态分析不一定能还原。识别不出来不代表你的代码有问题
- 这是非常新的插件（写作时安装量不到 10），请按第 1.2 节的建议谨慎试用
- 实验：故意把 `demo/frontend/app.js` 里更新待办的 `PUT` 改成 `PATCH`，扫描一次，看它能不能抓到；记得改回来

### 4.4 其他画图插件

| 插件 | ID | 用途 |
|---|---|---|
| **Markdown Preview Mermaid Support** | `bierner.markdown-mermaid` | 在 Markdown 预览里渲染 Mermaid 流程图——用文字画架构图，能进 Git |
| **Draw.io Integration** | `hediet.vscode-drawio` | 新建 `.drawio.svg` 文件即可在编辑器里拖拽画图 |

---

## 5. 前端与日常顺手插件

| 插件 | ID | 用途 | 对应章节 |
|---|---|---|---|
| **Live Preview** | `ms-vscode.live-server` | 编辑器内预览 HTML，保存自动刷新（还能解决 ES Modules 不能用 file:// 打开的问题） | 14、19 章 |
| **Prettier** | `esbenp.prettier-vscode` | 前端代码格式化 | 19 章 |
| **Vue (Official)** | `Vue.volar` | `.vue` 文件的高亮、补全、类型检查 | 18 章 |
| **Code Spell Checker** | `streetsidesoftware.code-spell-checker` | 变量名、注释里的英文拼写检查（`recieve` → `receive`） | 全书 |
| **Todo Tree** | `Gruntfuggly.todo-tree` | 把代码里所有 `TODO` / `FIXME` 注释汇总成一棵树 | 全书 |
| **indent-rainbow** | `oderwat.indent-rainbow` | 每层缩进不同颜色，Python 缩进错误一眼看出 | 01 章 |
| **中文语言包** | `MS-CEINTL.vscode-language-pack-zh-hans` | 界面汉化（看英文教程时可以切回英文，方便对照菜单名） | — |

---

## 6. AI 编程插件

23 章讲的 AI 编程助手大多有 VS Code 插件：

| 插件 | ID | 说明 |
|---|---|---|
| **Claude Code for VS Code** | `anthropic.claude-code` | 在编辑器里使用 Claude Code，改动以 diff 形式展示，可逐块接受 |
| **GitHub Copilot Chat** | `GitHub.copilot-chat` | Copilot 的聊天与 Agent 模式（有免费额度） |

> 用法和安全底线见 [23 章](23-ai-coding-harness.md)。一个建议：**刚开始学的前几周少用行内自动补全**。
> 它补得太顺手，你会失去"自己想出下一行"的练习机会。卡住了再问 AI 聊天，效果更好。

---

## 7. 让团队用同一套插件：extensions.json

在项目里建 `.vscode/extensions.json`，别人打开项目时 VS Code 会弹窗提示"安装推荐插件"：

```json
{
  "recommendations": [
    "ms-python.python",
    "charliermarsh.ruff",
    "qwtel.sqlite-viewer",
    "humao.rest-client",
    "usernamehw.errorlens"
  ]
}
```

> 02 章的 `.gitignore` 模板忽略了整个 `.vscode/`。想共享这个文件的话，把那一行改成：
> `.vscode/*` 加上 `!.vscode/extensions.json`（意思是"忽略 .vscode 下的所有文件，但这一个除外"）。

---

## 常见错误与排查

| 现象 | 原因 | 解决 |
|---|---|---|
| 满屏红线"Import fastapi could not be resolved"，但代码能运行 | 编辑器选错了解释器 | 第 2.1 节：选项目里的 `.venv` |
| 保存时没有自动格式化 | 没设默认格式化器 / 没装 Ruff 插件 | 检查第 2.2 节的设置；状态栏看当前格式化器 |
| 格式化器打架（保存后格式来回变） | 装了多个同类插件（如 Black 和 Ruff） | 只保留一个，并在设置里指定 `defaultFormatter` |
| `.http` 文件里没有 Send Request | 没装 REST Client / 请求之间没用 `###` 分隔 | 安装插件；每个请求前加 `###` |
| 可视化插件分析结果是空的 | 打开的文件夹层级不对 / 框架不在支持范围 | 直接打开包含代码的那一层（如 `demo/`）；查看插件说明里的支持列表 |
| VS Code 变得很卡 | 插件太多 | `Cmd + Shift + P` → *Developer: Show Running Extensions* 找出耗时的，禁用不常用的 |

---

## 小练习

1. 装好第 2 节四件套，选对解释器，开启保存时格式化。故意把 demo 的某个文件缩进搞乱，`Cmd + S` 看它被自动修好。
2. 用 SQLite Viewer 打开 `demo/todos.db`，再用 REST Client 写一个 `.http` 文件把五个 CRUD 接口都测一遍，边测边刷新查看器里的数据。
3. 用 Git Graph 看你的练习仓库：找到你开过的分支（02 章练习 3），看看它在图上长什么样。
4. 先在纸上画 demo 的架构，再用 Codebase Architecture Visualizer 生成，对比差异。
5. 用 APISentry 扫描 demo，按第 4.3 节的实验故意制造一个方法不匹配，看它能否发现。
6. 给你的练习仓库写一份 `.vscode/extensions.json`，并按第 7 节修改 `.gitignore` 让它能被提交。

> 下一章：[28 · 终端命令速查与实战](28-terminal-cheatsheet.md) —— 另一份随时查阅的附录。
