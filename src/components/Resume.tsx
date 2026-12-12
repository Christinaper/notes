import { useState } from 'react'
import { useLang, type B } from '../lang'
import { profile } from '../profile'
import { projects, tracks, type Track } from '../resume'

/** 没填的必填项显示成黄色标记，公开版构建会拦住它 */
export const Todo = ({ hint }: { hint: string }) => <span className="todo">待填 · {hint}</span>
const T = ({ v, hint }: { v: string; hint: string }) => v.trim() ? <>{v}</> : <Todo hint={hint} />
const Tb = ({ v, hint }: { v: B; hint: string }) => { const l = useLang(); return v[l].trim() ? <>{v[l]}</> : <Todo hint={hint} /> }

export const Segmented = <K extends string>({ value, onChange, items, label }: { value: K; onChange: (k: K) => void; items: [K, string][]; label: string }) => (
  <div className="seg" role="group" aria-label={label}>
    {items.map(([k, t]) => <button key={k} aria-pressed={k === value} onClick={() => onChange(k)}>{t}</button>)}
  </div>
)

export function Links() {
  const { links } = profile
  const items: [string, string][] = [
    ['GitHub', links.github], ['小红书 EnClub', links.enclub], ['X', links.x], ['TikTok', links.tiktok], ['YouTube', links.youtube],
  ]
  return <p className="links">{items.filter(([, u]) => u).map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p>
}

function Metrics({ id }: { id: string }) {
  const l = useLang(); const m = profile.metrics
  if (id !== 'enclub') return null
  const rows: [string, string, string][] = [
    ['posts', m.enclubPosts, l === 'zh' ? '累计发布' : 'posts'], ['views', m.enclubViews, l === 'zh' ? '总播放' : 'total views'],
    ['best', m.enclubBest, l === 'zh' ? '单条最高' : 'best post'], ['followers', m.enclubFollowers, l === 'zh' ? '粉丝' : 'followers'],
  ]
  const filled = rows.filter(r => r[1])
  return filled.length ? <>{filled.map(([k, v, t]) => <div key={k}><dt>{k}</dt><dd>{v} {t}</dd></div>)}</> : null
}

export function Resume() {
  const l = useLang()
  const [track, setTrack] = useState<Track>('dev')
  const t = tracks[track]
  const { education: ed, work } = profile
  const zh = l === 'zh'
  return (
    <div className="cv">
      <div className="cv-head">
        <h1><Tb v={profile.name} hint={zh ? '姓名' : 'name'} /></h1>
        <Segmented value={track} onChange={setTrack} label={zh ? '求职方向' : 'Target role'}
          items={(Object.keys(tracks) as Track[]).map(k => [k, tracks[k].label[l]])} />
      </div>
      <p className="target"><b>{zh ? '求职意向' : 'Looking for'}</b> {t.target[l]}</p>
      <p className="mono meta">
        {profile.city[l]} · <T v={profile.phone} hint={zh ? '手机' : 'phone'} /> · <T v={profile.email} hint="email" /> · {zh ? '到岗' : 'Available'} <Tb v={profile.available} hint={zh ? '到岗时间' : 'availability'} />
      </p>
      <Links />

      <h2>{zh ? '个人概述' : 'Summary'}</h2>
      <p className="lead">{t.intro[l]}</p>
      <ul>
        {t.summary[l].map(s => <li key={s}>{s}</li>)}
        {track === 'content' && profile.platforms[l] && <li>{zh ? '日常使用平台：' : 'Platforms I use daily: '}{profile.platforms[l]}</li>}
      </ul>

      <h2>{zh ? '项目' : 'Projects'}</h2>
      {t.projects.map(id => {
        const p = projects[id]
        return (
          <section key={id} className="cv-proj">
            <h3>{p.name[l]} <span className="kind">{p.kind[l]}</span></h3>
            <ul>
              {p.points[l].map(x => <li key={x}>{x}</li>)}
              {id === 'enclub' && profile.metrics.enclubPosts && <li className="mono">{zh ? `累计发布 ${profile.metrics.enclubPosts} 条` : `${profile.metrics.enclubPosts} posts published`}{profile.metrics.enclubViews && (zh ? `，总播放 ${profile.metrics.enclubViews}` : `, ${profile.metrics.enclubViews} total views`)}</li>}
            </ul>
          </section>
        )
      })}

      <h2>{zh ? '技能' : 'Skills'}</h2>
      <dl className="skills">
        {t.skills.map(([k, v]) => <div key={k.zh}><dt>{k[l]}</dt><dd>{v[l]}{k.zh === '语言' && profile.cet6 && (zh ? `；${profile.cet6}` : `; ${profile.cet6}`)}</dd></div>)}
      </dl>

      <h2>{zh ? '工作经历' : 'Experience'}</h2>
      <h3><Tb v={work.company} hint={zh ? '公司名' : 'company'} /> · {work.role[l]} <span className="kind mono"><T v={work.period} hint={zh ? '起止年月' : 'period'} /></span></h3>
      <ul>{work.points[l].map((x, i) => <li key={i}><T v={x} hint={zh ? '做过的事' : 'what you did'} /></li>)}</ul>

      <h2>{zh ? '教育背景' : 'Education'}</h2>
      <p><b><Tb v={ed.school} hint={zh ? '学校' : 'school'} /></b> · <Tb v={ed.major} hint={zh ? '专业与学历' : 'major & degree'} /> <span className="kind mono"><T v={ed.period} hint={zh ? '起止年月' : 'period'} /></span></p>
    </div>
  )
}

export { Metrics }
