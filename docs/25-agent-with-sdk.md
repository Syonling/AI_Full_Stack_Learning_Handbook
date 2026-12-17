# 25 · 项目实践②：用官方 SDK 写一个能干活的 Agent

> 本章目标：用 **OpenAI Agents SDK** 做一个"待办助手"，它能通过 HTTP 操作你在 07 章写的 Todo API。
> 一路用上 SDK 的六个核心概念（工具、记忆、护栏、转交、人工确认、追踪），包装成 FastAPI 接口，并写好离线测试。
> 最后用 **Claude Agent SDK** 把同一个助手再实现一遍，对比两家 SDK 的思路。
> 预计学习时间：4~6 小时。前置：[07 CRUD](07-fastapi-sqlite-crud.md)、[22 章第 7 节](22-ai-agents.md)、[24 章](24-agent-from-scratch.md)。

> **和前面章节的分工**：22 章第 7 节用天气例子讲了"SDK 是什么、最小用法、去哪看文档"；
> 24 章手写了循环和记忆。本章**不再解释这些基础**，而是做一个完整的小项目，
> 重点放在**真实项目才会遇到的问题**上：危险操作要人确认、护栏怎么写才不误伤、怎么不花钱地测试。

---

## 学习目标

1. 用 `@function_tool` 把 HTTP 调用变成 Agent 的工具，理解"函数签名 + docstring = 工具说明"
2. 用 `SQLiteSession` 一行实现多轮记忆，对照 24 章理解它替你做了什么
3. 写一个**不误伤**的输入护栏（Guardrail），理解"并行 / 阻塞"两种模式的区别
4. 用 Handoff 把任务转交给另一个 Agent
5. 用 `needs_approval` 让删除这类危险操作必须经过人工确认
6. 把 Agent 包成 `POST /chat` 接口，并用"假模型"写离线测试
7. 能用 Claude Agent SDK 实现同样的功能，说出两家 SDK 的异同

---

## 1. 项目全貌

```text
           你（命令行 / 前端）
                 │
                 ▼
   ┌──── Topic guard（护栏）── 话题无关？→ 直接拦下
   │
   ▼
Todo assistant（主 Agent）──── 大目标？──► Study planner（被转交的 Agent）
   │   工具：list / add / complete / delete           │ 工具：add
   │   delete 需要人工确认                              │
   ▼                                                  ▼
            demo 的 Todo API（07 章，http://127.0.0.1:8000）
```

```text
todo_assistant/
├── todo_tools.py      # 工具：HTTP 调用 Todo API
├── assistant.py       # 三个 Agent + 护栏
├── cli.py             # 命令行版（带人工确认）
├── server.py          # FastAPI 版：POST /chat
├── test_assistant.py  # 离线测试
└── claude_version.py  # 第 8 节：Claude Agent SDK 版
```

### 1.1 准备

**第一步：把 demo 后端跑起来**（另开一个终端，保持运行）：

```bash
cd demo/app
fastapi dev main.py          # 或 uvicorn main:app --reload，见 04 章
```

**第二步：新建项目并安装依赖**：

```bash
mkdir todo_assistant && cd todo_assistant
uv init --bare
uv add openai-agents httpx "fastapi[standard]"
uv add --dev pytest pytest-asyncio
export OPENAI_API_KEY="sk-..."      # 在 platform.openai.com 创建；别写进代码（08 章）
```

新建 `pytest.ini`，让 pytest 能直接运行 `async def` 写的测试：

```ini
[pytest]
asyncio_mode = auto
asyncio_default_fixture_loop_scope = function
```

> 本章不指定模型名，使用 SDK 的默认模型。想换模型，给 `Agent(...)` 加 `model="模型名"` 即可，
> 可用的模型名见 OpenAI 文档。

---

## 2. 工具：todo_tools.py

