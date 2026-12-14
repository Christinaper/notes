# S2 后端：PostgreSQL + SQLAlchemy + Alembic

接口和 S1 一样，换掉存储层。S1 的 `backend/` 原样保留，方便两版对照。

## 启动

需要 Docker（Windows 上是 Docker Desktop，并打开 WSL 集成）。

    cd backend-s2
    docker compose up --build        # 起数据库 → 迁移到最新 → 起接口
    # 浏览器打开 http://127.0.0.1:8000/docs

停止：`Ctrl+C`，或 `docker compose down`（数据保留）；`docker compose down -v` 连数据一起删。

## 测试

    docker compose up -d db          # 只起数据库（本机端口 5433）
    python3 -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    pytest -q                        # 应为 17 passed

测试用单独的库 `notes_test`（自动创建），库名不以 `_test` 结尾时拒绝运行。

## 验证状态（2026-12-13）

| 项 | 结果 |
|---|---|
| 17 个测试 | 在本机 PostgreSQL 16 + Python 3.13 上全过 |
| 空库 → `alembic upgrade head` → uvicorn → 请求接口 | 通过 |
| 迁移降到 base 再升到 head、`alembic check` | 通过（在测试里） |
| `docker compose up --build` | **未实跑**。沙箱拉不到镜像，只通过了 `docker compose config` |
| Python 3.12（Dockerfile 用的版本），按 requirements.txt 全新安装 | 17 个测试全过 |

## S2 的步骤（按这个顺序读和试）

每一步：读文件 → 跑一下 → 故意弄坏 → 自己讲一遍。

### 1. 跑起来
读 `compose.yaml`、`Dockerfile`。
能讲清：`depends_on` + `healthcheck` 解决什么问题？数据存在哪，为什么删容器不丢？

### 2. ORM：同一件事的两种写法
读 `app/db.py`、`app/models.py`、`app/main.py`，和 S1 的 `main.py` 并排看。
试：`db.py` 的 `create_engine` 加 `echo=True`，发几个请求，看实际生成的 SQL。
能讲清：engine 和 Session 分别是什么？S1 里“出错时连接泄漏”在这版靠哪一行解决？

### 3. 迁移
读 `migrations/versions/` 的三个文件。0001 照搬 S1，0002 改 `created_at`，0003 加约束和索引。
试：

    docker compose exec api alembic history
    docker compose exec api alembic downgrade 0001
    docker compose exec db psql -U notes -c '\d checkins'
    docker compose exec api alembic upgrade head
    docker compose exec api alembic upgrade 0001:0002 --sql   # 只看 SQL

能讲清：为什么改表要写迁移而不是改 `CREATE TABLE`？0002 里的 `postgresql_using` 去掉会怎样？

### 4. 事务
读 `create_checkin`。
试：去掉 `with session.begin()`，在循环前手动 `session.commit()`，跑 `pytest -q`，应有一个测试变红（`test_checkin_rolls_back_as_a_whole`）。改回来。
能讲清：哪些写入属于同一个事务？404 抛出时，已经执行过的 INSERT 去哪了？

### 5. 索引
进数据库（`docker compose exec db psql -U notes`），造 10 万行再看执行计划：

    INSERT INTO checkins(energy,note,created_at)
    SELECT 1+g%5,'seed', now()-g*interval '1 minute' FROM generate_series(1,100000) g;
    ANALYZE checkins;
    EXPLAIN ANALYZE SELECT * FROM checkins ORDER BY created_at DESC, id DESC LIMIT 20;

然后 `alembic downgrade 0002` 再执行一次 `EXPLAIN`，对比完记得 `upgrade head`。
本机实测：有索引是 Index Scan，约 0.15 ms；没有索引是全表扫描加排序，约 6 ms。
做完清掉假数据：`DELETE FROM checkins WHERE note = 'seed';`
能讲清：索引让什么变快，代价是什么？

## 和 S1 的行为差异

- `created_at` 从 `2026-12-13 10:00:00` 变成带时区的 `2026-12-13T10:00:00Z`（S3 前端解析时间不再有歧义）。
- `GET /progress` 按 id 排序。
- 新增 `GET /checkins?since=&limit=`。
- `POST /checkins` 多一个可选字段 `completed`，不传时和原来一样。
- S1 的 `notes.db` 里的数据不会自动搬过来。

## 这版有意没做

异步 SQLAlchemy、Repository 分层、连接池调参、生产环境密钥管理。当前规模用不上；登录和权限是 S3。
