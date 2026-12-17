# 13 · Poetry 与 Docker 入门：管好依赖，打包环境

> 本章目标：用 **Poetry** 可靠地管理 Python 依赖，用 **Docker / Docker Compose** 把整个运行环境打包成"一条命令就能跑"。
> 预计学习时间：3~4 小时。前置：01（venv / pip）、07（demo 项目）、08（配置与环境变量）、12（Dockerfile）。
> 和 12 章的分工：12 章讲"怎么把 API 部署上线"，本章讲"开发时怎么用 Docker 让环境省心"，两章互相引用、不重复。

---

## 学习目标

1. 说清楚 `requirements.txt` 的局限，以及"锁文件"解决了什么问题
2. 会用 Poetry 2.x 新建项目、添加/删除依赖、区分开发依赖、运行命令
3. 看懂 `pyproject.toml` 和 `poetry.lock`，知道哪个该进 Git
4. 知道 **uv** 是什么、和 Poetry 怎么选
5. 理解 Docker 的镜像 / 容器 / 卷 / 端口映射，会用常用命令
6. 会写 `compose.yaml`，用 Docker Compose 一条命令启动 demo

---

## 1. requirements.txt 哪里不够用？

01 章的 `pip freeze > requirements.txt` 能用，但项目一大就会遇到这些问题：

| 问题 | 例子 |
|---|---|
| **只写包名不写版本，换台电脑装出来的版本不一样** | demo 的 `requirements.txt` 只写了 `fastapi`，今天装是 0.168，半年后可能是 0.2xx，行为可能变了 |
| **`pip freeze` 把间接依赖也混进来** | 你只装了 fastapi，freeze 出来 20 行，分不清哪些是你要的、哪些是它带进来的 |
| **开发工具和运行依赖混在一起** | pytest、ruff 只在开发时用，部署到服务器不需要 |
| **删一个包，它带进来的依赖不会一起删** | `pip uninstall fastapi` 后 starlette、pydantic 还留在环境里 |

现代工具的解法是两个文件：

```
pyproject.toml   ← 你手写的"意图"：我需要 fastapi，版本大于等于某某
poetry.lock      ← 工具生成的"快照"：精确到每个包（含间接依赖）的版本和哈希
```

**意图 + 快照**分开存：你只维护意图，快照保证"任何人、任何时候装出来都一模一样"。
前端的 `package.json` + `package-lock.json`（本仓库根目录就有）是同一个思路。

---

## 2. Poetry：依赖管理与打包工具

### 2.1 安装

Poetry 是一个**全局命令行工具**，不要装进项目的虚拟环境里。官方推荐用 `pipx` 安装（pipx 专门用来装这类全局 Python 工具）：

```bash
brew install pipx            # macOS（没有 Homebrew 的话见 https://pipx.pypa.io）
pipx ensurepath              # 把 pipx 的目录加进 PATH，执行后重开终端
pipx install poetry
poetry --version             # 看到 Poetry (version 2.x.x) 即成功
```

建议再加一个设置：让虚拟环境建在项目目录里的 `.venv`（和 01 章习惯一致，VS Code 也能自动识别）：

```bash
poetry config virtualenvs.in-project true
```

### 2.2 新建项目

```bash
mkdir todo-api && cd todo-api
poetry init -n --python ">=3.11"      # -n = 不逐项提问，直接生成 pyproject.toml
```

生成的 `pyproject.toml`（Poetry 2.x 起使用 Python 官方统一的 `[project]` 格式）：

```toml
[project]
name = "todo-api"
version = "0.1.0"
description = ""
authors = [{ name = "Your Name", email = "you@example.com" }]
readme = "README.md"
requires-python = ">=3.11"
dependencies = []

[build-system]
requires = ["poetry-core>=2.0.0,<3.0.0"]
build-backend = "poetry.core.masonry.api"
```

**做 Web 应用（不发布成库）时，手动加上这两行**，告诉 Poetry "这个项目本身不是一个要安装的包，只管依赖"：

```toml
[tool.poetry]
package-mode = false
```

> 不加的话，`poetry install` 会提示找不到要安装的包（因为没有和项目同名的文件夹）。

### 2.3 添加和删除依赖

```bash
poetry add fastapi uvicorn pydantic-settings     # 运行依赖
poetry add --group dev pytest httpx2 ruff          # 开发依赖（只在开发时需要）

poetry remove httpx --group dev                   # 删除（它带进来的间接依赖也会一起清掉）
```

