"""命令行客户端：和网页一样，只是另一个调用同一组接口的客户端。

  python cli.py register alice        # 密码交互输入；也可设环境变量 NOTES_PASSWORD
  python cli.py login alice
  python cli.py whoami
  python cli.py progress              # 列出
  python cli.py progress python done  # 设置：done 或 todo
  python cli.py checkin 3 -n "写了迁移" -c python
  python cli.py status
  python cli.py logout

环境变量：NOTES_URL（默认 http://127.0.0.1:8000）、NOTES_TOKEN_FILE（默认 ~/.config/notes/token）
"""
import argparse
import getpass
import os
import sys
from pathlib import Path

import httpx

DEFAULT_URL = "http://127.0.0.1:8000"


def default_token_file() -> Path:
    return Path(os.getenv("NOTES_TOKEN_FILE", "~/.config/notes/token")).expanduser()


def save_token(path: Path, token: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # 0o600：只有你自己能读。令牌等于登录状态，别放在谁都能读的地方
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(token)


def load_token(path: Path) -> str | None:
    try:
        return path.read_text().strip() or None
    except FileNotFoundError:
        return None


def ask_password(confirm: bool) -> str:
    env = os.getenv("NOTES_PASSWORD")
    if env:
        return env
    pw = getpass.getpass("密码: ")
    if confirm and getpass.getpass("再输一次: ") != pw:
        sys.exit("两次输入不一致")
    return pw


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="cli.py")
    sub = p.add_subparsers(dest="cmd", required=True)
    for name in ("register", "login"):
        s = sub.add_parser(name)
        s.add_argument("username")
    sub.add_parser("logout")
    sub.add_parser("whoami")
    s = sub.add_parser("progress")
    s.add_argument("item", nargs="?")
    s.add_argument("state", nargs="?", choices=["done", "todo"])
    s = sub.add_parser("checkin")
    s.add_argument("energy", type=int)
    s.add_argument("-n", "--note", default="")
    s.add_argument("-c", "--completed", action="append", default=[])
    sub.add_parser("status")
    return p


def main(argv=None, client: httpx.Client | None = None, token_file: Path | None = None) -> int:
    args = build_parser().parse_args(argv)
    token_file = token_file or default_token_file()
    own = client is None
    client = client or httpx.Client(base_url=os.getenv("NOTES_URL", DEFAULT_URL), timeout=10)
    try:
        return _run(args, client, token_file)
    except httpx.TransportError as e:
        print(f"连不上服务：{e}", file=sys.stderr)
        return 2
    finally:
        if own:
            client.close()


def _run(args, client: httpx.Client, token_file: Path) -> int:
    token = load_token(token_file)
    headers = {"Authorization": f"Bearer {token}"} if token else {}

    def fail(r: httpx.Response) -> int:
        if r.status_code == 401 and args.cmd not in ("login", "register"):
            print("未登录或登录已过期，先运行：python cli.py login <用户名>", file=sys.stderr)
        else:
            print(f"失败 {r.status_code}: {r.json().get('detail', r.text)}", file=sys.stderr)
        return 1

    if args.cmd == "register":
        r = client.post("/auth/register", json={"username": args.username, "password": ask_password(True)})
        if r.status_code != 201:
            return fail(r)
        print(f"已注册 {r.json()['username']}，接着运行 login")
        return 0

    if args.cmd == "login":
        r = client.post("/auth/login", json={"username": args.username, "password": ask_password(False)})
        if r.status_code != 200:
            return fail(r)
        save_token(token_file, r.json()["token"])
        print(f"已登录，令牌保存在 {token_file}，到期 {r.json()['expires_at']}")
        return 0

    if args.cmd == "logout":
        if token:
            client.post("/auth/logout", headers=headers)  # 服务端先作废；失败（比如已过期）也照样删本地文件
        token_file.unlink(missing_ok=True)
        print("已退出")
        return 0

    if args.cmd == "whoami":
        r = client.get("/auth/me", headers=headers)
        if r.status_code != 200:
            return fail(r)
        print(r.json()["username"])
        return 0

    if args.cmd == "progress":
        if args.item is None:
            r = client.get("/progress", headers=headers)
            if r.status_code != 200:
                return fail(r)
            for it in r.json():
                print(("[x] " if it["done"] else "[ ] ") + it["id"])
            return 0
        if args.state is None:
            print("用法：progress <条目> done|todo", file=sys.stderr)
            return 2
        r = client.put(f"/progress/{args.item}", json={"done": args.state == "done"}, headers=headers)
        if r.status_code != 200:
            return fail(r)
        print(f"{r.json()['id']}: {'done' if r.json()['done'] else 'todo'}")
        return 0

    if args.cmd == "checkin":
        body = {"energy": args.energy, "note": args.note, "completed": args.completed}
        r = client.post("/checkins", json=body, headers=headers)
        if r.status_code != 201:
            return fail(r)
        print(f"打卡 #{r.json()['id']} 精力 {r.json()['energy']}")
        return 0

    if args.cmd == "status":
        r = client.get("/status", headers=headers)
        if r.status_code != 200:
            return fail(r)
        s = r.json()
        last = s["latest_checkin"]
        print(f"完成 {s['done']}/{s['total']}；最近一次：{last['created_at'] + ' 精力 ' + str(last['energy']) if last else '无'}")
        return 0
    return 2


if __name__ == "__main__":
    sys.exit(main())
