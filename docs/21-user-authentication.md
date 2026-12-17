# 21 · 用户登录与身份认证

> 本章目标：给 API 加上账号系统——密码安全存储、注册/登录接口、JWT 令牌、保护路由、前端配合。
> 预计学习时间：4~5 小时。前置：06（Pydantic/Depends）、07（CRUD/异常处理）、08（密钥管理）、
> 09（错误处理套路）、17（fetch）；11（分层思想）有助于理解代码该放哪。
> 本章为纯教学（不改动 demo），示例代码可直接加进你自己的项目。

---

## 学习目标

1. 分清**认证（Authentication）**和**授权（Authorization）**——一个问"你是谁"，一个问"你能干什么"
2. 理解为什么密码**永远不能明文存储**，会用哈希（hash）安全保存密码
3. 理解 **JWT** 是什么、为什么它天然契合本书一直在用的"无状态 API"架构
4. 实现注册、登录两个接口，以及一个"必须登录才能访问"的保护路由
5. 前端拿到令牌后怎么存、怎么在后续请求里带上
6. 一份上线前的安全检查清单

---

## 1. 从一个真实问题讲起：服务器怎么"认得"你？

先想一个具体场景：你把 07 章的 Todo API 部署上线，让朋友们都能用。这时候出现一个问题——
**当前的接口谁都能调**，A 的待办和 B 的待办混在同一张表里，谁都能看、谁都能删别人的。
你需要的是：**每个人只能看到、操作自己的数据**。这就是"登录"要解决的问题。

### 先搞懂一件反直觉的事：服务器"没有记忆"

17 章的 `fetch` 每次都是"发一个请求、拿一个响应"，用完就结束——这里要更进一步：
**HTTP 服务器天生"健忘"**——
处理完这一次请求，它不会记得"刚才是谁访问的"。下一次请求进来，哪怕是同一个浏览器发的，
在服务器眼里都是**一个全新的、素不相识的陌生人**，除非这次请求里**自己带着"我是谁"的证明**。

这就是"登录状态"要解决的核心问题：**怎么让每次请求都自带一份可信的身份证明**。
业界主要有两种办法，我们各用一个生活场景理解：

**办法一：Session（服务端记账本）——像旅馆前台**

你到旅馆办入住（登录），前台在登记簿上写下"303 房间 = 张三"，
给你一把**房卡**（这把房卡本身什么信息都没有，只是个编号）。
你每次刷卡开门，服务员做的事是：看编号 → 翻登记簿 → 查到"哦，是 303 的张三"。
**服务器要自己维护这本登记簿（存储状态）**，这就是 Session 的原理——
房卡通过浏览器的 **Cookie** 自动带上，登记簿存在服务器的内存或数据库里。

**办法二：Token（自带证明）——像音乐节手环**

入场时工作人员核实一次你的票（登录），给你戴上一个**印着官方钢印的手环**。
之后你在场地里到处走动，任何一个工作人员看一眼手环上的钢印，
**不用翻花名册查你是谁**，只要确认"这个钢印是真的、没过期"，就放行。
**手环自己就是证明**，服务器不需要为每个人建档——这就是 Token 的原理，
本章要用的 **JWT** 正是这种"手环"，第 6 节会讲它长什么样、"钢印"怎么防伪造。

### 两者的取舍（读完上面两个类比再看这张表就清楚了）

| 维度 | Session（旅馆登记簿）| Token / JWT（音乐节手环）|
|---|---|---|
| 谁记着"你是谁" | 服务器（登记簿）| 你自己（手环上写着）|
| 多台服务器一起扛流量 | 每台服务器都要能查到同一本登记簿，麻烦 | 每台服务器自己验手环真伪即可，天然好扩展 |
| 前后端分开部署（本书的架构）| 跨域场景下 Cookie 处理繁琐 | 天然契合 `fetch` + `Authorization` 请求头 |
| 立即"没收手环"（登出）| 服务器把登记簿那行划掉，立刻生效 | 手环已经发出去了，需要额外机制处理（黑名单/短有效期）|

> **要点**：本书前后端分离（前端 fetch、后端只管接口），Token 更契合这个架构，
> 所以本章选 JWT，不用传统 Session。**先记住类比，术语自然就懂了**：
> 接下来 Authentication（认证）就是"入场核验你是谁"，
> Authorization（授权，第 10 节稍微提到）是"核验完之后，你能进哪个区域"——门票和场地分区的关系。

---

## 2. 完整流程地图：五个动作怎么拼成一次登录

