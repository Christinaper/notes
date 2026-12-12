import { useEffect, useState } from 'react'
import { MDXProvider } from '@mdx-js/react'
import { Flow } from './components/Flow'
import { Walk } from './components/Walk'
import { ClipDemo } from './components/ClipDemo'
import { Checklist } from './components/Checklist'
import { Status } from './components/Status'
import { Ask, Problem } from './components/Blocks'
import { SECTIONS, TOPICS } from './topics'

const components = {
  Flow, Walk, ClipDemo, Checklist, Status, Ask, Problem,
  table: (p: object) => <div className="scroll"><table {...p} /></div>,
}
const KEY = 'notes.done'
const stale = (v: string) => (Date.now() - new Date(v + '-01').getTime()) / 864e5 > 92
const readDone = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}

function useRoute() {
  const [id, setId] = useState(location.hash.slice(1))
  useEffect(() => {
    const on = () => { setId(location.hash.slice(1)); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return id
}

export default function App() {
  const id = useRoute()
  const [done, setDone] = useState(readDone)
  const idx = Math.max(0, TOPICS.findIndex(t => t.id === id))
  const topic = TOPICS[idx]
  const same = TOPICS.filter(t => t.section === topic.section)
  const at = same.indexOf(topic)
  const toggle = (t: string) => {
    const next = done.includes(t) ? done.filter(d => d !== t) : [...done, t]
    setDone(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* 只保留本次 */ }
  }
  const learnable = topic.section !== 'About' && topic.section !== 'Roadmap'

  return (
    <div className={topic.wide ? 'site wide' : 'site'}>
      <header className="top">
        <a className="brand" href={`#${TOPICS[0].id}`}>Engineering Notes</a>
        <nav className="tabs" aria-label="栏目">
          {SECTIONS.map(s => (
            <a key={s} href={`#${TOPICS.find(t => t.section === s)!.id}`} aria-current={s === topic.section ? 'page' : undefined}>
              <i>[</i>{s}<i>]</i>
            </a>
          ))}
        </nav>
      </header>
      <div className="body">
        <aside aria-label="本栏目目录">
          <ul>
            {same.map(t => (
              <li key={t.id}>
                <a href={`#${t.id}`} aria-current={t.id === topic.id ? 'page' : undefined}>
                  {learnable && <span className={done.includes(t.id) ? 'dot full' : 'dot'} aria-label={done.includes(t.id) ? '已掌握' : '未掌握'} />}
                  {t.title}
                </a>
              </li>
            ))}
          </ul>
          {learnable && <p className="count">已掌握 {same.filter(t => done.includes(t.id)).length} / {same.length}</p>}
        </aside>
        <main>
          <article key={topic.id}>
            <header>
              <h1>{topic.title}</h1>
              <p className="sub">{topic.short}</p>
              {topic.verified && <p className="info">核实于 {topic.verified}{stale(topic.verified) && '，已超过 3 个月，引用前请重新核对。'}</p>}
              {topic.roles && <p className="info">{topic.layer}层，{topic.must ? '第一版必做' : '进阶项'}。对应岗位：{topic.roles}</p>}
            </header>
            <MDXProvider components={components}><topic.Body /></MDXProvider>
            <footer>
              {learnable
                ? <button className="primary" aria-pressed={done.includes(topic.id)} onClick={() => toggle(topic.id)}>
                    {done.includes(topic.id) ? '已掌握（点击取消）' : '标记为掌握'}
                  </button>
                : <span />}
              <span className="pager">
                {same[at - 1] && <a href={`#${same[at - 1].id}`}>上一篇：{same[at - 1].title}</a>}
                {same[at + 1] && <a href={`#${same[at + 1].id}`}>下一篇：{same[at + 1].title}</a>}
              </span>
            </footer>
          </article>
        </main>
      </div>
    </div>
  )
}