```python
"""工具：通过 HTTP 调用 07 章的 Todo API（先把 demo 后端跑起来）。"""
import os

import httpx
from agents import function_tool

API_URL = os.getenv("TODO_API_URL", "http://127.0.0.1:8000")
http = httpx.AsyncClient(base_url=API_URL, timeout=10)   # 17 章 fetch 的 Python 版


def _fmt(todo: dict) -> str:
    mark = "x" if todo["done"] else " "
    return f"#{todo['id']} [{mark}] {todo['title']}"


@function_tool
async def list_todos(only_unfinished: bool) -> str:
    """列出待办事项。

    Args:
        only_unfinished: true 只看未完成的，false 看全部。
    """
    params = {"done": "false"} if only_unfinished else {}
    r = await http.get("/todos", params=params)
    r.raise_for_status()
    return "\n".join(_fmt(t) for t in r.json()) or "（没有待办）"


@function_tool
async def add_todo(title: str, description: str) -> str:
    """新建一条待办。

    Args:
        title: 标题，1~100 个字，简短明确，例如"读完 FastAPI 文档第 3 章"。
        description: 补充说明，没有就传空字符串。
    """
    r = await http.post("/todos", json={"title": title, "description": description})
    r.raise_for_status()
    return f"已创建 {_fmt(r.json())}"


@function_tool
async def complete_todo(todo_id: int) -> str:
    """把一条待办标记为已完成。

    Args:
        todo_id: 待办编号（list_todos 结果里 # 后面的数字）。
    """
    r = await http.put(f"/todos/{todo_id}", json={"done": True})
    if r.status_code == 404:
        return f"没有编号为 {todo_id} 的待办。"
    r.raise_for_status()
    return f"已完成 {_fmt(r.json())}"


@function_tool(needs_approval=True)             # 危险操作：执行前必须经过人工确认
async def delete_todo(todo_id: int) -> str:
    """删除一条待办。

    Args:
        todo_id: 待办编号。
    """
    r = await http.delete(f"/todos/{todo_id}")
    if r.status_code == 404:
        return f"没有编号为 {todo_id} 的待办。"
    r.raise_for_status()
    return f"已删除 #{todo_id}"
```

和 24 章手写 JSON Schema 对比，这里**一个 schema 都没写**：

- `@function_tool` 读取**函数签名**（参数名、类型注解）和 **docstring**（函数说明、`Args:` 里每个参数的说明），自动生成工具定义。
  01 章的类型注解、函数文档，在这里直接变成了模型能读懂的"说明书"。
- SDK 默认使用**严格模式**（strict），模型给出的参数必须完全符合 schema。本章的参数都**没有设默认值**，
  让模型每次都明确给出，比如 `description` 没有就传空字符串。
- 工具是 `async def`：网络请求时不阻塞，用的是 `httpx.AsyncClient`（它就是 Python 版的 `fetch`）。
- 404 这种"预料之中"的情况，返回一句模型能看懂的话；`raise_for_status()` 抛出的其他异常，SDK 会自动转成错误信息发给模型，
  效果相当于 24 章里手写的 `try/except` + `is_error`。
- `delete_todo` 加了 **`needs_approval=True`**：模型可以"提议"删除，但**必须有人点头才会真正执行**（第 4.2 节）。

---

## 3. 三个 Agent：assistant.py

```python
"""三个 Agent：守门员（护栏）、待办助手（主 Agent）、学习规划师（被转交的 Agent）。"""
from agents import (
    Agent,
    GuardrailFunctionOutput,
    RunContextWrapper,
    Runner,
    TResponseInputItem,
    input_guardrail,
)
from pydantic import BaseModel

from todo_tools import add_todo, complete_todo, delete_todo, list_todos


# ── ① 护栏：先判断用户的话题是否相关 ────────────────────────
class TopicCheck(BaseModel):          # 结构化输出：让模型按这个格式回答（06 章的 Pydantic）
    on_topic: bool
    reason: str


guard_agent = Agent(
    name="Topic guard",
    instructions=(
        "判断用户这句话是否和以下内容有关：待办事项、学习计划、时间安排、对本助手的使用。"
        "打招呼、道谢、像是在追问上文的短句，都算相关；拿不准时算相关。"
    ),
    output_type=TopicCheck,
)


def latest_user_text(input: str | list[TResponseInputItem]) -> str:
    """用了 Session 时，护栏收到的是"历史 + 新消息"，只取用户最新的一句来判断。"""
    if isinstance(input, str):
        return input
    for item in reversed(input):
        if item.get("role") == "user" and isinstance(item.get("content"), str):
            return item["content"]
    return ""


@input_guardrail(run_in_parallel=False)        # 先检查、通过了才让主 Agent 开始（默认是并行）
async def topic_guardrail(
    ctx: RunContextWrapper[None], agent: Agent, input: str | list[TResponseInputItem]
) -> GuardrailFunctionOutput:
    result = await Runner.run(guard_agent, latest_user_text(input), context=ctx.context)
    check = result.final_output_as(TopicCheck)
    return GuardrailFunctionOutput(output_info=check, tripwire_triggered=not check.on_topic)


# ── ② 被转交的 Agent：把大目标拆成待办 ──────────────────────
planner_agent = Agent(
    name="Study planner",
    handoff_description="当用户给出一个较大的学习目标、需要拆解成具体计划时，转交给我。",
    instructions=(
        "你是学习规划师。把用户的学习目标拆成 3~7 个具体、可在一天内完成的小任务，"
        "用 add_todo 逐条创建，最后用一句话总结计划。用中文回答。"
    ),
    tools=[add_todo],
)

# ── ③ 主 Agent ─────────────────────────────────────────────
todo_agent = Agent(
    name="Todo assistant",
    instructions=(
        "你是待办事项助手，用中文简洁回答。"
        "用工具查看、新建、完成、删除待办；操作前如果不确定编号，先 list_todos 查一下。"
        "用户给出一个大的学习目标时，转交给 Study planner。"
    ),
    tools=[list_todos, add_todo, complete_todo, delete_todo],
    handoffs=[planner_agent],
    input_guardrails=[topic_guardrail],
)
```

