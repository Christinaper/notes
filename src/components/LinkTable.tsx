import { useState } from 'react'
import { profile } from '../profile'
import { trackPage, tracks, type Track } from '../resume'

const base = () => (profile.links.site || location.origin + location.pathname).replace(/#.*$/, '')

export function LinkTable() {
  const [copied, setCopied] = useState('')
  const copy = async (u: string) => {
    try { await navigator.clipboard.writeText(u); setCopied(u) } catch { setCopied('') }
  }
  const rows: [string, string][] = []
  ;(Object.keys(tracks) as Track[]).forEach(k => {
    rows.push([`${tracks[k].target.zh}（中文）`, `${base()}#${trackPage[k]}-zh`])
    rows.push([`${tracks[k].target.en} (English)`, `${base()}#${trackPage[k]}-en`])
  })
  rows.push(['作品集 Portfolio', `${base()}#portfolio`], ['EnClub 视频', `${base()}#portfolio-enclub`])
  return (
    <div className="cv">
      <h1>链接表</h1>
      <p className="lead">这一页不会出现在导航里。给哪个 JD 就发哪一条，HR 看到的只有那一份简历。</p>
      <div className="scroll"><table><thead><tr><th>用途</th><th>链接</th><th /></tr></thead><tbody>
        {rows.map(([n, u]) => <tr key={u}><td>{n}</td><td className="mono">{u}</td><td><button onClick={() => copy(u)}>{copied === u ? '已复制' : '复制'}</button></td></tr>)}
      </tbody></table></div>
      <p className="meta mono">纯文本版（给 LLM 读）：{base()}llms.txt</p>
    </div>
  )
}
