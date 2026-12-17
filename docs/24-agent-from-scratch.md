# 24 · 项目实践①：从 0 手写一个带记忆的 Agent

> 本章目标：**不用任何 Agent 框架**，只用 Anthropic 官方 SDK + Python 标准库 + SQLite，
> 写一个"记得你是谁、记得你们聊过什么"的命令行学习助手，并为它写好离线测试。
> 预计学习时间：4~6 小时。前置：[05 SQLite](05-sqlite-basics.md)、[10 测试](10-testing-and-structure.md)、
> [22 章第 1~2 节](22-ai-agents.md)（尤其是 2.3 节的手写 Agent 循环）。

> **本章和 22 章的分工**：22 章 2.3 节教你"Agent 循环长什么样"，用的是一次性的天气例子。
> 本章**不重复循环原理**，而是把重点放在一个真实 Agent 绕不开的问题上：**记忆**。
> 用框架实现同样的事情，是下一章 [25](25-agent-with-sdk.md) 的内容，学完可以对照着看。
>
> 💡 如果你做过 17 章练习 4 的规则版小助手，会发现本章的"记住 / 查笔记"工具是它的老朋友——
> 区别是：以前靠你的 if/elif 判断"该不该记"，现在交给模型自己决定。

---

## 学习目标

1. 理解"模型本身没有记忆"，Agent 的记忆全是**你的代码**塞进上下文的
2. 分清三种记忆：工作记忆、短期记忆（对话历史）、长期记忆（事实）
3. 用 SQLite 实现会话历史的持久化：程序重启后接着聊
4. 用"工具"让模型自己决定**记什么、查什么、忘什么**
5. 上下文太长时，用"摘要"压缩旧对话
6. 用假的客户端给 Agent 写**不花钱、不联网**的自动化测试

---

## 1. 模型是"金鱼"：记忆从哪里来？

先做个实验：用 22 章 1.1 节的代码连续调用两次，第一次说"我叫小林"，第二次问"我叫什么？"——
模型答不上来。因为 **Messages API 是无状态的**：每次请求都是一张白纸，模型只能看到**这一次请求里你发给它的内容**。

所以，所谓"Agent 的记忆"，本质就一句话：

> **在每次请求前，把"它应该记得的东西"挑出来，放进 `system` 和 `messages` 里。**

挑什么、怎么存、放不下了怎么办——这就是本章要写的代码。业界把这件事叫做
**上下文工程（Context Engineering）**：上下文窗口是有限的"工作台"，要放最有用的东西上去。

### 1.1 三种记忆

| 记忆 | 类比 | 存在哪 | 本章怎么实现 |
|---|---|---|---|
| **工作记忆** | 正在演草稿 | 一次提问内的 `messages` 列表（含工具调用） | 循环里的局部变量，问完即丢 |
| **短期记忆** | 今天聊过的内容 | 某个会话的对话历史 | SQLite `messages` 表，按 `session_id` 区分 |
| **长期记忆** | 你对一个朋友的了解 | 跨会话的事实（名字、偏好、目标） | SQLite `facts` 表 + `remember/recall/forget` 工具 |

再加一个"短期记忆太长了"的处理办法：**摘要**——把旧对话压缩成一小段话，存进 `summaries` 表。

### 1.2 整体流程

```text
用户输入
   │
   ▼
① 读长期记忆（最近的事实）+ 旧对话摘要 ──► 拼进 system
② 读短期记忆（未压缩的对话历史）     ──► 放进 messages
   │
   ▼
③ Agent 循环：调用模型 ⇄ 执行工具（remember / recall / forget 会读写 facts 表）
   │
   ▼
④ 得到最终回答 ──► 把"用户这句 + 助手这句"写入短期记忆
   │
   ▼
下一次提问前：短期记忆超过 20 条 ──► 旧的压缩成摘要
```

---

## 2. 准备项目

```bash
mkdir memory_agent && cd memory_agent
uv init --bare                      # 13 章讲过 uv；用 venv + pip 也完全可以
uv add anthropic
uv add --dev pytest
```

