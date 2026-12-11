type Apps = { submitted: number | null; replied: number | null; interviews: number | null }
type P = {
  stage: string; stage_title: string; updated: string; energy: number | null
  doing: string; last_done: string; next_step: string; blockers: string[]
  applications: Apps; weekly_goal: number | null
}

const fill = (n: number | null) => (n === null ? <span className="none">未填</span> : n)

export function Status(p: P) {
  const days = Math.floor((Date.now() - new Date(p.updated).getTime()) / 864e5)
  const old = days > 7
  return (
    <section className="status" aria-label="当前状态">
      <dl>
        <dt>现在在</dt><dd>{p.stage} {p.stage_title}</dd>
        <dt>精力（自评 1–5）</dt>
        <dd>{p.energy === null ? <span className="none">未填</span>
          : <span className="energy" role="img" aria-label={`${p.energy} / 5`}>{'●'.repeat(p.energy)}{'○'.repeat(5 - p.energy)}</span>}</dd>
        <dt>在做</dt><dd>{p.doing}</dd>
        <dt>刚做完</dt><dd>{p.last_done}</dd>
        <dt>下一小步</dt><dd className="next"><mark>{p.next_step}</mark></dd>
        <dt>卡住的</dt>
        <dd>{p.blockers.length ? <ul>{p.blockers.map(b => <li key={b}>{b}</li>)}</ul> : <span className="none">没有</span>}</dd>
        <dt>投递</dt>
        <dd>已投 {fill(p.applications.submitted)}，有回复 {fill(p.applications.replied)}，面试 {fill(p.applications.interviews)}；本周目标 {fill(p.weekly_goal)}</dd>
      </dl>
      <footer className={old ? 'old' : ''}>
        更新于 {p.updated}{old ? `，已 ${days} 天没更新。先改下面三行：精力、刚做完、下一小步。` : ''}
      </footer>
    </section>
  )
}
