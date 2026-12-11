# S1 后端

目标:让 `tests/test_api.py` 里的测试全部变绿。测试描述了接口应该怎么表现,实现由你来写。

在 WSL 里运行(仓库放在 WSL 的家目录下,不要放在 /mnt/c):

    cd backend
    python3 -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    pytest -q                          # 现在应该是全部失败(红)
    uvicorn app.main:app --reload      # 另开终端,浏览器打开 http://127.0.0.1:8000/docs

做完以后:回到站点的 Roadmap → S1,按里面的“拆解”一步走。