::: details 不用 uv：venv + pip 的写法
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install anthropic pytest
```
之后把下文的 `uv run python ...` 换成 `python ...`、`uv run pytest` 换成 `pytest` 即可。
:::

最终的文件结构（每个文件只管一件事，和 11 章的分层思路一致）：

```text
memory_agent/
├── memory.py       # 记忆层：SQLite 读写（不知道模型的存在）
├── tools.py        # 工具层：把记忆能力包装成模型能调用的工具
├── agent.py        # Agent 层：循环 + 拼上下文 + 摘要
├── cli.py          # 入口：命令行聊天
└── test_agent.py   # 离线测试
```

> 为什么要这样拆？**`memory.py` 完全不知道有 LLM 这回事**，所以能单独测试，
> 将来想把 SQLite 换成 PostgreSQL，也只改这一个文件。

---

## 3. 记忆层：memory.py

```python
"""记忆层：用 SQLite 同时保存"短期记忆"（对话历史）和"长期记忆"（事实）。"""
import sqlite3
from datetime import datetime, timezone


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class MemoryStore:
    def __init__(self, db_path: str = "memory.db"):
        self.conn = sqlite3.connect(db_path)
        self.conn.row_factory = sqlite3.Row      # 05 章：让查询结果能用列名取值
        self.conn.executescript("""
            CREATE TABLE IF NOT EXISTS messages (      -- 短期记忆：每一句对话
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role       TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
                content    TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS summaries (     -- 旧对话被压缩成的摘要
                session_id TEXT PRIMARY KEY,
                content    TEXT NOT NULL,
                upto_id    INTEGER NOT NULL            -- 摘要覆盖到哪条消息为止
            );
            CREATE TABLE IF NOT EXISTS facts (         -- 长期记忆：跨会话的事实
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                content    TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL
            );
        """)

    # ── 短期记忆 ────────────────────────────────────────────
    def add_turn(self, session_id: str, user_text: str, assistant_text: str) -> None:
        """一轮对话结束后，user 和 assistant 两句一起写入（保证总是成对出现）。"""
        with self.conn:                       # 事务：两条要么都写进去，要么都不写
            for role, text in (("user", user_text), ("assistant", assistant_text)):
                self.conn.execute(
                    "INSERT INTO messages (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
                    (session_id, role, text, _now()),
                )

    def _summary_row(self, session_id: str):
        return self.conn.execute(
            "SELECT content, upto_id FROM summaries WHERE session_id = ?", (session_id,)
        ).fetchone()

    def get_summary(self, session_id: str) -> str:
        row = self._summary_row(session_id)
        return row["content"] if row else ""

    def unsummarized(self, session_id: str) -> list[sqlite3.Row]:
        """还没被压缩进摘要的消息（按时间顺序）。"""
        row = self._summary_row(session_id)
        upto = row["upto_id"] if row else 0
        return self.conn.execute(
            "SELECT id, role, content FROM messages WHERE session_id = ? AND id > ? ORDER BY id",
            (session_id, upto),
        ).fetchall()

    def history(self, session_id: str) -> list[dict]:
        """转成 Messages API 需要的格式。"""
        return [{"role": r["role"], "content": r["content"]} for r in self.unsummarized(session_id)]

    def save_summary(self, session_id: str, content: str, upto_id: int) -> None:
        with self.conn:
            self.conn.execute(
                "INSERT INTO summaries (session_id, content, upto_id) VALUES (?, ?, ?) "
                "ON CONFLICT(session_id) DO UPDATE SET content = excluded.content, upto_id = excluded.upto_id",
                (session_id, content, upto_id),
            )

    # ── 长期记忆 ────────────────────────────────────────────
    def remember(self, fact: str) -> int:
        with self.conn:
            cur = self.conn.execute(
                "INSERT INTO facts (content, created_at) VALUES (?, ?) "
                "ON CONFLICT(content) DO NOTHING",           # 同一条事实不重复存
                (fact.strip(), _now()),
            )
        if cur.rowcount:                      # 真的插入了新行
            return cur.lastrowid
        return self.conn.execute("SELECT id FROM facts WHERE content = ?", (fact.strip(),)).fetchone()["id"]

    def recall(self, query: str, limit: int = 5) -> list[sqlite3.Row]:
        """最简单的检索：按关键词模糊匹配。（进阶：换成向量检索，见第 8 节）"""
        words = query.split() or [""]
        where = " OR ".join("content LIKE ?" for _ in words)
        params = [f"%{w}%" for w in words]
        return self.conn.execute(
            f"SELECT id, content FROM facts WHERE {where} ORDER BY id DESC LIMIT ?",
            (*params, limit),
        ).fetchall()

    def forget(self, fact_id: int) -> bool:
        with self.conn:
            cur = self.conn.execute("DELETE FROM facts WHERE id = ?", (fact_id,))
        return cur.rowcount > 0

    def recent_facts(self, limit: int = 10) -> list[sqlite3.Row]:
        return self.conn.execute(
            "SELECT id, content FROM facts ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
```

几个值得注意的设计：

- **三张表对应三种用途**：`messages` 存原话、`summaries` 存压缩后的旧对话、`facts` 存长期事实。
- **`add_turn` 成对写入，且用事务**（`with self.conn:`，05 章讲过）：Messages API 要求消息
  user / assistant 交替出现，如果只写进去半轮，下次读出来就会报错。
- **`upto_id` 是摘要的"书签"**：摘要覆盖到第几条消息，`unsummarized` 就只读之后的。旧消息并没有删除，
  想回看完整记录随时可以查。
- **`facts.content` 有 `UNIQUE` 约束** + `ON CONFLICT DO NOTHING`：模型重复记同一句话也不会存两份。
- **`recall` 故意写得很朴素**：按关键词 `LIKE` 匹配。真实产品会换成"向量检索"（第 8 节），但接口不变。
- 时间统一用 `datetime.now(timezone.utc)`（和 21 章一致）。

---

## 4. 工具层：tools.py——让模型自己决定记什么

最简单的长期记忆是"把每句话都存下来"，但那样很快就塞满了，还全是噪音。
更好的做法是**把"存"和"查"做成工具**，让模型判断：这句话值不值得记？这个问题需不需要翻记忆？

```python
"""工具层：把长期记忆的读写能力，以"工具"的形式交给模型。"""
from memory import MemoryStore

TOOLS = [
    {
        "name": "remember",
        "description": (
            "把一条关于用户的、长期有效的事实存入长期记忆，例如名字、偏好、目标、正在做的项目。"
            "当用户告诉你这类信息时调用。一次只存一条，用完整的一句话描述。"
            "不要存密码、API key 等敏感信息，也不要存一次性的闲聊内容。"
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "fact": {"type": "string", "description": "要记住的事实，例如：用户叫小林，正在学 FastAPI"},
            },
            "required": ["fact"],
        },
    },
    {
        "name": "recall",
        "description": (
            "按关键词搜索长期记忆。当问题可能依赖之前会话中用户说过的信息、"
            "而这些信息不在当前对话和系统提示的已知事实里时调用。"
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "空格分隔的关键词，例如：项目 数据库"},
            },
            "required": ["query"],
        },
    },
    {
        "name": "forget",
        "description": "删除一条长期记忆。当用户要求忘掉某件事，或某条记忆已经过时时调用。",
        "input_schema": {
            "type": "object",
            "properties": {
                "fact_id": {"type": "integer", "description": "要删除的记忆编号（已知事实列表里 # 后面的数字）"},
            },
            "required": ["fact_id"],
        },
    },
]


