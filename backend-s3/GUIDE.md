---
title: S3 操作指南
updated: 2026-12-15
verified: 测试和命令行流程在沙箱的 PostgreSQL 16 + 真实 uvicorn 上实跑；docker compose 相关命令未在沙箱实跑
---

# S3 操作指南

每关都能单独停。命令都在 `~/projects/notes/backend-s3` 里，环境同 S2。

## 第 1 关：先跑测试

```bash
docker compose up -d db
source .venv/bin/activate && pytest -q
```

应该是 `44 passed`。其中前 17 个就是 S2 的测试，原样通过：**加了登录之后，原来的行为没变**。它们现在用的是 `client` 夹具，已经用 alice 登录过了，见 `tests/conftest.py`。

## 第 2 关：用命令行走一遍

```bash
docker compose up --build -d
export NOTES_PASSWORD='换成你自己的密码'     # 不设就会交互输入，更推荐；这里只是演示
python cli.py status                        # 没登录
python cli.py register alice
python cli.py login alice
python cli.py whoami
python cli.py progress python done
python cli.py checkin 4 -n "第一次" -c python
python cli.py status
python cli.py logout
python cli.py whoami                        # 又回到没登录
```

预期：

| 命令 | 看到什么 |
|---|---|
| 第一条 `status` | `未登录或登录已过期，先运行：python cli.py login <用户名>`，退出码 1 |
| `login` | `已登录，令牌保存在 ~/.config/notes/token，到期 …`（7 天后） |
| `ls -l ~/.config/notes/token` | `-rw-------`，只有你自己能读 |
| `status` | `完成 1/1；最近一次：… 精力 4` |
| `logout` 后 `whoami` | 又是“未登录” |

**说明了什么**：命令行和以后的网页是同一类东西，都只是带着令牌调接口。

## 第 3 关：看库里存了什么

```bash
python cli.py login alice
docker compose exec db psql -U notes -c "select username, left(password_hash, 30) from users" -c "select left(token_hash, 16) from sessions"
```

`password_hash` 以 `scrypt$16384$8$1$` 开头，后面是随机盐和哈希；`sessions` 里是令牌的 SHA-256，不是令牌。令牌本身只在 `login` 的响应里出现过一次，保存在你的令牌文件里。

**说明了什么**：库泄露时，攻击者拿到的既不是密码，也不是能直接用的令牌。

## 第 4 关：越权，证明别人看不到

不用命令行，直接 curl 两个新用户（不要用第 2 关注册的 alice，它的密码是你自己输的）：

```bash
B=http://127.0.0.1:8000; H='content-type: application/json'; P='correct horse battery'
for u in demo_a demo_b; do curl -s -X POST $B/auth/register -H "$H" -d "{\"username\":\"$u\",\"password\":\"$P\"}"; echo; done
tok() { curl -s -X POST $B/auth/login -H "$H" -d "{\"username\":\"$1\",\"password\":\"$P\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])'; }
TA=$(tok demo_a); TB=$(tok demo_b)
curl -s -X PUT $B/progress/secret -H "$H" -H "Authorization: Bearer $TA" -d '{"done": false}'; echo
curl -s $B/progress -H "Authorization: Bearer $TB"; echo                      # 预期 []
curl -s -i -X POST $B/checkins -H "$H" -H "Authorization: Bearer $TB" \
  -d '{"energy":3,"note":"x","completed":["secret"]}' | head -1             # 预期 404
curl -s $B/progress -H "Authorization: Bearer $TA"; echo                      # demo_a 的还在
```

登录失败时响应里没有 `token`，脚本会报 `KeyError: 'token'`；用 `curl -s -i` 看一眼状态码（401 是密码不对）。

**说明了什么**：对 demo_b 来说 demo_a 的条目“不存在”（404，不是 403），因为 403 等于告诉他“它存在，但你不能碰”。

## 第 5 关：故意弄坏，看测试会不会红

```bash
cp app/main.py /tmp/main.bak
```

在 `list_progress` 里删掉 `.where(Progress.user_id == user.id)`，运行 `pytest -q`，应该是 `1 failed, 43 passed`，失败的是 `test_users_do_not_see_each_others_progress`。还原：`cp /tmp/main.bak app/main.py`。

这是“权限检查是不是真的被测试保护着”的验证。我在沙箱里改过五处（漏掉用户过滤两处、不检查过期、退出不作废、登录错误信息不一致），每处都有对应测试变红。

## 自检

1. 数据库里存的是什么？密码哈希和令牌哈希，各自为什么不存原文？
2. 为什么 bob 取 alice 的条目是 404，不是 403？
3. 为什么“用户不存在”和“密码错”要返回一模一样的响应，并且耗时接近？
4. `current_session` 里为什么要 `session.commit()`？（提示：去掉它，`PUT /progress/x` 会报什么？）
5. 命令行和网页登录，在后端看有什么区别？

## 出问题时

| 现象 | 处理 |
|---|---|
| 所有请求 401 | `python cli.py login <用户名>`；令牌 7 天过期 |
| `registration is closed` | 环境变量 `REGISTRATION_OPEN=0` 被设置了 |
| 端口冲突 | `backend-s2` 里还在运行，先 `docker compose down` |
| 想从空库开始 | `docker compose down -v`（会删这套环境的数据库） |