`add` 之后 `pyproject.toml` 自动变成这样：

```toml
[project]
# ...
dependencies = [
    "fastapi (>=0.168.1,<0.169.0)",
    "uvicorn (>=0.58.0,<0.59.0)",
    "pydantic-settings (>=2.16.4,<3.0.0)",
]

[dependency-groups]          # 开发依赖分组（Python 官方标准 PEP 735 的写法）
dev = [
    "pytest (>=9.2.0,<10.0.0)",
    "ruff (>=0.17.7,<0.18.0)",
]
```

> 版本号是写作时（2026 年 12 月）的值，你执行时会不一样，这很正常。
> `>=0.168.1,<0.169.0` 的意思：允许装补丁更新，但不自动跨小版本——0.x 阶段的库小版本也可能有不兼容的改动。

同时生成了 `poetry.lock`，里面是每一个包的精确版本。

### 2.4 安装与运行

```bash
poetry install                  # 按 poetry.lock 精确安装（别人 clone 你的项目后第一件事）
poetry install --only main      # 只装运行依赖，不装 dev 组（部署时用）

poetry run fastapi dev main.py  # 在项目的虚拟环境里运行命令，不需要先激活
poetry run pytest

eval $(poetry env activate)     # 想像 01 章那样"激活"环境，用这条（Poetry 2.x 写法）
```

::: details 旧版：`poetry shell`（Poetry 1.x）
```bash
poetry shell       # 1.x：打开一个已激活虚拟环境的子 shell
```
Poetry 2.0（2025 年 1 月）把 `shell` 命令移出了核心，改用 `poetry env activate`（它会打印激活命令，
配合 `eval $(...)` 执行）。一定要用 `shell` 的话需要额外安装插件 `poetry-plugin-shell`。
同理，`poetry export`（导出 requirements.txt）在 2.x 也需要插件 `poetry-plugin-export`。

旧版的 `pyproject.toml` 也长得不一样，依赖写在 `[tool.poetry.dependencies]` 下，开发依赖写在
`[tool.poetry.group.dev.dependencies]` 下。Poetry 2.x 依然能读这种格式，但新项目请用上面的 `[project]` 写法。
:::

### 2.5 其他常用命令

```bash
poetry show --tree          # 依赖树：谁依赖谁一目了然
poetry show --outdated      # 哪些包有新版本
poetry update               # 在 pyproject.toml 允许的范围内升级，并更新 lock
poetry update fastapi       # 只升级某一个
poetry lock                 # 手动改了 pyproject.toml 后，重新生成 lock
poetry env info --path      # 虚拟环境在哪（VS Code 选解释器时用得上）
```

### 2.6 哪些文件进 Git？

| 文件 | 进 Git？ | 理由 |
|---|---|---|
| `pyproject.toml` | ✅ | 项目的依赖声明 |
| `poetry.lock` | ✅ **一定要** | 保证所有人、所有服务器装出一样的版本——这是用 Poetry 的意义 |
| `.venv/` | ❌ | 可以随时用 `poetry install` 重建（02 章的 `.gitignore` 已包含） |

---

## 3. uv：2026 年更常见的另一个选择

**uv**（由 Ruff 的作者 Astral 开发，Rust 编写）在 2024~2026 年迅速普及，很多新项目和官方文档
（包括 FastAPI、Claude Agent SDK 的文档）都把它当作首选示例。它和 Poetry 做的事几乎一样，还多了"自动下载 Python"的能力：

```bash
brew install uv                  # 或 curl -LsSf https://astral.sh/uv/install.sh | sh

uv init --bare --python 3.13     # 新建 pyproject.toml（没装 3.13 会自动下载）
uv add fastapi                   # ≈ poetry add
uv add --dev pytest              # ≈ poetry add --group dev
uv sync                          # ≈ poetry install（按 uv.lock 安装）
uv run pytest                    # ≈ poetry run
```

| 对比 | Poetry | uv |
|---|---|---|
| 速度 | 正常 | 快很多（安装依赖常快 10 倍以上） |
| 管理 Python 版本本身 | 不管（要自己装 Python） | 管（`uv python install 3.14`） |
| 锁文件 | `poetry.lock` | `uv.lock` |
| 配置格式 | `pyproject.toml` 的 `[project]`（2.x） | 同样是 `[project]` |
| 成熟度 | 2018 年至今，大量老项目在用 | 较新，发展极快 |

