"""v2:在 v1 上加三层:权限确认、先记后做的日志、任何出错都变成"观察"。"""
import json
import os
import signal
import subprocess
import sys

from openai import OpenAI

client = OpenAI(api_key=os.environ["DEEPSEEK_API_KEY"], base_url="https://api.deepseek.com")
TIMEOUT = 30
SAFE_ENV = {k: v for k, v in os.environ.items() if k != "DEEPSEEK_API_KEY"}

TOOLS = [{
    "type": "function",
    "function": {
        "name": "bash",
        "description": f"在当前目录执行一条 bash 命令。单条最多运行 {TIMEOUT} 秒,超时会被终止。",
        "parameters": {
            "type": "object",
            "properties": {"command": {"type": "string"}},
            "required": ["command"],
        },
    },
}]


def log(event: dict) -> None:
    with open("run.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps(event, ensure_ascii=False) + "\n")


def ask_permission(command: str) -> bool:
    return input("  允许执行? [y/n] ").strip().lower() == "y"


def run_bash(command: str) -> str:
    try:
        p = subprocess.Popen(
            ["/bin/bash", "-c", command],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            text=True, errors="replace",
            env=SAFE_ENV,
            start_new_session=True,
        )
    except Exception as e:
        return f"error: failed to start command: {e}"
    try:
        out, err = p.communicate(timeout=TIMEOUT)
        return f"exit={p.returncode}\n{out}{err}"
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL)
        out, err = p.communicate()
        return f"error: command timed out after {TIMEOUT}s\n{out}{err}"


def main(task: str) -> None:
    messages = [
        {"role": "system", "content": "You are a coding agent. Use the bash tool. When finished, reply with a short summary and no tool call."},
        {"role": "user", "content": task},
    ]
    for step in range(20):
        resp = client.chat.completions.create(
            model="deepseek-v4-flash", messages=messages, tools=TOOLS,
            extra_body={"thinking": {"type": "disabled"}},
        )
        msg = resp.choices[0].message
        entry = {"role": "assistant", "content": msg.content or ""}
        if msg.tool_calls:
            entry["tool_calls"] = [
                {"id": c.id, "type": "function",
                 "function": {"name": c.function.name, "arguments": c.function.arguments}}
                for c in msg.tool_calls
            ]
        messages.append(entry)
        if not msg.tool_calls:
            print(msg.content)
            return

        for c in msg.tool_calls:
            try:
                command = json.loads(c.function.arguments)["command"]
            except (ValueError, KeyError, TypeError):
                output = 'error: invalid tool arguments; expected {"command": "ls"}'
                messages.append({"role": "tool", "tool_call_id": c.id, "content": output})
                continue

            print(f"$ {command}")
            approved = ask_permission(command)
            log({"event": "tool_call", "command": command, "approved": approved})
            if approved:
                output = run_bash(command)
            else:
                output = "denied: the user refused to run this command. Try a different approach."
            log({"event": "tool_result", "output": output})
            messages.append({"role": "tool", "tool_call_id": c.id, "content": output})
    print("达到 20 轮上限,停止")


if __name__ == "__main__":
    main(" ".join(sys.argv[1:]))