def run_tool(store: MemoryStore, name: str, args: dict) -> str:
    """执行一个工具，返回给模型看的文字结果。"""
    if name == "remember":
        fact_id = store.remember(args["fact"])
        return f"已记住（#{fact_id}）"
    if name == "recall":
        rows = store.recall(args["query"])
        if not rows:
            return "长期记忆里没有找到相关内容。"
        return "\n".join(f"#{r['id']} {r['content']}" for r in rows)
    if name == "forget":
        ok = store.forget(int(args["fact_id"]))
        return "已删除。" if ok else f"没有编号为 {args['fact_id']} 的记忆。"
    raise ValueError(f"未知工具：{name}")
```

> **要点**：工具的 `description` 就是你给模型写的"使用说明书"（22 章 2.2 节）。
> 这里写清了**什么时候该用**、**什么不该存**（密码、API key）——后者是隐私底线，别指望模型自己想到。

`run_tool` 遇到不认识的工具名会抛异常。异常不在这里处理，而是交给 Agent 层统一转成"工具出错"的结果，下一节会看到。

---

## 5. Agent 层：agent.py

```python
"""Agent 层：手写的 Agent 循环 + 记忆的读取、写入与压缩。"""
from memory import MemoryStore
from tools import TOOLS, run_tool

MODEL = "claude-opus-5-5"
MAX_HISTORY = 20      # 未压缩的消息超过这么多条，就触发摘要
KEEP_RECENT = 10      # 压缩时保留最近这么多条原文（必须是偶数，保证 user/assistant 成对）