### 3.1 护栏的两个坑（本章写作时真实踩到的）

**坑 1：护栏默认和主 Agent 并行运行。**
为了更快，SDK 默认让护栏和主 Agent **同时开始**。这意味着护栏判定"拦下"时，主 Agent 可能已经调用过模型（花了钱），
甚至已经执行了工具。对一个能修改数据的 Agent 来说这不可接受，所以这里写了 `run_in_parallel=False`：**先检查，通过了再开始**。

| 模式 | 优点 | 缺点 | 适合 |
|---|---|---|---|
| 并行（默认） | 响应快 | 被拦下时可能已经花了 token、执行了工具 | 只读、便宜的 Agent |
| 阻塞（`run_in_parallel=False`） | 被拦下时什么都没发生 | 每次多等一次护栏的时间 | 会改数据、调用贵的 Agent |

**坑 2：用了 Session 后，护栏收到的是整段历史。**
一开始，护栏直接判断它收到的 `input`。结果是：用户只要问过一句无关的话（比如"今天天气如何"），
**之后说什么都会被拦下**。原因有两层：使用 Session 时，`input` 是"全部历史 + 新消息"；
而且被拦下的那句话**也会被存进 Session**。于是每次检查都能在历史里看到"天气"。

修复方法就是 `latest_user_text()`：**只把用户最新的一句交给护栏判断**。第 6 节有一个测试专门防止这个 bug 再次出现。

> **教训**：护栏也是代码，也会有 bug，而且这种 bug 只有在"多轮对话"时才出现。**要给护栏写测试。**

### 3.2 结构化输出

`guard_agent` 设置了 `output_type=TopicCheck`，模型的回答会被约束成这个 Pydantic 模型的格式，
代码里用 `result.final_output_as(TopicCheck)` 拿到一个真正的 Python 对象，而不用去解析模型写的文字。
需要程序读取模型的判断结果时（分类、打分、提取字段），都应该用结构化输出。

### 3.3 转交（Handoff）

`todo_agent` 的 `handoffs=[planner_agent]` 会被 SDK 变成一个名为 `transfer_to_study_planner` 的特殊工具。
模型调用它，对话就**交给** planner 继续，planner 的 `handoff_description` 告诉主 Agent 什么时候该转交。

和"把另一个 Agent 当工具调用"（SDK 也支持，`agent.as_tool()`）的区别：

- **Handoff**：控制权转移，后面由 planner 直接回答用户
- **Agent as tool**：主 Agent 调用它拿到结果，再由主 Agent 自己回答

---

## 4. 命令行版：cli.py

```python
"""命令行入口：python cli.py [会话名]"""
import asyncio
import sys

from agents import InputGuardrailTripwireTriggered, Runner, SQLiteSession, trace

from assistant import todo_agent


async def ask_approval(name: str, arguments: str) -> bool:
    answer = await asyncio.to_thread(input, f"  ⚠️ 助手想执行 {name}({arguments})，确认吗？[y/N] ")
    return answer.strip().lower() in {"y", "yes"}


async def main() -> None:
    session_id = sys.argv[1] if len(sys.argv) > 1 else "default"
    session = SQLiteSession(session_id, db_path="sessions.db")     # 记忆：一行搞定

    while True:
        user_input = (await asyncio.to_thread(input, "\n你 > ")).strip()
        if user_input in {"", "/quit"}:
            break
        try:
            with trace("Todo assistant", group_id=session_id):     # 同一会话的记录归到一组
                result = await Runner.run(todo_agent, user_input, session=session)

                while result.interruptions:                        # 有工具在等人工确认
                    state = result.to_state()
                    for item in result.interruptions:
                        if await ask_approval(item.name, item.arguments):
                            state.approve(item)
                        else:
                            state.reject(item)
                    result = await Runner.run(todo_agent, state, session=session)

            print(f"\n助手（{result.last_agent.name}）> {result.final_output}")
        except InputGuardrailTripwireTriggered as e:
            print(f"\n助手 > 我只负责待办和学习计划哦。（{e.guardrail_result.output.output_info.reason}）")


if __name__ == "__main__":
    asyncio.run(main())
```

