import { useLang, type B } from '../lang'
import { profile } from '../profile'
import { jobsFor, JOB_TYPE } from '../jobs'
import { projects, type Variant } from '../resume'
import { variants } from '../variants'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** 没填的必填项显示成黄色标记，公开版构建会拦住它 */
export const Todo = ({ hint }: { hint: string }) => <span className="todo">待填 · {hint}</span>
const T = ({ v, hint }: { v: string; hint: string }) => v.trim() ? <>{v}</> : <Todo hint={hint} />
const Tb = ({ v, hint }: { v: B; hint: string }) => { const l = useLang(); return v[l].trim() ? <>{v[l]}</> : <Todo hint={hint} /> }

export function Links() {
  const { links } = profile
  const items: [string, string][] = [
    ['GitHub', links.github], ['小红书 EnClub', links.enclub], ['X', links.x], ['TikTok', links.tiktok], ['YouTube', links.youtube],
  ]
  return <p className="links">{items.filter(([, u]) => u).map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p>
}

export function Metrics({ id }: { id: string }) {
  const l = useLang(); const m = profile.metrics
  if (id !== 'enclub') return null
  const rows: [string, string, string][] = [
    ['posts', m.enclubPosts, l === 'zh' ? '累计发布' : 'posts'], ['views', m.enclubViews, l === 'zh' ? '总播放' : 'total views'],
    ['best', m.enclubBest, l === 'zh' ? '单条最高' : 'best post'], ['followers', m.enclubFollowers, l === 'zh' ? '粉丝' : 'followers'],
  ]
  const filled = rows.filter(r => r[1])
  return filled.length ? <>{filled.map(([k, v, t]) => <div key={k}><dt>{k}</dt><dd>{v} {t}</dd></div>)}</> : null
}

/** 只负责显示。编辑时传进来的是草稿。 */
export function ResumeView({ v }: { v: Variant }) {
  const l = useLang()
  const { education: ed } = profile
  const jobs = jobsFor(v)
  const zh = l === 'zh'
  return (
    <div className="cv">
      <div className="cv-head"><h1><Tb v={profile.name} hint={zh ? '姓名' : 'name'} /></h1></div>
      <p className="target"><b>{zh ? '求职意向' : 'Looking for'}</b> {v.target[l] || <Todo hint={zh ? '求职意向' : 'target'} />}</p>
      <p className="mono meta">
        {profile.city[l]} · <T v={profile.phone} hint={zh ? '手机' : 'phone'} /> · <T v={profile.email} hint="email" /> · {zh ? '到岗' : 'Available'} <Tb v={profile.available} hint={zh ? '到岗时间' : 'availability'} />
      </p>
      <Links />

      <h2>{zh ? '个人概述' : 'Summary'}</h2>
      {v.intro[l] && <p className="lead">{v.intro[l]}</p>}
      <ul>
        {v.summary[l].map((s, i) => <li key={i}>{s}</li>)}
        {v.showPlatforms && profile.platforms[l] && <li>{zh ? '日常使用平台：' : 'Platforms I use daily: '}{profile.platforms[l]}</li>}
      </ul>

      <h2>{zh ? '项目' : 'Projects'}</h2>
      {v.projects.map(pj => {
        const p = projects[pj.id]
        if (!p) return null
        const points = pj.points?.[l]?.length ? pj.points[l] : p.points[l]
        const stack = pj.stack?.length ? pj.stack : p.stack
        return (
          <section key={pj.id} className="cv-proj">
            <h3>{p.name[l]} <span className="kind">{p.kind[l]}</span></h3>
            <ul>
              {points.map((x, i) => <li key={i}>{x}</li>)}
              {pj.id === 'enclub' && profile.metrics.enclubPosts && <li className="mono">{zh ? `累计发布 ${profile.metrics.enclubPosts} 条` : `${profile.metrics.enclubPosts} posts published`}{profile.metrics.enclubViews && (zh ? `，总播放 ${profile.metrics.enclubViews}` : `, ${profile.metrics.enclubViews} total views`)}</li>}
            </ul>
            <p className="mono meta">{stack.join(' · ')}</p>
          </section>
        )
      })}

      <h2>{zh ? '技能' : 'Skills'}</h2>
      <dl className="skills">
        {v.skills.map((s, i) => <div key={i}><dt>{s.k[l]}</dt><dd>{s.v[l]}{s.k.zh === '语言' && profile.cet6 && (zh ? `；${profile.cet6}` : `; ${profile.cet6}`)}</dd></div>)}
      </dl>

      {jobs.length > 0 && <h2>{zh ? '工作经历' : 'Experience'}</h2>}
      {jobs.map((j, ji) => <div key={ji}>
        <h3><Tb v={j.company} hint={zh ? '公司名' : 'company'} /> · {j.role[l]}{j.type && j.type !== 'full' && <span className="kind mono"> [{JOB_TYPE[j.type][l]}]</span>} <span className="kind mono"><T v={j.period} hint={zh ? '起止年月' : 'period'} /></span></h3>
        <ul>{j.points[l].map((x, i) => <li key={i}><T v={x} hint={zh ? '做过的事' : 'what you did'} /></li>)}</ul>
      </div>)}

      <h2>{zh ? '教育背景' : 'Education'}</h2>
      <p><b><Tb v={ed.school} hint={zh ? '学校' : 'school'} /></b> · <Tb v={ed.major} hint={zh ? '专业与学历' : 'major & degree'} /> <span className="kind mono"><T v={ed.period} hint={zh ? '起止年月' : 'period'} /></span></p>
    </div>
  )
}

// 编辑器只在开发服务器里存在，公开版和单文件预览里这段会被整体去掉
const Editor = import.meta.env.DEV ? lazy(() => import('./ResumeEditor')) : null

const A4_H = 296, PAD_Y = 11 // mm；内容区高度 = 296 - 2*11
const MM = 96 / 25.4
const FS_MAX = 10.2, FS_MIN = 7.6 // pt
const CAN_PRINT = import.meta.env.MODE !== 'single' // 单文件预览（Artifact）里不能打印

/** 在 A4 一页里找到能放下的最大字号：从大往小试，每次读真实排版高度 */
function fitSheet(sheet: HTMLElement, inner: HTMLElement) {
  let fs = FS_MAX
  const avail = (A4_H - 2 * PAD_Y) * MM
  sheet.style.setProperty('--fs', String(fs))
  while (inner.scrollHeight > avail && fs > FS_MIN) { fs = Math.round((fs - 0.2) * 10) / 10; sheet.style.setProperty('--fs', String(fs)) }
  return { fs, over: inner.scrollHeight > avail }
}

export function ResumePage({ slug }: { slug: string }) {
  const l = useLang()
  const saved = variants.find(v => v.slug === slug)!
  const [draft, setDraft] = useState<Variant | null>(null)
  const [editing, setEditing] = useState(() => { try { return sessionStorage.getItem('notes.editing') === slug } catch { return false } })
  const [fit, setFit] = useState(false)
  const [info, setInfo] = useState({ fs: FS_MAX, over: false })
  const sheet = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const shown = draft ?? saved

  const measure = useCallback(() => {
    if (sheet.current && inner.current) setInfo(fitSheet(sheet.current, inner.current))
  }, [])
  // 预览打开时，内容、语言或字体加载完成后重新适配
  useLayoutEffect(() => { if (fit) measure() }, [fit, shown, l, measure])
  useEffect(() => { if (fit) void document.fonts.ready.then(measure) }, [fit, measure])

  // 浏览器自己的打印（Ctrl+P）也走同一套：打印前套上 A4 样式并适配，打印后还原
  useEffect(() => {
    const title = document.title
    const before = () => {
      const s = sheet.current; if (!s || !inner.current) return
      s.dataset.fit = '1'; measure()
      document.title = `${profile.name[l] || 'Resume'} - ${slug} - ${l}`
    }
    const after = () => { if (sheet.current && !fit) delete sheet.current.dataset.fit; document.title = title }
    addEventListener('beforeprint', before); addEventListener('afterprint', after)
    return () => { removeEventListener('beforeprint', before); removeEventListener('afterprint', after) }
  }, [fit, l, slug, measure])

  const exportPdf = () => { setFit(true); requestAnimationFrame(() => requestAnimationFrame(() => window.print())) }

  return (
    <>
      {(Editor || CAN_PRINT) && (
        <div className="editbar pdfbar">
          {Editor && <button onClick={() => setEditing(e => !e)} aria-pressed={editing}>{editing ? '收起编辑器' : '编辑这份简历'}</button>}
          {CAN_PRINT && <>
            <button onClick={() => setFit(f => !f)} aria-pressed={fit}>A4 一页预览</button>
            <button className="primary" onClick={exportPdf}>导出 PDF</button>
          </>}
          {fit && <span className={info.over ? 'mono fit-bad' : 'mono'}>
            {info.over ? `已缩到最小字号 ${info.fs}pt 仍超出一页，请删减内容` : `正文字号 ${info.fs}pt，一页放得下`}
          </span>}
          {!fit && editing && <span className="mono">改动实时预览；点「保存」才写入 src/resumes/{slug}.json</span>}
        </div>
      )}
      <div className={Editor && editing ? 'editwrap' : undefined}>
        {Editor && editing && <Suspense fallback={null}><Editor saved={saved} onDraft={setDraft} /></Suspense>}
        <div className="sheet-scroll">
          <div className="sheet" ref={sheet} data-fit={fit ? '1' : undefined}>
            <div className="sheet-in" ref={inner}><ResumeView v={shown} /></div>
          </div>
        </div>
      </div>
    </>
  )
}
