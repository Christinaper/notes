import { useEffect, useRef, useState } from 'react'
import { useLang } from '../lang'
import { PUBLIC } from '../theme'
import data from '../pipeline.json'

type Row = { track: string; stage: string; status: string; n: number }
const rows = data.rows as Row[]
const STAGES = ['contacted', 'applied', 'replied', 'interview', 'offer']
const STATUSES = ['open', 'rejected', 'withdrawn', 'offer']
const L: Record<string, { zh: string; en: string }> = {
  contacted: { zh: '已打招呼', en: 'Contacted' }, applied: { zh: '已投简历', en: 'Applied' }, replied: { zh: '有回应', en: 'Replied' },
  interview: { zh: '面试', en: 'Interview' }, offer: { zh: 'Offer', en: 'Offer' },
  open: { zh: '进行中', en: 'In progress' }, rejected: { zh: '未通过', en: 'Closed' },
  withdrawn: { zh: '已撤回', en: 'Withdrawn' },
}
// 轨道颜色：用实色加透明度，不依赖 color-mix（iOS 15 不支持）
const TRACK_COLORS = ['#161513', '#C9A400', '#6C7F8C', '#8C5A3C', '#4F6B45', '#7B5EA7']

type Node = { id: string; label: string; col: number; value: number; y: number; h: number; color: string }
type Link = { s: Node; t: Node; v: number; sy: number; ty: number; color: string }

function layout(sel: string | null, w: number, h: number, lang: 'zh' | 'en') {
  const rs = sel ? rows.filter(r => r.track === sel) : rows
  const tracks = [...new Set(rows.map(r => r.track))]
  const col = (id: string, label: string, c: number, color: string): Node => ({ id, label, col: c, value: 0, y: 0, h: 0, color })
  const nodes: Node[] = [
    ...tracks.filter(t => rs.some(r => r.track === t)).map(t => col('t:' + t, t, 0, TRACK_COLORS[tracks.indexOf(t) % TRACK_COLORS.length])),
    ...STAGES.filter(s => rs.some(r => r.stage === s)).map(s => col('s:' + s, L[s][lang], 1, '#161513')),
    ...STATUSES.filter(s => rs.some(r => r.status === s)).map(s => col('u:' + s, L[s][lang], 2, s === 'open' || s === 'offer' ? '#C9A400' : '#9A958A')),
  ]
  const byId = new Map(nodes.map(n => [n.id, n]))
  const raw: { a: string; b: string; v: number; color: string }[] = []
  const add = (a: string, b: string, v: number, color: string) => {
    const f = raw.find(x => x.a === a && x.b === b && x.color === color)
    if (f) f.v += v; else raw.push({ a, b, v, color })
  }
  for (const r of rs) {
    const c = TRACK_COLORS[tracks.indexOf(r.track) % TRACK_COLORS.length]
    add('t:' + r.track, 's:' + r.stage, r.n, c)
    add('s:' + r.stage, 'u:' + r.status, r.n, c)
  }
  for (const l of raw) { byId.get(l.a)!.value += l.v; byId.get(l.b)!.value += l.v }
  // 每列的节点值是进出两边各算了一次，所以取一半以外的列：第 0 列只有出，第 2 列只有入，第 1 列取出
  for (const n of nodes) if (n.col === 1) n.value /= 2
  const gap = 14
  const colsTotal = [0, 1, 2].map(c => nodes.filter(n => n.col === c))
  const scale = Math.min(...colsTotal.filter(c => c.length).map(c => (h - gap * (c.length - 1)) / c.reduce((a, n) => a + n.value, 0)))
  for (const c of colsTotal) {
    const used = c.reduce((a, n) => a + n.value * scale, 0) + gap * (c.length - 1)
    let y = (h - used) / 2
    for (const n of c) { n.h = Math.max(n.value * scale, 3); n.y = y; y += n.h + gap }
  }
  const outOff = new Map<string, number>(), inOff = new Map<string, number>()
  const order = (a: Node, b: Node) => a.y - b.y
  const links: Link[] = []
  for (const l of [...raw].sort((x, y) => order(byId.get(x.a)!, byId.get(y.a)!) || order(byId.get(x.b)!, byId.get(y.b)!))) {
    const s = byId.get(l.a)!, t = byId.get(l.b)!, th = l.v * scale
    const so = outOff.get(s.id) ?? 0, to = inOff.get(t.id) ?? 0
    links.push({ s, t, v: l.v, sy: s.y + so, ty: t.y + to, color: l.color })
    outOff.set(s.id, so + th); inOff.set(t.id, to + th)
  }
  return { nodes, links, scale, tracks }
}