### 4.1 记忆：SQLiteSession

`SQLiteSession(session_id, db_path="sessions.db")`，传给 `Runner.run(..., session=session)`，多轮记忆就有了：
每次运行前，SDK 自动读出历史拼到输入前面；运行结束后，自动把新的消息（包括工具调用）存回去。

对照 24 章，这一行替你做了 `MemoryStore` 里 `history()` 和 `add_turn()` 的事。**它没做的**：
长期事实记忆（24 章的 `facts` 表）和历史太长时的摘要压缩。这些仍然要你自己设计，或使用 SDK 文档里的其他 Session 实现。

### 4.2 人工确认（Human-in-the-loop）

模型想调用 `delete_todo` 时，`Runner.run` **不会执行它**，而是暂停，把待确认的调用放进 `result.interruptions`。流程是：

1. `state = result.to_state()`：把暂停时的状态保存下来
2. 对每个待确认项：`state.approve(item)` 或 `state.reject(item)`
3. `Runner.run(todo_agent, state, ...)`：从暂停处继续

```text
你 > 把 3 号删了
  ⚠️ 助手想执行 delete_todo({"todo_id":3})，确认吗？[y/N] y

助手（Todo assistant）> 已删除 3 号待办。
```

`state` 可以序列化成字符串（`state.to_string()`）存进数据库，所以确认这一步可以等几个小时、换个进程再做，
比如发一封审批邮件，等主管点了"同意"再继续。

### 4.3 追踪（Tracing）

`with trace("Todo assistant", group_id=session_id):` 把一次对话里的所有步骤（模型调用、工具调用、转交、护栏）记录成一条"追踪"，
`group_id` 让同一会话的多次运行归在一起。使用 OpenAI 模型时，追踪会上传到 OpenAI 后台的 Traces 页面，可以一步步回放。

> **隐私提醒**：追踪会包含对话内容和工具的输入输出。处理敏感数据时，设置环境变量
> `OPENAI_AGENTS_DISABLE_TRACING=1` 关闭，或查看官方文档改用自己的追踪后端。

运行：

```bash
uv run python cli.py
```

试试这几句：`我有哪些没完成的待办？`、`加一个：复习 SQL JOIN`、`我想两周学会 Vue，帮我规划一下`（观察转交）、
`把 1 号删了`（观察确认）、`今天天气怎么样？`（观察护栏）。

---

## 5. 网页版：server.py

```python
"""把 Agent 包成 HTTP 接口：POST /chat（前端可以直接 fetch 调用）。"""
from agents import InputGuardrailTripwireTriggered, Runner, SQLiteSession, trace
from fastapi import FastAPI
from pydantic import BaseModel, Field

from assistant import todo_agent

app = FastAPI(title="Todo Assistant")


class ChatIn(BaseModel):
    session_id: str = Field(min_length=1, max_length=64)
    message: str = Field(min_length=1, max_length=2000)


class ChatOut(BaseModel):
    reply: str
    agent: str


@app.post("/chat", response_model=ChatOut)
async def chat(body: ChatIn):
    session = SQLiteSession(body.session_id, db_path="sessions.db")
    try:
        with trace("Todo assistant", group_id=body.session_id):
            result = await Runner.run(todo_agent, body.message, session=session)  # async 里用 await 版
            if result.interruptions:          # 网页端没有确认弹窗：一律拒绝危险操作
                state = result.to_state()
                for item in result.interruptions:
                    state.reject(item, rejection_message="网页端不支持删除，请在命令行版里确认删除。")
                result = await Runner.run(todo_agent, state, session=session)
    except InputGuardrailTripwireTriggered:
        return ChatOut(reply="我只负责待办和学习计划哦。", agent="guardrail")
    return ChatOut(reply=str(result.final_output), agent=result.last_agent.name)
```

```bash
uv run fastapi dev server.py --port 8001     # demo 已经占用了 8000
```

打开 <http://127.0.0.1:8001/docs> 测试 `POST /chat`。几个要点：

- **`async def` 里必须用 `await Runner.run(...)`**，不能用 `Runner.run_sync`。后者会自己启动一个事件循环，在已经运行的事件循环里调用会报错。
- **网页上没有 `input()` 可以确认**，所以这里对危险操作**一律拒绝**，并通过 `rejection_message` 告诉模型原因，模型会据此向用户解释。
  完整做法是：把 `state.to_string()` 存进数据库，接口返回"待确认"，前端弹窗，用户点确认后再调用另一个接口继续。这是第 9 节的挑战练习。