后面几节会分别实现五段代码，每段单独看都不难，容易迷路的地方是**"这五段东西怎么拼成一个整体"**。
先看完整流程图，再逐段实现——这是本书一贯的做法（07 章的"任务规格卡"用的就是同一招）：

```
① 注册（一次性动作）
   用户提交 username + password
        │
        ▼
   服务器把密码"碎纸"成哈希，存进 users 表                 ← 第 3、5 节

────────────────────────────────────────────────

② 登录（每次重新打开 App，或令牌过期后才做一次）
   用户提交 username + password
        │
        ▼
   服务器核对密码（重新碎纸、比对碎屑）
        │ 对上了
        ▼
   服务器签发一枚 JWT 令牌，回传给前端                     ← 第 6、7 节

────────────────────────────────────────────────

③ 前端存令牌（登录成功后做一次）
   拿到令牌 → 存进 localStorage                            ← 第 9 节

────────────────────────────────────────────────

④ 之后每次调用"需要登录"的接口（高频，反复发生）
   前端从 localStorage 取出令牌
   放进请求头：Authorization: Bearer <令牌>                 ← 第 9 节
        │
        ▼
⑤ 服务器验证令牌
   检查令牌的"钢印"是否真实、是否过期
        │ 通过                          │ 不通过
        ▼                               ▼
   放行，正常处理业务逻辑               拒绝，返回 401         ← 第 8 节
```

> **要点**：①②是"偶尔发生"的动作（相当于办入住、领手环）；④⑤是"每次请求都要跑"的动作
> （相当于每次进场都要给工作人员看一眼手环）。分不清这两类动作各自发生的时机，
> 是后面最容易卡住的地方——**卡住时回来看这张图，确认自己正卡在哪一步**。

---

## 3. 密码安全：为什么不能明文存储

```
❌ users 表：username="alice", password="123456"
```

数据库一旦泄露（被拖库），所有用户的密码原样暴露——而大多数人到处用同一个密码，
后果远超出你这一个网站。正确做法：**只存密码的"哈希值"**。

**先用一个类比理解"哈希"是什么**：想象一台**只进不出的碎纸机**。
你把密码"扔"进碎纸机，出来一堆碎纸屑（哈希值）——存进数据库的就是这堆碎屑。
碎屑本身**没法拼回原来的纸**（这就是"单向"：能算出结果，无法从结果反推原文），
所以哪怕数据库泄露，小偷拿到的只是一堆没用的碎屑。

那怎么验证用户登录时输的密码对不对？**不是"解密"，而是"再碎一次、比对碎屑长得像不像"**：
把用户刚输入的密码重新扔进同一台碎纸机，如果碎出来的屑和数据库里存的**一模一样**，
就说明原始密码是同一个——整个过程**从未把明文密码解出来过**：

```python
# pip install "pwdlib[argon2]"
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()     # 当前推荐算法：Argon2

hashed = password_hash.hash("my-password")
print(hashed)   # $argon2id$v=19$m=65536,t=3,p=4$...（每次运行结果都不同！）

password_hash.verify("my-password", hashed)    # True  —— 验证时重新哈希对比，不解密
password_hash.verify("wrong-guess", hashed)    # False
```

> **要点**：Argon2 每次哈希会自动加不同的**盐（salt）**，所以同一个密码两次哈希结果不同——
> 这是刻意设计，能防住"彩虹表"这类批量破解手段。你不需要自己管理盐，`pwdlib` 全自动处理。
> Argon2 是 2015 年密码哈希竞赛的冠军，也是 FastAPI 官方教程当前的推荐。
> 千万别用 `md5`/`sha256` 直接哈希密码——那是给**文件**校验完整性用的，**不设计用来存密码**（太快，容易被暴力破解）。

::: details 旧版（passlib + bcrypt，2025 年前的教程普遍这样写）
```python
# pip install "passlib[bcrypt]"
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
hashed = pwd_context.hash("my-password")
pwd_context.verify("my-password", hashed)
```
为什么换掉：`passlib` 已多年没有维护，和新版 `bcrypt`（4.1 起）搭配会出现 `AttributeError: module 'bcrypt' has no attribute '__about__'`
等兼容问题；FastAPI 官方教程已改用 `pwdlib`。bcrypt 算法本身仍然安全，老项目里已有的 bcrypt 哈希可以继续验证
（`pwdlib` 也支持：`pip install "pwdlib[argon2,bcrypt]"`）。
:::

---

## 4. 数据库设计：users 表

```sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,       -- ★ 新约束：这一列的值不允许重复
    password_hash TEXT NOT NULL,         -- 只存哈希，永不存明文
    created_at TEXT DEFAULT (datetime('now'))
);
```

