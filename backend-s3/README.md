# S3：登录和按用户隔离

在 S2 的基础上加：注册、登录、会话令牌、每个人只能看到自己的数据，以及一个命令行客户端 `cli.py`。
没有网页登录：认证全在后端，网页只是以后可以加的另一个客户端。

```bash
cd ~/projects/notes/backend-s3
docker compose up --build -d        # 先在 backend-s2 里 docker compose down
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt     # 没有新增依赖
pytest -q                           # 44 passed（需要 docker compose up -d db）
```

操作和预期见 `GUIDE.md`。

## 新增的东西

| 文件 | 作用 |
|---|---|
| `app/auth.py` | scrypt 密码哈希、令牌、`current_user` 依赖 |
| `app/models.py` | 新增 `User`、`AuthSession`；`Progress`、`Checkin` 多了 `user_id` |
| `migrations/versions/0004_*.py` | 建新表；旧数据归给占位用户 `legacy` |
| `app/main.py` | `/auth/*` 四个接口；其余接口都带 `user` 并按 `user_id` 过滤 |
| `cli.py` | 命令行客户端 |
| `tests/test_s3.py` | 30 个新用例 |

## 已知没做的

- 没有登录限速：可以无限次试密码。公网部署前要加（nginx 限速，或在登录接口里按用户名和 IP 计数）。
- 没有 HTTPS：令牌在网络上是明文，本机用没问题，上线靠 S6 的 Nginx 加证书。
- 注册是开放的。公网部署时设环境变量 `REGISTRATION_OPEN=0`，只留自己的账号。
- 没有改密码、找回密码、删除账号。
- 令牌放在请求头里。如果以后做网页，要决定放 cookie（加 `HttpOnly`、`SameSite`、CSRF 防护）还是放内存，这是网页那一步才要做的决定。