- **安全问题**：现在任何人只要知道别人的 `session_id`，就能接着别人的对话聊。正式产品里，`session_id` 应该由登录用户的身份生成（21 章），而不是由客户端随便传。

---

## 6. 离线测试：test_assistant.py

24 章是给自己的 Agent 传一个"假客户端"。这里思路一样，只是 SDK 规定了模型的接口（`Model` 类），
我们写一个 `FakeModel` 按剧本返回输出，再通过 `monkeypatch` 把三个 Agent 的 `model` 换成它。Todo API 也换成用字典模拟的假接口。

```python
"""离线测试：假模型 + 假 Todo API，不需要 OpenAI key，也不需要启动 demo 后端。"""
import json

import httpx
import pytest
from agents import (
    InputGuardrailTripwireTriggered,
    Runner,
    SQLiteSession,
    set_tracing_disabled,
)
from agents.items import ModelResponse
from agents.models.interface import Model
from agents.usage import Usage
from openai.types.responses import (
    ResponseFunctionToolCall,
    ResponseOutputMessage,
    ResponseOutputText,
)

import assistant
import todo_tools

set_tracing_disabled(True)          # 测试时不上传 trace


# ── 假模型：按顺序返回预先写好的输出 ─────────────────────────
def say(text):
    return ResponseOutputMessage(
        id="msg", type="message", role="assistant", status="completed",
        content=[ResponseOutputText(type="output_text", text=text, annotations=[])],
    )


_ids = iter(range(10_000))


def call(name, **args):
    n = next(_ids)                        # 每次工具调用的 ID 必须不同
    return ResponseFunctionToolCall(
        id=f"fc_{n}", call_id=f"call_{n}", type="function_call", status="completed",
        name=name, arguments=json.dumps(args, ensure_ascii=False),
    )


class FakeModel(Model):
    def __init__(self, outputs):
        self.outputs = list(outputs)      # 每个元素 = 一次模型调用的输出列表
        self.inputs = []

    async def get_response(self, system_instructions, input, *args, **kwargs):
        self.inputs.append(input)
        return ModelResponse(output=self.outputs.pop(0), usage=Usage(), response_id=None)

    def stream_response(self, *args, **kwargs):
        raise NotImplementedError


class GuardModel(FakeModel):
    """守门员：输入里有"天气"就判为无关话题。"""
    def __init__(self):
        super().__init__([])

    async def get_response(self, system_instructions, input, *args, **kwargs):
        on_topic = "天气" not in json.dumps(input, ensure_ascii=False)
        return ModelResponse(output=[say(json.dumps({"on_topic": on_topic, "reason": "test"}))],
                             usage=Usage(), response_id=None)


# ── 假 Todo API：用字典模拟 demo 后端 ────────────────────────
@pytest.fixture
def todos(monkeypatch):
    store = {}

    def handler(request: httpx.Request) -> httpx.Response:
        path, method = request.url.path, request.method
        if method == "GET" and path == "/todos":
            return httpx.Response(200, json=list(store.values()))
        if method == "POST" and path == "/todos":
            new_id = max(store, default=0) + 1
            store[new_id] = {"id": new_id, "done": False, **json.loads(request.content)}
            return httpx.Response(201, json=store[new_id])
        todo_id = int(path.rsplit("/", 1)[1])
        if todo_id not in store:
            return httpx.Response(404, json={"detail": "not found"})
        if method == "PUT":
            store[todo_id].update(json.loads(request.content))
            return httpx.Response(200, json=store[todo_id])
        if method == "DELETE":
            del store[todo_id]
            return httpx.Response(204)
        return httpx.Response(405)

    monkeypatch.setattr(todo_tools, "http", httpx.AsyncClient(
        base_url="http://test", transport=httpx.MockTransport(handler)))
    return store


@pytest.fixture
def use_models(monkeypatch):
    """把三个 Agent 的模型换成假的。"""
    def _use(main_outputs, planner_outputs=()):
        main, planner = FakeModel(main_outputs), FakeModel(planner_outputs)
        monkeypatch.setattr(assistant.todo_agent, "model", main)
        monkeypatch.setattr(assistant.planner_agent, "model", planner)
        monkeypatch.setattr(assistant.guard_agent, "model", GuardModel())
        return main, planner
    return _use


async def test_add_todo_and_session_memory(todos, use_models):
    main, _ = use_models([
        [call("add_todo", title="学 SQL", description="")],
        [say("已添加")],
        [say("你刚才让我加了学 SQL")],
    ])
    session = SQLiteSession("t1")                       # 默认内存数据库
    r1 = await Runner.run(assistant.todo_agent, "帮我加一条：学 SQL", session=session)
    assert r1.final_output == "已添加"
    assert todos[1]["title"] == "学 SQL"

    await Runner.run(assistant.todo_agent, "我刚才让你干嘛了？", session=session)
    history = json.dumps(main.inputs[-1], ensure_ascii=False)
    assert "帮我加一条：学 SQL" in history               # 第二轮自动带上了第一轮的历史


async def test_guardrail_blocks_off_topic(todos, use_models):
    main, _ = use_models([[say("不该走到这里")]])
    with pytest.raises(InputGuardrailTripwireTriggered):
        await Runner.run(assistant.todo_agent, "明天天气怎么样？")
    assert main.inputs == []                 # 护栏拦下后，主 Agent 的模型一次都没被调用


async def test_blocked_message_does_not_poison_session(todos, use_models):
    """被拦下的那句话也会留在 Session 里；之后正常的提问不能被它连累。"""
    use_models([[say("你好！")]])
    session = SQLiteSession("t2")
    with pytest.raises(InputGuardrailTripwireTriggered):
        await Runner.run(assistant.todo_agent, "今天天气如何", session=session)
    result = await Runner.run(assistant.todo_agent, "你好", session=session)
    assert result.final_output == "你好！"


@pytest.mark.parametrize("approve, still_there", [(True, False), (False, True)])
async def test_delete_needs_approval(todos, use_models, approve, still_there):
    todos[1] = {"id": 1, "title": "旧任务", "description": "", "done": False}
    use_models([[call("delete_todo", todo_id=1)], [say("处理完毕")]])

    result = await Runner.run(assistant.todo_agent, "删掉 1 号")
    assert [i.name for i in result.interruptions] == ["delete_todo"]
    assert 1 in todos                                    # 确认之前没有删

    state = result.to_state()
    (state.approve if approve else state.reject)(result.interruptions[0])
    result = await Runner.run(assistant.todo_agent, state)
    assert result.final_output == "处理完毕"
    assert (1 in todos) is still_there


async def test_handoff_to_planner(todos, use_models):
    use_models(
        main_outputs=[[call("transfer_to_study_planner")]],
        planner_outputs=[
            [call("add_todo", title="装好 Python", description=""),
             call("add_todo", title="写第一个 FastAPI 接口", description="")],
            [say("计划已创建")],
        ],
    )
    result = await Runner.run(assistant.todo_agent, "我想一周入门 FastAPI")
    assert result.last_agent.name == "Study planner"
    assert [t["title"] for t in todos.values()] == ["装好 Python", "写第一个 FastAPI 接口"]
```