`UNIQUE` 是本章第一次出现的新约束（05 章只教过 `NOT NULL` 和 `DEFAULT`）：
声明"这一列的值在整张表里不允许重复"，交给数据库自己把关——比在 Python 代码里
先 `SELECT` 查一遍"这个用户名是否已存在"再决定要不要插入更省心，也更安全
（两步之间可能有另一个请求插了同一个用户名进来，留下一个时间窗口的漏洞）。

插入重复用户名时，SQLite 会抛 `sqlite3.IntegrityError`——05 章常见错误表里 `NOT NULL constraint failed`
也是这个异常类型（所有"违反约束"的错误都归它管），这里用来处理"用户名已占用"。

---

## 5. 注册接口

```python
# schemas/user.py
from pydantic import BaseModel, Field

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8)     # 前端也该校验，但后端这道不能省（14 章讲过的原则）

class UserOut(BaseModel):
    id: int
    username: str
```

```python
# routers/auth.py
import sqlite3
from fastapi import APIRouter, Depends, HTTPException, status
from pwdlib import PasswordHash
from app.db.database import get_db
from app.schemas.user import UserCreate, UserOut

router = APIRouter(tags=["auth"])
password_hash = PasswordHash.recommended()

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: sqlite3.Connection = Depends(get_db)):
    hashed = password_hash.hash(user.password)
    try:
        cursor = db.execute(
            "INSERT INTO users (username, password_hash) VALUES (?, ?)",
            (user.username, hashed),
        )
        db.commit()
    except sqlite3.IntegrityError:
        raise HTTPException(status.HTTP_409_CONFLICT, "用户名已被占用")
    row = db.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return dict(row)     # UserOut 只声明了 id/username，password_hash 自动被过滤（06 章讲过）
```

> **要点**：`UserOut` 里没有 `password_hash` 字段——`response_model` 会自动把它从返回值里剔除，
> 这正是 06 章"response_model 过滤敏感字段"那节的真实应用场景，不是巧合。

---

## 6. JWT 是什么

**JWT（JSON Web Token）= 一段可以被任何人读、但不能被伪造的"签过名的通行证"**。长相是三段用 `.` 连接的字符串：

```
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbGljZSIsImV4cCI6MTc4ODk5OTk5OX0.4f8a2b...
└────── header ──────┘└──────── payload ────────┘└── signature ──┘
   算法信息               谁、什么时候过期            服务端密钥签的名
```

