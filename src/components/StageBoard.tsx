const STAGES = [
  { id: 'S0', name: '地基', can: '用测试证明自己的代码是对的，仓库有 README' },
  { id: 'S1', name: '小后端', can: '交付一个带测试的 FastAPI 后端' },
  { id: 'S2', name: '真数据库', can: '用迁移管理 PostgreSQL，改表结构不丢数据' },
  { id: 'S3', name: '登录和界面', can: '做登录，并证明别人的数据访问不到' },
  { id: 'S4', name: '接入模型', can: '让模型输出可校验，并说出准确率数字' },
  { id: 'S5', name: 'Agent 和审批', can: '做会停、会续、可拒绝的 Agent' },
  { id: 'S6', name: '上线和评估', can: '把它上线，并在改提示词后看出退步' },
]

/** 阶段条：重点放在“已经有了什么”和“做完之后你能说什么”，不列“还差多少” */
export function StageBoard({ now, done = [], have = [] }: { now: string; done?: string[]; have?: string[] }) {
  const cur = STAGES.find(s => s.id === now)
  return (
    <div className="sb">
      <ol className="sbstrip">
        {STAGES.map(s => {
          const st = done.includes(s.id) ? 'done' : s.id === now ? 'now' : 'next'
          return <li key={s.id} className={st}><b>{s.id}</b><span>{s.name}</span><i>{st === 'done' ? '已做出来' : st === 'now' ? '正在做' : ''}</i></li>
        })}
      </ol>
      {have.length > 0 && <>
        <h3>已经有的</h3>
        <ul>{have.map(h => <li key={h}>{h}</li>)}</ul>
      </>}
      {cur && <p className="sbnow"><b>{cur.id} 做完，你就能说：</b>{cur.can}。投递不用等它做完，现在就可以并行。</p>}
    </div>
  )
}