```bash
uv run pytest -v
```

6 个测试覆盖了：工具真的调用了 API、Session 带上了历史、护栏能拦截而且**拦截时主 Agent 不运行**、
被拦下的消息**不会连累**之后的对话、删除必须确认（确认 / 拒绝两种情况）、转交后由 planner 创建待办。

> 这几个测试都是"剧本"：模型说什么是我们写死的。它们验证的是**你的代码**对各种模型行为的处理是否正确，
> 模型本身"判断得准不准"要用 Eval 来衡量（26 章）。

---

## 7. 对照：手写 vs 官方 SDK

| 功能 | 24 章手写 | OpenAI Agents SDK |
|---|---|---|
| Agent 循环 | `for _ in range(max_turns)` + 判断 `stop_reason` | `Runner.run`（默认 `max_turns=10`） |
| 工具定义 | 手写 JSON Schema | `@function_tool`，从签名和 docstring 自动生成 |
| 工具出错 | 手写 `try/except` + `is_error` | 自动把异常转成错误信息发给模型 |
| 多轮记忆 | `MemoryStore` 两张表 + 拼 messages | `SQLiteSession` 一行 |
| 长期事实记忆 | `facts` 表 + `remember/recall` 工具 | 没有现成的，照 24 章的思路自己做成工具 |
| 上下文压缩 | `_maybe_summarize` | 需要自己做，或使用 SDK 提供的其他 Session 实现 |
| 护栏 | 没有 | `input_guardrails` / `output_guardrails` |
| 多 Agent | 没有 | `handoffs`、`agent.as_tool()` |
| 人工确认 | 没有 | `needs_approval` + `interruptions` |
| 追踪 | 只有日志 | `trace()`，后台可视化回放 |

**结论**：SDK 帮你省掉的是"每个 Agent 都要写一遍"的通用部分。**记什么、工具怎么设计、护栏怎么判断**，
这些和你的业务有关的部分，SDK 替你做不了。24 章练的正是这部分能力。

---

## 8. 同一个助手，Claude Agent SDK 版