- **header + payload 只是 Base64 编码，不是加密**——任何人复制粘贴到 [jwt.io](https://jwt.io) 都能看到里面写了什么
- **signature 才是安全核心**：服务端用只有自己知道的密钥（SECRET_KEY）对前两段签名。
  客户端如果篡改 payload（比如把用户名改成别人的），签名对不上，服务端立刻能识破

下面这几行代码**只是为了让你看清楚 `encode`/`decode` 怎么用、payload 长什么样**——
这不是你实际项目要写的代码。`SECRET_KEY` 这里先用一个明显是占位符的假值把例子跑通，
真实项目该怎么管理密钥，代码下面马上说清楚：

```python
# pip install pyjwt
from datetime import datetime, timedelta, timezone
import jwt                      # 包名叫 pyjwt，导入名叫 jwt

SECRET_KEY = "just-a-placeholder-for-this-demo"     # ← 只是举例用的假值，见下方"要点"
ALGORITHM = "HS256"

token = jwt.encode(
    {"sub": "alice", "exp": datetime.now(timezone.utc) + timedelta(hours=2)},   # sub=谁, exp=何时过期
    SECRET_KEY, algorithm=ALGORITHM,
)
payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])   # 密钥不对/过期会抛 InvalidTokenError
```

::: details 旧版（python-jose + datetime.utcnow()）
```python
# pip install "python-jose[cryptography]"
from datetime import datetime, timedelta
from jose import jwt, JWTError

token = jwt.encode({"sub": "alice", "exp": datetime.utcnow() + timedelta(hours=2)},
                   SECRET_KEY, algorithm="HS256")
```
为什么换掉：`python-jose` 最后一次发版停在 2021 年，并有公开的安全问题，FastAPI 官方教程已改回 `PyJWT`；
`datetime.utcnow()` 从 Python 3.12 起被标记为弃用（它返回"不带时区"的时间，容易和本地时间混淆），
应改用 `datetime.now(timezone.utc)`。两个库的 `encode`/`decode` 用法几乎一样，迁移只需改导入和异常名。
:::

> **要点**：`SECRET_KEY` 泄露 = 任何人都能伪造任意用户的令牌——它是全系统最高级别的秘密，
> **必须走 08 章的 `.env` 管理**，绝不写死在代码里、绝不进 Git。真实项目里，你**只运行一次**下面这条命令：
>
> ```bash
> python3 -c "import secrets; print(secrets.token_hex(32))"
> ```
>
> 把打印出来的结果**复制粘贴**进 `.env` 文件的 `SECRET_KEY=` 后面，存成一个固定值——
> 不是每次启动服务都重新生成一次（那样的话，服务一重启，之前发出去的所有令牌全部作废，
> 这也是常见错误表里那条"重启后所有令牌都失效"的真正原因）。
> `config.py` 的 `Settings` 里加一个**无默认值**的 `secret_key: str`（08 章讲过：无默认值 = 忘配置直接启动报错，
> 比运行到一半才炸更安全）。**从下一节开始，你会看到代码里再也不会出现 `SECRET_KEY = "..."` 这一行**——
> 全部改成 `from app.core.config import settings`，然后用 `settings.secret_key` 读取。

---

## 7. 登录接口

```python
# routers/auth.py（续）
from datetime import datetime, timedelta, timezone
import jwt
from fastapi.security import OAuth2PasswordRequestForm
from app.core.config import settings   # settings.secret_key（第 6 节讲过的密钥管理方式）

@router.post("/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT * FROM users WHERE username = ?", (form.username,)).fetchone()

    # 用户不存在 或 密码不对，返回同一句话——不要告诉攻击者"用户名对了，密码错了"
    if row is None or not password_hash.verify(form.password, row["password_hash"]):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "用户名或密码错误",
            headers={"WWW-Authenticate": "Bearer"},   # 401 的标准约定头
        )

    token = jwt.encode(
        {"sub": row["username"], "exp": datetime.now(timezone.utc) + timedelta(hours=2)},
        settings.secret_key, algorithm="HS256",
    )
    return {"access_token": token, "token_type": "bearer"}
```

**`OAuth2PasswordRequestForm` 是一个坑点，务必注意**：它要求请求体是
`application/x-www-form-urlencoded`（表单格式），**不是 JSON**——这是 OAuth2 规范的约定写法。
需要 `pip install python-multipart`（06 章文件上传那节装过它；装了 `fastapi[standard]` 的话已自带）。

> **要点**：`raise HTTPException(...)` 而不是 `return`，06 章讲过的规则在这里同样适用。
> "用户名或密码错误"这句**故意含糊**——分开报"用户名不存在" / "密码错误"会泄露"哪些用户名已注册"，
> 是一种叫**用户名枚举（enumeration）**的信息泄露，安全领域的标准忌讳。

---

## 8. 保护路由：只有登录用户能访问

```python
# core/security.py
import sqlite3

from fastapi import Depends, HTTPException, status
import jwt
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import InvalidTokenError
from app.core.config import settings
from app.db.database import get_db

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")   # 告诉 /docs："去 /login 换令牌"

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: sqlite3.Connection = Depends(get_db),
) -> dict:
    unauthorized = HTTPException(
        status.HTTP_401_UNAUTHORIZED, "无法验证身份",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        username = payload.get("sub")
        if username is None:
            raise unauthorized
    except InvalidTokenError:             # 令牌过期/被篡改/格式不对，统一归为"无法验证"
        raise unauthorized

    row = db.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    if row is None:
        raise unauthorized
    return dict(row)
```

用它保护任何路由——**只需在依赖里加一行**（06 章 Depends 的链式组合威力，此刻完全体现）：

```python
from app.core.security import get_current_user

@router.get("/todos")
def list_todos(
    current_user: dict = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
):
    # 走到这一行，说明令牌已验证通过，current_user 就是当前登录的用户
    rows = db.execute("SELECT * FROM todos WHERE owner = ?", (current_user["username"],)).fetchall()
    return [dict(r) for r in rows]
```

`Depends(get_current_user)` 本身又依赖 `Depends(oauth2_scheme)`——**依赖可以一层套一层**，
FastAPI 会自动按顺序解析整条链。没带令牌或令牌无效，请求在进入 `list_todos` 函数体之前就被挡下，返回 401。

---

## 9. 前端整合：拿到令牌、之后怎么用

```javascript
// 登录：注意是表单编码，不是 JSON（对应第 7 节的坑点）
async function login(username, password) {
    const res = await fetch(`${API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username, password }),
    });
    if (!res.ok) throw new Error("登录失败");
    const { access_token } = await res.json();
    localStorage.setItem("token", access_token);   // 存起来，关掉浏览器还在
}

