// 把 data/applications.csv（私有）汇总成 src/pipeline.json（只有数量，没有公司名）
// 用法：node scripts/pipeline.mjs [--public|--private]
//   --public  让公开站也显示“投递进展”这一页；--private 关掉；都不写就保持上次的设置
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

export const STAGES = ['contacted', 'applied', 'replied', 'interview', 'offer']
export const CLOSED = ['open', 'rejected', 'withdrawn']

export function readRows(file) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'))
  const head = lines[0].split(',').map(s => s.trim())
  const rows = [], bad = []
  for (const line of lines.slice(1)) {
    const c = line.split(',').map(s => s.trim())
    const r = Object.fromEntries(head.map((k, i) => [k, c[i] ?? '']))
    r.n = r.n === '' ? 1 : Number(r.n)
    if (r.stage === 'offer') r.closed = 'open'
    if (!r.closed) r.closed = 'open'
    if (!r.track || !STAGES.includes(r.stage) || !CLOSED.includes(r.closed) || !Number.isInteger(r.n) || r.n < 1) bad.push(line)
    else rows.push(r)
  }
  return { head, rows, bad }
}

if (process.argv[1].endsWith('pipeline.mjs')) {
  const src = existsSync('data/applications.csv') ? 'data/applications.csv' : 'data/applications.example.csv'
  const { rows, bad } = readRows(src)
  bad.forEach(l => console.warn('跳过这一行：', l))
  const agg = new Map()
  let excluded = 0, latest = ''
  for (const r of rows) {
    if (r.date > latest) latest = r.date
    if (r.tag === 'lowq') { excluded += r.n; continue }       // 低质量外包：不计入
    const status = r.stage === 'offer' ? 'offer' : r.closed
    const k = [r.track, r.stage, status].join('|')
    agg.set(k, (agg.get(k) ?? 0) + r.n)
  }
  const prev = existsSync('src/pipeline.json') ? JSON.parse(readFileSync('src/pipeline.json', 'utf8')) : {}
  const pub = process.argv.includes('--public') ? true : process.argv.includes('--private') ? false : prev.public === true
  const out = {
    public: pub, updated: latest, excluded,
    rows: [...agg].map(([k, n]) => { const [track, stage, status] = k.split('|'); return { track, stage, status, n } }),
  }
  writeFileSync('src/pipeline.json', JSON.stringify(out, null, 2) + '\n')
  console.log(`来源 ${src}：计入 ${out.rows.reduce((a, r) => a + r.n, 0)} 份，排除 ${excluded} 份低质量；${bad.length} 行被跳过；公开站${pub ? '会' : '不会'}显示这一页`)
}