22 章第 7.3 节说过，Claude Agent SDK 是把 **Claude Code 的整套 harness** 做成了库，默认自带读写文件、执行命令等内置工具。
做待办助手不需要这些，所以这里**全部关掉**，只给它我们自己的工具。

```bash
uv add claude-agent-sdk
```

凭证按官方文档配置（API key 或登录），见 22 章第 7.3 节的链接。

```python
"""同一个待办助手的 Claude Agent SDK 版：python claude_version.py"""
import asyncio
import os
from typing import Annotated, Any

import httpx
from claude_agent_sdk import (
    ClaudeAgentOptions,
    ClaudeSDKClient,
    ResultMessage,
    create_sdk_mcp_server,
    tool,
)

API_URL = os.getenv("TODO_API_URL", "http://127.0.0.1:8000")
http = httpx.AsyncClient(base_url=API_URL, timeout=10)


def text(s: str, is_error: bool = False) -> dict[str, Any]:
    """工具的返回格式：MCP 规定的 content 列表。"""
    result: dict[str, Any] = {"content": [{"type": "text", "text": s}]}
    if is_error:
        result["is_error"] = True
    return result


@tool("list_todos", "列出所有待办事项", {})
async def list_todos(args: dict[str, Any]) -> dict[str, Any]:
    r = await http.get("/todos")
    lines = [f"#{t['id']} [{'x' if t['done'] else ' '}] {t['title']}" for t in r.json()]
    return text("\n".join(lines) or "（没有待办）")


@tool("add_todo", "新建一条待办", {"title": Annotated[str, "标题，1~100 个字"]})
async def add_todo(args: dict[str, Any]) -> dict[str, Any]:
    r = await http.post("/todos", json={"title": args["title"]})
    if r.status_code == 422:
        return text("标题不合法（1~100 个字）", is_error=True)
    return text(f"已创建 #{r.json()['id']}")


@tool("complete_todo", "把一条待办标记为完成", {"todo_id": Annotated[int, "待办编号"]})
async def complete_todo(args: dict[str, Any]) -> dict[str, Any]:
    r = await http.put(f"/todos/{args['todo_id']}", json={"done": True})
    if r.status_code == 404:
        return text(f"没有编号为 {args['todo_id']} 的待办", is_error=True)
    return text(f"已完成 #{args['todo_id']}")


# 把工具打包成一个"进程内 MCP Server"（22 章第 3 节的 MCP，只是不用单独起进程）
todo_server = create_sdk_mcp_server(name="todo", version="1.0.0",
                                    tools=[list_todos, add_todo, complete_todo])

options = ClaudeAgentOptions(
    system_prompt="你是待办事项助手，用中文简洁回答。用工具查看、新建、完成待办。",
    mcp_servers={"todo": todo_server},
    tools=[],                                  # 不给任何内置工具（读写文件、跑命令等）
    allowed_tools=["mcp__todo__list_todos",     # 工具全名 = mcp__{server名}__{工具名}
                   "mcp__todo__add_todo",
                   "mcp__todo__complete_todo"],
    max_turns=10,
)


async def main() -> None:
    async with ClaudeSDKClient(options=options) as client:     # 一个 client = 一段连续的对话
        while True:
            user_input = (await asyncio.to_thread(input, "\n你 > ")).strip()
            if user_input in {"", "/quit"}:
                break
            await client.query(user_input)
            async for message in client.receive_response():
                if isinstance(message, ResultMessage):
                    print(f"\n助手 > {message.result}")
                    print(f"  （本轮 {message.num_turns} 步，约 ${message.total_cost_usd or 0:.4f}）")


if __name__ == "__main__":
    asyncio.run(main())
```

```bash
uv run python claude_version.py
```

和 OpenAI 版逐项对比：

| | OpenAI Agents SDK | Claude Agent SDK |
|---|---|---|
| 定义工具 | `@function_tool`，从函数签名生成 | `@tool(名字, 说明, 参数)`，参数用 `{"名字": 类型}` 描述 |
| 工具返回 | 任意字符串 | MCP 格式：`{"content": [{"type": "text", "text": ...}]}`，出错加 `"is_error": True` |
| 工具怎么接入 | 直接放进 `tools=[...]` | 打包成**进程内 MCP Server**，通过 `mcp_servers` 接入 |
| 工具名 | 函数名 | `mcp__todo__add_todo`（`mcp__{server}__{tool}`） |
| 限制可用工具 | 只有你给的工具 | **默认带一整套内置工具**，用 `tools=[]` 全部去掉 |
| 自动批准 | 默认都执行，危险的加 `needs_approval` | `allowed_tools` 里的自动批准；其他的按 `permission_mode` / `can_use_tool` 处理 |
| 多轮记忆 | `SQLiteSession` | 一个 `ClaudeSDKClient` 就是一段连续对话；跨进程用 `resume=会话ID` 接着聊 |
| 擅长 | 业务型 Agent：客服、助手、多 Agent 流程 | 动手型 Agent：读代码、改文件、跑命令（它就是 Claude Code） |

