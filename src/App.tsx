import { useEffect, useState } from 'react'
import { MDXProvider } from '@mdx-js/react'
import { Flow } from './components/Flow'
import { Walk } from './components/Walk'
import { ClipDemo } from './components/ClipDemo'
import { Checklist } from './components/Checklist'
import { Status } from './components/Status'
import { Ask, Problem } from './components/Blocks'
import { Portfolio } from './components/Portfolio'
import { EnclubVideos } from './components/EnclubVideos'
import { LinkTable } from './components/LinkTable'
import { Pipeline } from './components/Pipeline'
import { StageBoard } from './components/StageBoard'
import { useLang, setLang } from './lang'
import { useTheme, setTheme, PUBLIC } from './theme'
import { profile } from './profile'
import { SECTIONS, TOPICS } from './topics'

const components = {
  Flow, Walk, ClipDemo, Checklist, Status, Ask, Problem, Portfolio, EnclubVideos, LinkTable, Pipeline, StageBoard,
  table: (p: object) => <div className="scroll"><table {...p} /></div>,
}
const KEY = 'notes.done'
const stale = (v: string) => (Date.now() - new Date(v + '-01').getTime()) / 864e5 > 92
const readDone = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}

/** #resume-agent-en 这样的直链：末尾的 -en / -zh 指定语言，其余是页面 id */
function parseHash(): string {
  const raw = location.hash.slice(1)
  const m = raw.match(/^(.*)-(en|zh)$/)
  if (m && TOPICS.some(t => t.id === m[1])) { setLang(m[2] as 'en' | 'zh'); return m[1] }
  return raw
}
function useRoute() {
  const [id, setId] = useState(parseHash)
  useEffect(() => {
    const on = () => { setId(parseHash()); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return id
}
const LAST = 'notes.lastResume'
const readLast = () => { try { return sessionStorage.getItem(LAST) ?? '' } catch { return '' } }

export default function App() {
  const id = useRoute()
  const [done, setDone] = useState(readDone)
  const home = TOPICS.find(t => t.id === (PUBLIC ? 'portfolio' : TOPICS[0].id)) ?? TOPICS[0]
  const topic = TOPICS.find(t => t.id === id) ?? home
  const same = TOPICS.filter(t => t.section === topic.section && (!t.hidden || t === topic))
  const [lastResume, setLastResume] = useState(readLast)
  useEffect(() => {
    if (topic.id.startsWith('resume-')) {
      setLastResume(topic.id)
      try { sessionStorage.setItem(LAST, topic.id) } catch { /* 只保留本次 */ }
    }
  }, [topic.id])
  const at = same.indexOf(topic)
  const toggle = (t: string) => {
    const next = done.includes(t) ? done.filter(d => d !== t) : [...done, t]
    setDone(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* 只保留本次 */ }
  }
  const learnable = !['About', 'Roadmap', 'Resume', 'Portfolio'].includes(topic.section) && topic.id !== 'pipeline'
  const lang = useLang()
  const theme = useTheme()
  const solo = PUBLIC || same.length < 2
  const brand = PUBLIC ? (profile.name[lang] || (lang === 'zh' ? '【姓名】' : '[Name]')) : 'Engineering Notes'
  useEffect(() => { if (PUBLIC) document.title = `${brand} · ${topic.title.replace(/ .*$/, '')}` }, [brand, topic.title])

  return (
    <div className={topic.wide ? 'site wide' : 'site'}>
      <header className="top">
        <a className="brand" href={`#${home.id}`}>{brand}</a>
        <nav className="tabs" aria-label="栏目">
          {PUBLIC
            ? <>
                {lastResume && <a href={`#${lastResume}`} aria-current={topic.section === 'Resume' ? 'page' : undefined}>Resume</a>}
                <a href="#portfolio" aria-current={topic.section === 'Portfolio' ? 'page' : undefined}>Portfolio</a>
              </>
            : SECTIONS.map(s => (
                <a key={s} href={`#${TOPICS.find(t => t.section === s && !t.hidden)!.id}`} aria-current={s === topic.section ? 'page' : undefined}>
                  <i>[</i>{s}<i>]</i>
                </a>
              ))}
        </nav>
        <div className="prefs">
          <div className="seg" role="group" aria-label="语言 / Language">
            <button aria-pressed={lang === 'zh'} onClick={() => setLang('zh')}>中</button>
            <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
          </div>
          <div className="seg" role="group" aria-label="配色 / Theme">
            <button aria-pressed={theme === 'paper'} onClick={() => setTheme('paper')}>Paper</button>
            <button aria-pressed={theme === 'story'} onClick={() => setTheme('story')}>Story</button>
          </div>
        </div>
      </header>
      <div className={solo ? 'body solo' : 'body'}>
        {!solo && <aside aria-label="本栏目目录">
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
        </aside>}
        <main>
          <article key={topic.id}>
            {!topic.bare && <header>
              <h1>{topic.title}</h1>
              <p className="sub">{topic.short}</p>
              {topic.verified && <p className="info">核实于 {topic.verified}{stale(topic.verified) && '，已超过 3 个月，引用前请重新核对。'}</p>}
              {topic.roles && <p className="info">{topic.layer}层，{topic.must ? '第一版必做' : '进阶项'}。对应岗位：{topic.roles}</p>}
            </header>}
            <MDXProvider components={components}><topic.Body /></MDXProvider>
            {!PUBLIC && <footer>
              {learnable
                ? <button className="primary" aria-pressed={done.includes(topic.id)} onClick={() => toggle(topic.id)}>
                    {done.includes(topic.id) ? '已掌握（点击取消）' : '标记为掌握'}
                  </button>
                : <span />}
              <span className="pager">
                {same[at - 1] && <a href={`#${same[at - 1].id}`}>上一篇：{same[at - 1].title}</a>}
                {same[at + 1] && <a href={`#${same[at + 1].id}`}>下一篇：{same[at + 1].title}</a>}
              </span>
            </footer>}
          </article>
        </main>
      </div>
    </div>
  )
}