SYSTEM_TEMPLATE = """你是一个有长期记忆的个人学习助手，用中文简洁地回答。

关于记忆：
- 用户告诉你关于他自己的、长期有效的信息（名字、偏好、目标、在做的项目）时，用 remember 工具存下来。
- 问题可能依赖以前会话里的信息、而下面的"已知事实"里没有时，先用 recall 工具查一查。
- 用户要求忘掉某件事时，用 forget 工具删除。
- 不要存储密码、API key 等敏感信息。

## 已知事实（长期记忆里最近的几条）
{facts}

## 更早对话的摘要
{summary}"""

SUMMARY_PROMPT = """下面是一段对话记录，以及之前的摘要（可能为空）。
请把它们合并成一份新的摘要，200 字以内，保留：用户的目标、做过的决定、还没解决的问题。
只输出摘要本身。

## 之前的摘要
{old}

## 新的对话记录
{transcript}"""


def text_of(response) -> str:
    """从回复里取出文字部分（回复里还可能有 thinking、tool_use 等其他类型的块）。"""
    return "".join(b.text for b in response.content if b.type == "text").strip()


class MemoryAgent:
    def __init__(self, client, store: MemoryStore, session_id: str = "default",
                 model: str = MODEL, max_turns: int = 8):
        self.client = client          # 传入 anthropic.Anthropic()；测试时传入假的客户端
        self.store = store
        self.session_id = session_id
        self.model = model
        self.max_turns = max_turns    # 安全阀：一次提问最多跟模型来回几轮

    def _build_system(self) -> str:
        facts = self.store.recent_facts()
        return SYSTEM_TEMPLATE.format(
            facts="\n".join(f"#{r['id']} {r['content']}" for r in facts) or "（暂无）",
            summary=self.store.get_summary(self.session_id) or "（暂无）",
        )

    def _maybe_summarize(self) -> None:
        """短期记忆太长时，把旧的部分压缩成摘要（只保留最近 KEEP_RECENT 条原文）。"""
        rows = self.store.unsummarized(self.session_id)
        if len(rows) <= MAX_HISTORY:
            return
        old_rows = rows[:-KEEP_RECENT]
        transcript = "\n".join(f"{r['role']}: {r['content']}" for r in old_rows)
        response = self.client.messages.create(
            model=self.model,
            max_tokens=2000,
            messages=[{"role": "user", "content": SUMMARY_PROMPT.format(
                old=self.store.get_summary(self.session_id) or "（无）",
                transcript=transcript,
            )}],
        )
        summary = text_of(response)
        if summary:                   # 摘要失败（比如被拒绝）就先不压缩，下次再试
            self.store.save_summary(self.session_id, summary, upto_id=old_rows[-1]["id"])

    def chat(self, user_input: str) -> str:
        self._maybe_summarize()
        system = self._build_system()                         # ① 读长期记忆 + 摘要
        messages = self.store.history(self.session_id)        # ② 读短期记忆
        messages.append({"role": "user", "content": user_input})

        for _ in range(self.max_turns):                       # ③ Agent 循环（22 章 2.3 节）
            response = self.client.messages.create(
                model=self.model,
                max_tokens=16000,
                system=system,
                tools=TOOLS,
                messages=messages,
            )

            if response.stop_reason == "refusal":             # 模型出于安全原因拒绝回答
                return "抱歉，这个请求我没法处理。"

            if response.stop_reason != "tool_use":            # 回答完了
                reply = text_of(response)
                self.store.add_turn(self.session_id, user_input, reply)   # ④ 写短期记忆
                return reply

            messages.append({"role": "assistant", "content": response.content})
            results = []
            for block in response.content:
                if block.type != "tool_use":
                    continue
                try:
                    output, is_error = run_tool(self.store, block.name, block.input), False
                except Exception as e:                        # 工具出错：告诉模型，让它自己调整
                    output, is_error = f"工具执行出错：{e}", True
                results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": output,
                    "is_error": is_error,
                })
            messages.append({"role": "user", "content": results})

        return f"（已达到最大轮数 {self.max_turns}，为安全起见停止。请换个问法再试。）"