// 之后每个受保护请求，都带上 Authorization 头
async function getTodos() {
    const res = await fetch(`${API}/todos`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (res.status === 401) {
        localStorage.removeItem("token");
        // 引导用户重新登录
    }
    return res.json();
}
```

> **要点（安全权衡，了解即可）**：`localStorage` 简单好用，但能被同页面运行的任意 JS 读取——
> 如果你的站点存在 XSS 漏洞，令牌会被窃取。更严格的方案是把令牌放进 `httpOnly` Cookie
> （JS 读不到，但要多处理一层 CSRF 防护）。本书量级的练习项目，`localStorage` 足够；
> 真正的生产系统上线前，这是值得重新评估的一步。

---

## 10. 安全检查清单 + 进阶方向

上线前必须确认：

- [ ] `SECRET_KEY` 在 `.env` 里、够随机（`secrets.token_hex(32)`），绝不进 Git
- [ ] 生产环境全程 HTTPS（12 章讲过，令牌在 HTTP 明文下等于裸奔）
- [ ] 令牌有合理的过期时间（几小时到几天，不要"永不过期"）
- [ ] 登录/注册失败的错误信息不泄露"用户名是否存在"
- [ ] 密码最小长度（本章已加，`min_length=8`）
- [ ] 数据库里确认只有 `password_hash`，没有任何明文密码字段

**进阶方向**（本章不展开，知道名字即可）：

| 方向 | 关键词 |
|---|---|
| 令牌续期不用重新输密码 | Refresh Token（短期 access token + 长期 refresh token）|
| 防暴力破解登录 | 登录接口限流（Rate Limiting）|
| 不同用户不同权限 | 角色系统（role 字段 + 权限检查依赖）|
| 用 Google/GitHub 账号登录 | OAuth2 第三方登录（`authlib` 等库）|

---

## 常见错误与排查

| 现象 | 原因 | 解决 |
|---|---|---|
| 登录接口返回 422 | 发了 JSON，接口要的是表单编码 | `Content-Type: application/x-www-form-urlencoded` + `URLSearchParams` |
| `Form data requires "python-multipart"` | 依赖没装 | `pip install python-multipart` |
| 重启服务后所有令牌都失效 | `SECRET_KEY` 每次启动随机生成 | 固定写进 `.env`，不要在代码里 `secrets.token_hex()` 现生成 |
| `/docs` 里 Authorize 按钮点了没用 | `tokenUrl` 和实际登录路径不一致 | `OAuth2PasswordBearer(tokenUrl="login")` 要对上真实路由路径 |
| 密码验证总是失败 | 哈希和验证用的不是同一份配置 | 全项目共用一个 `PasswordHash.recommended()` 实例 |
| `ModuleNotFoundError: No module named 'argon2'` | 装成了裸 `pwdlib` | `pip install "pwdlib[argon2]"`（zsh 下引号不能省） |
| 照旧教程写 passlib 报 `bcrypt has no attribute '__about__'` | passlib 不兼容新版 bcrypt | 改用本章的 pwdlib 写法 |
| 401 但令牌看起来没过期 | 服务器和令牌里的时间不是同一时区 | 统一用 `datetime.now(timezone.utc)`，别混用本地时间 |
| 用户名重复没报错反而 500 | 忘了 catch `IntegrityError` | 参照第 5 节，`try/except sqlite3.IntegrityError` |

---

## 小练习

1. 完成 `users` 表 + 注册接口，验收：重复用户名返回 409、密码在数据库里是哈希不是明文。
2. 完成登录接口，用 `/docs` 或 curl（`-d "username=alice&password=xxx"`）拿到令牌。
3. 完成 `get_current_user` 依赖，挑一个你 demo 里的接口加上保护，
   验收：不带令牌返回 401，带对的令牌能访问，带篡改过的令牌也返回 401。
4. 前端实现登录表单 + token 存取，验证受保护接口在未登录时会被拒绝、登录后才能调通。
5. **（综合挑战）**：把 demo 的 Todo API 改造成"每人只看自己的待办"：给 `todos` 表加一个 `owner` 字段，
   五个 CRUD 路由全部加上 `get_current_user` 依赖，查询和修改都带上 `WHERE owner = ?`。
   （留个问题，学到 [25 章](25-agent-with-sdk.md) 时再想：如果 AI Agent 要替用户操作待办，它该拿谁的令牌？）

> 下一章：[22 · AI Agent 开发](22-ai-agents.md) —— 进入 AI 篇：让大模型调用你写的接口和工具。