export function Pipeline() {
  const lang = useLang()
  const [sel, setSel] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(360)
  useEffect(() => {
    const el = box.current; if (!el) return
    const read = () => setW(Math.max(280, Math.floor(el.clientWidth)))
    read()
    if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', read); return () => window.removeEventListener('resize', read) }
    const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect()
  }, [])
  const zh = lang === 'zh'
  const total = rows.reduce((a, r) => a + r.n, 0)
  const tracks = [...new Set(rows.map(r => r.track))]
  const narrow = w < 520
  const padL = narrow ? 82 : 110, padR = narrow ? 86 : 100, nodeW = 10
  const cut = (t: string) => (narrow && t.length > 11 ? t.slice(0, 10) + '…' : t)
  const H = narrow ? 300 : 340
  const { nodes, links, scale } = layout(sel, w, H - 20, lang)
  const x = (c: number) => padL + (c * (w - padL - padR - nodeW)) / 2
  const responded = rows.filter(r => !['contacted', 'applied'].includes(r.stage)).reduce((a, r) => a + r.n, 0)
  const waiting = rows.filter(r => ['contacted', 'applied'].includes(r.stage) && r.status === 'open').reduce((a, r) => a + r.n, 0)

  if (!total) return (
    <div className="pl">
      <h1>{zh ? '投递进展' : 'Application pipeline'}</h1>
      <p className="lead">{zh ? '还没有数据。投出第一份后，这里会出现一张从岗位方向流向进展的图。' : 'No data yet. Once the first application is in, a flow from role to progress appears here.'}</p>
    </div>
  )
  return (
    <div className="pl">
      <h1>{zh ? '投递进展' : 'Application pipeline'}</h1>
      <p className="lead">
        {zh ? `共 ${total} 份，其中 ${waiting} 份在等回复，${responded} 份已有回应。` : `${total} in total, ${waiting} waiting for a reply, ${responded} with a response.`}
        {data.updated && <span className="mono"> {zh ? '更新于' : 'Updated'} {data.updated}</span>}
      </p>
      <div className="chips" role="group" aria-label={zh ? '按岗位方向筛选' : 'Filter by role'}>
        <button className={sel === null ? 'on' : ''} onClick={() => setSel(null)}>{zh ? '全部' : 'All'}</button>
        {tracks.map(t => <button key={t} className={sel === t ? 'on' : ''} onClick={() => setSel(sel === t ? null : t)}>{t}</button>)}
      </div>
      <div ref={box} className="plbox">
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img"
          aria-label={zh ? '投递进展桑基图：岗位方向、进展、状态' : 'Sankey: role, stage, status'}>
          <g transform="translate(0,10)">
            {links.map((l, i) => {
              const x0 = x(l.s.col) + nodeW, x1 = x(l.t.col), th = l.v * scale, mx = (x0 + x1) / 2
              return <path key={i} d={`M${x0},${l.sy + th / 2} C${mx},${l.sy + th / 2} ${mx},${l.ty + th / 2} ${x1},${l.ty + th / 2}`}
                fill="none" stroke={l.color} strokeOpacity=".32" strokeWidth={Math.max(th, 1)} />
            })}
            {nodes.map(n => {
              const left = n.col === 0, right = n.col === 2
              const tx = left ? x(0) - 6 : right ? x(2) + nodeW + 6 : x(1) + nodeW + 6
              return <g key={n.id}>
                <rect x={x(n.col)} y={n.y} width={nodeW} height={n.h} fill={n.color} />
                <text className="pl-t" style={{ fontSize: narrow ? 10.5 : 12 }} x={tx} y={n.y + n.h / 2} textAnchor={left ? 'end' : 'start'}>
                  <tspan x={tx} dy="-.2em">{cut(n.label)}</tspan><tspan x={tx} dy="1.2em">{n.value}</tspan>
                </text>
              </g>
            })}
          </g>
        </svg>
      </div>
      <div className="scroll"><table>
        <thead><tr><th>{zh ? '岗位方向' : 'Role'}</th>{STAGES.map(s => <th key={s}>{L[s][lang]}</th>)}</tr></thead>
        <tbody>{tracks.map(t => <tr key={t}><td>{t}</td>{STAGES.map(s => <td key={s} className="mono">{rows.filter(r => r.track === t && r.stage === s).reduce((a, r) => a + r.n, 0) || '·'}</td>)}</tr>)}</tbody>
      </table></div>
      {!PUBLIC && (data as { excluded?: number }).excluded ? <p className="meta">{zh ? `另有 ${(data as { excluded?: number }).excluded} 份低质量外包没有计入。` : `${(data as { excluded?: number }).excluded} low-quality outsourcing leads are not counted.`}</p> : null}
      <p className="meta">{zh ? '每份投递只算到过的最远一步。宽度表示份数。' : 'Each application counts at the furthest step it reached. Width shows how many.'}</p>
    </div>
  )
}
