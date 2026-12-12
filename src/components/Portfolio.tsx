import { useLang } from '../lang'
import { profile } from '../profile'
import { projects } from '../resume'
import { Links, Metrics } from './Resume'

const order = ['harness', 'notes', 'enclub', 'confettia']

export function Portfolio() {
  const l = useLang(); const zh = l === 'zh'
  const siteLink: Record<string, [string, string][]> = {
    harness: [], confettia: [],
    notes: profile.links.notesSite ? [[zh ? '在线查看' : 'Live site', profile.links.notesSite]] : [],
    enclub: [[zh ? '9:16 视频作品' : '9:16 videos', '#portfolio-enclub'], ...(profile.links.enclub ? [[zh ? '账号主页' : 'Account', profile.links.enclub] as [string, string]] : [])],
  }
  return (
    <div className="cv">
      <h1>{zh ? '作品集' : 'Portfolio'}</h1>
      <p className="lead">{zh ? '四个个人项目。每个项目只写做过、能核对的事。' : 'Four personal projects. Each one lists only what I did and what can be checked.'}</p>
      <Links />
      <div className="cards">
        {order.map(id => {
          const p = projects[id]
          const links = siteLink[id]
          return (
            <section key={id} className="pcard">
              <p className="kind mono">{p.kind[l]}</p>
              <h2>{p.name[l]}</h2>
              <p>{p.summary[l]}</p>
              <p className="tags">{p.stack.map(s => <span key={s} className="tag">{s}</span>)}</p>
              <dl className="facts">
                {p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v[l]}</dd></div>)}
                <Metrics id={id} />
              </dl>
              <ul>{p.points[l].map(x => <li key={x}>{x}</li>)}</ul>
              {links.length > 0 && <p className="links">{links.map(([n, u]) => <a key={n} href={u} {...(u.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' })}>{n}</a>)}</p>}
            </section>
          )
        })}
      </div>
    </div>
  )
}
