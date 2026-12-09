# 工程手册

    npm install
    npm run dev          # 本地开发
    npm run build        # 类型检查并构建到 dist/

加一篇：在 src/content/ 新建 .mdx，导出 meta，导航和首页自动出现。
图解用 <Flow actors={[...]} scenarios={[{name, steps:[{from,to,label,note,kind}]}]} />。

## 后续阶段（有具体问题才加）

| 阶段 | 加什么 | 解决的问题 |
|---|---|---|
| 现在 | 静态 React + MDX | 查阅和复习 |
| 2 | FastAPI + SQLite | 进度和笔记存在浏览器里，换设备就没了 |
| 3 | DeepSeek 流式问答（读当前页面内容） | 看不懂时就地提问；练 LLM API |
| 4 | 手写 Agent Loop，再换 PI（RPC 子进程） | 让它能出题、批改、搜手册；练工具调用 |
| 5 | PostgreSQL + pgvector | 页面和笔记多到需要语义检索 |