```

对照第 1.2 节的流程图，`chat()` 里标了 ①~④ 四步。循环本身和 22 章 2.3 节一样，下面只讲**新增的部分**：

### 5.1 长期记忆的两条路：自动注入 + 按需检索

- **自动注入**：`_build_system()` 每次都把**最近 10 条**事实放进 system，模型不用调工具就"知道"。
- **按需检索**：更早的事实不注入，模型觉得需要时调用 `recall` 去查。

只用前者，事实一多就撑爆上下文；只用后者，模型经常"想不起来去查"。两者结合是最常见的做法。

### 5.2 短期记忆只存"最终的文字"

注意第 ④ 步：一轮问答结束后，只把**用户原话**和**助手的最终文字回答**写进数据库。
中间的工具调用、模型的思考过程（`thinking` 块）都不存。好处是：

1. **省 token**：工具调用的中间过程通常很长，下次提问时已经没用了。
2. **规则简单**：新一代 Claude 模型的思考块（`thinking`）和产生它的那段对话绑定，原样发回时前面的内容一个字都不能改。
   **在一轮问答之内**，我们只往 `messages` 末尾追加、不修改，所以思考块原样发回是安全的；
   **轮与轮之间**，历史里只有纯文字、没有思考块，所以每轮重新拼 system、压缩旧对话都不受影响。

> 想知道这条规则的细节，可以读 Anthropic 文档里关于 extended thinking 和 compaction 的部分（链接在章末）。
> 对初学者只需记住一句：**一次提问之内只追加、别修改；要裁剪历史，就在两次提问之间做。**

### 5.3 三道安全阀

| 情况 | 处理 | 为什么 |
|---|---|---|
| 模型一直要调工具 | `max_turns` 到了就停 | 防止死循环烧钱（OpenAI Agents SDK 默认也是 10 轮） |
| 工具抛异常 | 转成 `is_error: True` 的 `tool_result` 发回给模型 | 让模型知道出错了、自己换个方式，而不是整个程序崩掉 |
| `stop_reason == "refusal"` | 返回固定提示，这一轮不写入记忆 | 模型出于安全原因拒绝时 `content` 可能是空的，要先看 `stop_reason` 再取内容 |

### 5.4 摘要：短期记忆的"压缩"

`_maybe_summarize()` 在每次提问前检查：未压缩的消息超过 `MAX_HISTORY`（20 条）时，
把除了最近 `KEEP_RECENT`（10 条）之外的旧消息，连同旧摘要一起交给模型，合并成一份新摘要，并移动"书签" `upto_id`。

- `KEEP_RECENT` 必须是**偶数**：保证剩下的历史仍从 user 开始、user/assistant 交替。
- 摘要也是一次普通的模型调用，同样会失败（被拒绝、网络错误），所以失败时**不移动书签**，下次再试。
- 摘要必然丢信息。重要的事实应该由模型主动 `remember` 进长期记忆，而不是指望摘要记住。

---

## 6. 入口：cli.py

```python
"""命令行入口：python cli.py [会话名]"""
import sys

import anthropic

from agent import MemoryAgent
from memory import MemoryStore

HELP = "命令：/facts 查看长期记忆  /forget 编号 删除记忆  /quit 退出"