> **易错点**：`allowed_tools` 的意思是"这些工具**自动批准**"，**不是**"只能用这些工具"。
> 真正决定 Agent 能看到哪些工具的是 `tools`（内置工具）和 `mcp_servers`（自定义工具）。

想在 Claude 版里也加上"删除前确认"，可以给 `ClaudeAgentOptions` 传一个 `can_use_tool` 回调：
不在 `allowed_tools` 里的工具被调用时，会先问这个函数，由它返回允许或拒绝（练习 5）。

---

## 常见错误与排查

| 现象 | 原因 | 解决 |
|---|---|---|
| 工具调用报 `ConnectError` | demo 后端没启动，或端口不对 | 先 `fastapi dev main.py`；或设置环境变量 `TODO_API_URL` |
| `RuntimeError: ... cannot be called when an event loop is already running` | 在 `async def` 里用了 `Runner.run_sync` | 改成 `await Runner.run(...)` |
| 说了一句无关的话之后，什么都被拦 | 护栏判断了整段历史 | 只判断最新一句（第 3.1 节坑 2） |
| 删除没有执行，也没报错 | `needs_approval` 的工具在等确认，你没处理 `result.interruptions` | 按第 4.2 节处理 |
| 测试报 `Model reused a tool call ID` | 假模型给两次工具调用用了同一个 ID | 每次调用生成不同的 `call_id` |
| 测试报 `async def functions are not natively supported` | 没装或没配置 pytest-asyncio | 安装它，并在 `pytest.ini` 里写 `asyncio_mode = auto` |
| Claude 版的 Agent 去读文件、跑命令了 | 没写 `tools=[]`，内置工具还在 | 加上 `tools=[]` |
| Claude 版工具从来没被调用 | `allowed_tools` 里的名字写错 | 格式是 `mcp__{server名}__{工具名}` |

---

## 小练习

1. **跑通**：启动 demo 后端，运行 `cli.py`，把第 4.3 节的几句话都试一遍。打开 OpenAI 后台的 Traces 页面，找到"转交"那一次，看清楚每一步。
2. **加工具**：给 demo 加一个"按关键词搜索待办"的接口（或直接在工具里过滤 `list_todos` 的结果），再加一个 `search_todos` 工具，并写测试。
3. **输出护栏**：参考官方文档，加一个 `output_guardrail`，检查回答里不能出现 `sk-` 开头的字符串（防止泄露 key）。
4. **长期记忆**：把 24 章的 `remember` / `recall` 改写成 `@function_tool`，让待办助手也能记住"用户喜欢早上学习"这类偏好。
5. **Claude 版确认**：给 `claude_version.py` 加上 `delete_todo` 工具，**不**放进 `allowed_tools`，用 `can_use_tool` 回调在命令行里询问确认。
6. **挑战**：实现网页版的人工确认。`/chat` 遇到 `interruptions` 时把 `state.to_string()` 存进 SQLite 并返回待确认信息；
   新增 `POST /chat/approve`，用 `await RunState.from_string(todo_agent, 字符串)` 恢复状态（注意它是异步函数），确认后继续运行。

> 项目实践到此结束。最后一章：[26 · 2026 技术新动向](26-whats-new-2026.md)，看看 AI 和后端领域最近出现了哪些值得关注的新东西。

---

## 延伸资源

**OpenAI Agents SDK**：

- 运行 Agent（Runner、max_turns、run_sync 与 run）：<https://openai.github.io/openai-agents-python/running_agents/>
- 人工确认 Human-in-the-loop：<https://openai.github.io/openai-agents-python/human_in_the_loop/>
- 多 Agent 编排（Handoff 与 Agent as tool）：<https://openai.github.io/openai-agents-python/multi_agent/>
- 护栏 Guardrails：<https://openai.github.io/openai-agents-python/guardrails/>
- 会话记忆 Sessions：<https://openai.github.io/openai-agents-python/sessions/>
- 配置（API key、追踪开关）：<https://openai.github.io/openai-agents-python/config/>

**Claude Agent SDK**：

- 自定义工具：<https://code.claude.com/docs/en/agent-sdk/custom-tools>
- 权限（allowed_tools、can_use_tool）：<https://code.claude.com/docs/en/agent-sdk/permissions>
- 会话（resume、多轮对话）：<https://code.claude.com/docs/en/agent-sdk/sessions>