**怎么选**：两者的 `pyproject.toml` 主体格式已经统一，学会一个，另一个十分钟就能上手。
加入的团队用哪个就用哪个；自己的新项目两个都可以，追求速度选 uv。本章以 Poetry 为主是因为它的命令语义最直白，适合理解概念。

---

## 4. Docker 核心概念（开发者视角）

12 章用"菜谱 / 冷冻便当 / 加热的那一份"类比了 Dockerfile / 镜像 / 容器。这里补全另外两个你每天都会碰到的概念：

| 概念 | 是什么 | 不懂它会怎样 |
|---|---|---|
| **端口映射** `-p 本机:容器` | 容器有自己独立的网络，要把容器端口"接"到本机上才能访问 | 服务明明在跑，浏览器就是打不开 |
| **卷（volume）** `-v 卷名:容器路径` | 容器外部的持久化存储，容器删了它还在 | 容器一删，数据库数据全没了 |
| **环境变量** `-e KEY=VALUE` | 向容器注入配置（08 章的那一套） | 只能把配置写死进镜像 |

安装：macOS 装 [Docker Desktop](https://www.docker.com/products/docker-desktop/)（个人学习免费）。
也可以用更轻量的 [OrbStack](https://orbstack.dev/) 或开源的 [Colima](https://github.com/abiosoft/colima)，命令完全一样。

### 4.1 先不写 Dockerfile：直接用别人做好的镜像

Docker 最立竿见影的用法是**不用安装就能用上一个软件**。比如你想试试 10 章提到的 PostgreSQL：

```bash
# 后台启动一个 PostgreSQL 17，密码 dev，端口接到本机 5432，数据存进 pgdata 卷
docker run -d --name my-pg -e POSTGRES_PASSWORD=dev -p 5432:5432 -v pgdata:/var/lib/postgresql/data postgres:17

docker ps                          # 看到 my-pg 在运行
docker exec -it my-pg psql -U postgres   # 进容器里打开数据库命令行（\q 退出）

docker stop my-pg && docker rm my-pg     # 用完删掉容器；数据还在 pgdata 卷里
```

不用在电脑上装任何数据库软件，删掉也不留垃圾——这就是开发时用 Docker 的最大好处。

### 4.2 常用命令速查

```bash
docker images                   # 本机有哪些镜像
docker ps -a                    # 所有容器（含已停止的）
docker logs -f <容器名>          # 实时看容器日志
docker exec -it <容器名> sh      # 进入容器内部的命令行（排查问题用）
docker volume ls                # 有哪些卷
docker system df                # Docker 占了多少磁盘
docker system prune             # 清理已停止的容器和无用镜像（⚠️ 会删东西，看清提示再确认）
```

---

## 5. Docker Compose：一条命令启动整套服务

真实项目往往不止一个容器（API + 数据库 + 缓存……）。每个都手敲一长串 `docker run` 参数很痛苦。
**Docker Compose 把这些参数写进一个 `compose.yaml` 文件**，然后一条命令全部启动。

### 5.1 给 demo 写一个 compose.yaml

先确认 `demo/` 下已经有 12 章第 3.2 节的 `Dockerfile` 和 `.dockerignore`，然后在 `demo/` 下新建 `compose.yaml`：

```yaml
services:
  api:                              # 服务名，随便起
    build: .                        # 用当前目录的 Dockerfile 构建镜像
    ports:
      - "8000:8000"                 # 等价于 docker run -p 8000:8000
    environment:                    # 等价于 -e（08 章的配置项）
      LOG_LEVEL: INFO
      DB_FILENAME: data/todos.db    # 让数据库文件落进下面挂载的卷里
    volumes:
      - todo-data:/code/data        # 等价于 -v todo-data:/code/data
    restart: unless-stopped         # 崩溃自动重启（12 章"进程守护"的 Docker 版）

volumes:
  todo-data:                        # 声明一个具名卷
```

```bash
cd demo
docker compose up -d --build     # 构建镜像并在后台启动（-d = detached）
docker compose ps                # 看服务状态
docker compose logs -f api       # 实时看 api 服务的日志
docker compose down              # 停止并删除容器（卷保留，数据还在）
docker compose down -v           # 连卷一起删（⚠️ 数据清空）
```

打开 <http://127.0.0.1:8000/docs>，和本地跑的效果一样；`down` 之后再 `up`，之前新建的待办还在。

### 5.2 加一个服务有多简单？

假设以后要把 SQLite 换成 PostgreSQL，只需在 `services:` 下再加一段，API 用服务名 `db` 就能访问它：

```yaml
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: dev
    volumes:
      - pgdata:/var/lib/postgresql/data
```

（同时在底部 `volumes:` 里加上 `pgdata:`。）Compose 会自动建一个内部网络，容器之间用**服务名**互相访问，
比如 API 里的数据库地址写 `db:5432`，不是 `127.0.0.1`。

::: details 旧版：`docker-compose`（带横杠）和 `version:` 字段
```bash
docker-compose up -d       # Compose V1：独立的 Python 程序，命令带横杠
```
```yaml
version: "3.8"             # 旧文件开头的版本号
services:
  ...
```
Compose V1 已于 2023 年停止维护，现在 Compose 是 Docker 自带的子命令 `docker compose`（空格）。
文件名推荐 `compose.yaml`（`docker-compose.yml` 仍能识别），开头的 `version:` 字段已废弃，写了会收到警告。
:::

---

## 6. 实战：Poetry 项目怎么写 Dockerfile

如果 demo 改用 Poetry 管理依赖（练习 2），Dockerfile 要改成按 `poetry.lock` 安装：

```dockerfile
FROM python:3.13-slim

# 容器本身就是隔离环境，不需要再建虚拟环境
ENV POETRY_VIRTUALENVS_CREATE=false \
    PIP_NO_CACHE_DIR=1

RUN pip install poetry

WORKDIR /code

# 先只复制依赖声明 —— 依赖没变时，下面这层安装会直接用缓存，构建飞快
COPY pyproject.toml poetry.lock ./
RUN poetry install --only main --no-root

COPY app/ ./app/
WORKDIR /code/app
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

> **要点**："先复制依赖文件、安装，再复制代码"这个顺序是 Dockerfile 的头号优化技巧（12 章也是这样写的）。
> 改了业务代码重新构建时，耗时最长的"安装依赖"这一步会命中缓存，几秒就构建完。

---

## 常见错误与排查

| 现象 | 原因 | 解决 |
|---|---|---|
| `poetry: command not found` | pipx 的目录不在 PATH | `pipx ensurepath` 后重开终端 |
| `poetry add fastapi` 报 Python 版本不兼容 | 项目声明支持的 Python 版本比库要求的低（最新 FastAPI 要求 ≥3.11） | 把 `requires-python` 改成 `">=3.11"`，再 `poetry lock` |
| `poetry install` 提示找不到要安装的包 | 应用项目没关 package mode | `[tool.poetry]` 下加 `package-mode = false` |
| `The command "shell" does not exist` | Poetry 2.x 移除了 shell | 用 `eval $(poetry env activate)` 或 `poetry run` |
| VS Code 找不到 Poetry 装的包 | 编辑器用的是别的解释器 | 命令面板 → *Python: Select Interpreter* → 选项目里的 `.venv` |
| `Cannot connect to the Docker daemon` | Docker Desktop 没启动 | 打开 Docker Desktop（或 `colima start`） |
| `port is already allocated` | 本机端口被占（可能是本地 uvicorn 还开着） | 关掉占用者（附录 28 章的三步剧本），或改成 `"8001:8000"` |
| `docker compose down` 后数据没了 | 用了 `down -v`，或数据库文件没放进卷 | 确认 `DB_FILENAME` 指向卷挂载的目录 |

---

## 小练习

1. 用 Poetry 新建一个空项目，`add` 上 fastapi 和 pytest（dev 组），对照本章看懂生成的 `pyproject.toml`。
   然后 `poetry show --tree`，数一数 fastapi 带进来了多少个间接依赖。
2. 把 demo 复制一份改用 Poetry 管理：用 `poetry add` 加入 `requirements.txt` 里的三个包，
   删掉 `requirements.txt`，用 `poetry run uvicorn main:app --reload`（在 app/ 目录下）跑通。
3. 用 uv 把练习 2 再做一遍，对比 `poetry install` 和 `uv sync` 的耗时。
4. 按第 5 节给 demo 写 `compose.yaml`，`up` 起来新建两条待办，`down` 再 `up`，确认数据还在；
   再 `down -v`，确认数据被清空——亲手理解"卷"。
5. （挑战）按第 5.2 节在 compose 里加一个 PostgreSQL 服务，用 `docker compose exec db psql -U postgres` 连上它。

> 工程化落地到此结束，后端部分告一段落。
>
> 下一章：[14 · HTML 基础](14-html-basics.md) —— 开始前端篇：给你的 API 做一个看得见、点得动的页面。