def main() -> None:
    session_id = sys.argv[1] if len(sys.argv) > 1 else "default"
    store = MemoryStore("memory.db")
    agent = MemoryAgent(anthropic.Anthropic(), store, session_id=session_id)
    print(f"会话：{session_id}。{HELP}")

    while True:
        try:
            user_input = input("\n你 > ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not user_input:
            continue
        if user_input == "/quit":
            break
        if user_input == "/facts":
            for r in store.recent_facts(limit=100):
                print(f"  #{r['id']} {r['content']}")
            continue
        if user_input.startswith("/forget "):
            ok = store.forget(int(user_input.split()[1]))
            print("  已删除" if ok else "  没有这条记忆")
            continue

        try:
            print(f"\n助手 > {agent.chat(user_input)}")
        except anthropic.APIError as e:            # 网络、限流、key 错误等
            print(f"\n[出错了] {e}")


if __name__ == "__main__":
    main()
```

运行前先准备好凭证（二选一）：

```bash
ant auth login                          # 浏览器登录 Claude Console，不用手动管理 key
# 或者：export ANTHROPIC_API_KEY="sk-ant-..."（在 platform.claude.com 创建，08 章讲过别写进代码）
```

> 如果你同时在用 Claude Code（23 章），它提示自己的 `/login` 快过期时，先在 Claude Code 里运行 `/login`，
> 否则它可能改用这个 `ant` 登录身份，按 Console 账号计费。

```bash
uv run python cli.py
```

一段真实的对话大概是这样的（模型的措辞每次会不同）：

```text
会话：default。命令：/facts 查看长期记忆  /forget 编号 删除记忆  /quit 退出

你 > 你好，我叫小林，在学 FastAPI，打算做一个记账 App
助手 > 你好小林！我已经记下了你的名字和目标……

你 > /facts
  #2 用户在做一个记账 App 的项目
  #1 用户叫小林，正在学习 FastAPI

你 > /quit
```

关掉程序，**换一个会话名**重新打开（相当于第二天开了个新对话）：

```bash
uv run python cli.py day2
```

```text
你 > 我的项目进行到哪了？用什么框架比较好？
助手 > 你在做记账 App，正在学 FastAPI，用 FastAPI + SQLite 起步就很合适……
```

新会话的短期记忆是空的，但长期记忆通过 system 注入了进来。打开 `memory.db`（用附录 27 章介绍的 SQLite Viewer 插件最方便），
三张表里的内容和你的对话一一对应。

---

## 7. 离线测试：test_agent.py

调用真实 API 的测试又慢、又花钱，而且模型每次的回答不一样，没法断言。解决办法是**依赖注入**
（06 章的 `Depends` 是同一个思想）：`MemoryAgent` 不自己创建客户端，而是由外面传进来。
测试时传一个"假客户端"，它按顺序吐出预先写好的回复，并记下收到的每个请求。

```python
"""离线测试：用假的客户端代替真实 API，不花钱、不联网、结果固定。"""
from types import SimpleNamespace as NS

import pytest

import agent as agent_module
from agent import MemoryAgent
from memory import MemoryStore


def text(t):
    return NS(type="text", text=t)


def tool_use(name, args, id="tu_1"):
    return NS(type="tool_use", name=name, input=args, id=id)


def reply(*blocks, stop="end_turn"):
    return NS(stop_reason=stop, content=list(blocks))


class FakeClient:
    """按顺序吐出预先写好的回复，并记录每次收到的请求。"""
    def __init__(self, responses):
        self.responses = list(responses)
        self.requests = []
        self.messages = self                 # 让 client.messages.create(...) 能调用

    def create(self, **kwargs):
        self.requests.append(kwargs)
        return self.responses.pop(0)


@pytest.fixture
def store():
    return MemoryStore(":memory:")          # 内存数据库：每个测试一个全新的


def test_plain_answer_is_saved_to_history(store):
    client = FakeClient([reply(text("你好！"))])
    bot = MemoryAgent(client, store)
    assert bot.chat("hi") == "你好！"
    assert store.history("default") == [
        {"role": "user", "content": "hi"},
        {"role": "assistant", "content": "你好！"},
    ]


def test_remember_then_new_session_sees_fact(store):
    client = FakeClient([
        reply(tool_use("remember", {"fact": "用户叫小林"}), stop="tool_use"),
        reply(text("好的，小林！")),
        reply(text("你是小林。")),
    ])
    MemoryAgent(client, store, session_id="s1").chat("我叫小林")
    assert [r["content"] for r in store.recent_facts()] == ["用户叫小林"]

    # 第二轮请求里带上了工具结果
    tool_result = client.requests[1]["messages"][-1]["content"][0]
    assert tool_result["type"] == "tool_result" and "已记住" in tool_result["content"]

    # 换一个会话（相当于第二天重新打开）：短期记忆是空的，但长期记忆在系统提示里
    MemoryAgent(client, store, session_id="s2").chat("我是谁？")
    last = client.requests[-1]
    assert "用户叫小林" in last["system"]
    assert last["messages"] == [{"role": "user", "content": "我是谁？"}]


def test_history_survives_restart(tmp_path):
    db = str(tmp_path / "m.db")
    MemoryAgent(FakeClient([reply(text("记下了"))]), MemoryStore(db)).chat("我在学 FastAPI")
    client = FakeClient([reply(text("FastAPI"))])
    MemoryAgent(client, MemoryStore(db)).chat("我在学什么？")      # 新对象 = 程序重启
    assert client.requests[0]["messages"][0] == {"role": "user", "content": "我在学 FastAPI"}


def test_tool_error_is_reported_to_model(store):
    client = FakeClient([
        reply(tool_use("no_such_tool", {}), stop="tool_use"),
        reply(text("抱歉")),
    ])
    MemoryAgent(client, store).chat("x")
    result = client.requests[1]["messages"][-1]["content"][0]
    assert result["is_error"] is True


def test_max_turns_safety_valve(store):
    client = FakeClient([reply(tool_use("recall", {"query": "a"}), stop="tool_use")] * 10)
    out = MemoryAgent(client, store, max_turns=3).chat("loop")
    assert "最大轮数" in out
    assert len(client.requests) == 3
    assert store.history("default") == []           # 没完成的一轮不写入短期记忆


def test_refusal_is_not_saved(store):
    client = FakeClient([reply(stop="refusal")])
    MemoryAgent(client, store).chat("bad")
    assert store.history("default") == []


def test_long_history_gets_summarized(store, monkeypatch):
    monkeypatch.setattr(agent_module, "MAX_HISTORY", 4)
    monkeypatch.setattr(agent_module, "KEEP_RECENT", 2)
    for i in range(3):
        store.add_turn("default", f"q{i}", f"a{i}")          # 6 条，超过 4
    client = FakeClient([reply(text("摘要：用户问了 q0、q1")), reply(text("ok"))])
    MemoryAgent(client, store).chat("q3")

    assert "q0" in client.requests[0]["messages"][0]["content"]     # 第 1 次调用是做摘要
    main_call = client.requests[1]
    assert "摘要：用户问了 q0、q1" in main_call["system"]
    assert [m["content"] for m in main_call["messages"]] == ["q2", "a2", "q3"]


def test_recall_and_forget(store):
    a = store.remember("用户喜欢 Python")
    store.remember("用户住在上海")
    assert store.remember("用户喜欢 Python") == a                  # 重复不新增
    assert [r["content"] for r in store.recall("Python")] == ["用户喜欢 Python"]
    assert store.forget(a) is True
    assert store.recall("Python") == []
```

```bash
uv run pytest -v
```

8 个测试应该全部通过。这些测试检查的是**你的代码**有没有把记忆正确地存进去、拼进请求，
不检查模型"聪不聪明"。后者属于 **Eval（评测）** 的范畴，见第 8 节。

> `MemoryStore(":memory:")` 是 SQLite 的内存数据库，每个测试拿到一个全新的空库，互不干扰。
> `test_history_survives_restart` 用 pytest 自带的 `tmp_path` 创建临时文件，模拟"程序重启"。

---

## 8. 这个 Agent 还缺什么？（和产品级的差距）

| 缺什么 | 后果 | 改进方向 |
|---|---|---|
| 关键词检索 | 问"我用什么语言"查不到"用户喜欢 Python" | 向量检索：把事实转成 embedding，存进 pgvector 等向量库，按语义相似度查 |
| 没有用户区分 | 所有人共用一个 `facts` 表 | 加 `user_id` 列，所有查询都带上（21 章的登录系统正好用上） |
| system 每轮都变 | 提示词缓存（prompt caching）命中率低，费用偏高 | 把固定的说明放前面、会变的事实放后面，或改用追加 `role: "system"` 消息的方式 |
| 只能命令行用 | 前端没法接 | 包成 FastAPI 的 `POST /chat` 接口（25 章会做） |
| 没有 Eval | 改了提示词不知道变好还是变坏 | 准备一组固定问题，定期跑、人工或用模型打分 |

### 8.1 进阶：开启自动兜底（fallbacks）

Claude Opus 5.5 等新模型在请求触发安全分类器时可能返回 `stop_reason: "refusal"`（第 5.3 节已处理）。
官方提供了**服务器端自动兜底**：被拒绝时，API 在同一次调用里自动换一个合适的模型重试。只需改用 beta 接口并加两个参数：

```python
response = self.client.beta.messages.create(
    model=self.model,
    max_tokens=16000,
    system=system,
    tools=TOOLS,
    messages=messages,
    betas=["server-side-fallback-2026-07-01"],
    fallbacks="default",            # 按拒绝原因自动选兜底模型
)
```

开启后，回复里可能出现一个 `type == "fallback"` 的块，标记"从哪个模型切到了哪个模型"。
在工具循环里把回复发回去之前，要去掉这个块**之前**的 `thinking`、`redacted_thinking`、`tool_use` 块
（`fallback` 块本身和文字块保留原位）：

```python
def echo_content(content):
    """兜底发生后，按规则整理要发回给模型的内容。"""
    last = max((i for i, b in enumerate(content) if b.type == "fallback"), default=-1)
    drop = {"thinking", "redacted_thinking", "tool_use"}
    return [b for i, b in enumerate(content) if i > last or b.type not in drop]

# 循环里：messages.append({"role": "assistant", "content": echo_content(response.content)})
```

由于本章的短期记忆只存最终文字，跨轮次不受影响。细节见官方文档 *Refusals and fallback*（章末链接）。

### 8.2 官方的"记忆"方案

本章是为了理解原理而手写。了解原理后，可以看看官方提供的现成方案：

- **Memory tool**：Claude API 内置的记忆工具，模型通过它在一个"记忆目录"里读写文件，存储由你的代码实现。
- **服务器端 Compaction**：上下文接近上限时由 API 自动压缩旧对话，作用相当于本章的 `_maybe_summarize`。
- **OpenAI Agents SDK 的 Sessions**：一行代码把对话历史存进 SQLite，25 章会用到。

---

## 常见错误与排查

| 现象 | 原因 | 解决 |
|---|---|---|
| 和消息顺序有关的 400 错误 | 历史里的 user / assistant 没有成对出现（比如只写进去半轮） | 检查是否只写入了半轮；`add_turn` 一定要成对、用事务 |
| `tool_use ids were found without tool_result blocks` | 模型调了 2 个工具，你只回了 1 个结果 | 每个 `tool_use` 都要有对应 `tool_use_id` 的结果 |
| 模型从来不调用 `remember` | 工具说明写得太模糊 | 在 `description` 里写清楚"什么时候用"；在 system 里再强调一次 |
| 重启后什么都不记得 | 用了 `:memory:` 数据库，或每次换了不同的工作目录 | CLI 里用文件路径 `memory.db`，并在同一目录运行 |
| 换了会话，长期记忆却没生效 | `recent_facts` 只注入最近 10 条，旧事实没被注入 | 正常现象，模型需要时会 `recall`；也可以调大 `limit` |
| 摘要之后模型"失忆"了某些细节 | 摘要本来就会丢信息 | 重要信息靠 `remember`；或者调大 `KEEP_RECENT` |
| 测试报 `IndexError: pop from empty list` | 假客户端准备的回复比实际调用次数少 | 数一下这个场景会调用模型几次（别忘了摘要也算一次） |
| `AuthenticationError` | 没登录或 key 不对 | `ant auth login`，或检查 `ANTHROPIC_API_KEY` |

---

## 小练习

1. **跑通**：按第 6 节完成两个会话的对话，用 SQLite Viewer 打开 `memory.db`，找到每条记录对应的是哪句话。
2. **改提示词**：把 `SYSTEM_TEMPLATE` 里关于 `remember` 的说明删掉再试，观察模型还会不会主动记东西。理解"工具说明 + 系统提示"的作用。
3. **加功能**：给 `facts` 表加一个 `category` 列（如 `profile` / `preference` / `project`），
   修改 `remember` 工具让模型存的时候分类，并更新测试。
4. **写测试**：给 `forget` 工具写一个测试：假客户端先返回 `forget` 的 `tool_use`，断言数据库里那条事实被删了。
5. **找 bug**：如果把 `KEEP_RECENT` 改成 9 会发生什么？先推理，再写一个测试验证你的推理。
6. **挑战**：给 `MemoryStore` 加 `user_id`，让两个用户的长期记忆互相隔离。

> 下一章：[25 · 项目实践②：用官方 SDK 写 Agent](25-agent-with-sdk.md)——用 OpenAI Agents SDK 和 Claude Agent SDK 实现一个能操作 Todo API 的助手，
> 你会发现本章手写的很多东西，SDK 一行就给了。

---

## 延伸资源

- Anthropic：Effective context engineering for AI agents：<https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- Claude 文档：Tool use 概览：<https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview>
- Claude 文档：Memory tool：<https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool>
- Claude 文档：上下文窗口：<https://platform.claude.com/docs/en/build-with-claude/context-windows>
- Claude 文档：Compaction：<https://platform.claude.com/docs/en/build-with-claude/compaction>
- Claude 文档：Prompt caching：<https://platform.claude.com/docs/en/build-with-claude/prompt-caching>
- Claude 文档：Refusals and fallback：<https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback>
