"""v1:最小 harness。模型提出命令 -> 你的代码执行 -> 结果放回消息 -> 再问模型。"""
import json
import os
import subprocess
import sys

from openai import OpenAI

client = OpenAI(api_key=os.environ["DEEPSEEK_API_KEY"], base_url="https://api.deepseek.com")

TOOLS = [{
    "type": "function",
    "function": {
        "name": "bash",
        "description": "在当前目录执行一条 bash 命令,返回 stdout 和 stderr。",
        "parameters": {
            "type": "object",
            "properties": {"command": {"type": "string"}},
            "required": ["command"],
        },
    },
}]


def run_bash(command: str) -> str:
    p = subprocess.run(["/bin/bash", "-c", command], capture_output=True, text=True)
    return f"exit={p.returncode}\n{p.stdout}{p.stderr}"


def main(task: str) -> None:
    messages = [
        {"role": "system", "content": "You are a coding agent. Use the bash tool. When finished, reply with a short summary and no tool call."},
        {"role": "user", "content": task},
    ]
    for step in range(20):
        resp = client.chat.completions.create(
            model="deepseek-v4-flash",
            messages=messages,
            tools=TOOLS,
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
            command = json.loads(c.function.arguments)["command"]
            print(f"$ {command}")
            output = run_bash(command)
            print(output)
            messages.append({"role": "tool", "tool_call_id": c.id, "content": output})
    print("达到 20 轮上限,停止")


if __name__ == "__main__":
    main(" ".join(sys.argv[1:]))
