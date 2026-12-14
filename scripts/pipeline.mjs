// 把 data/applications.csv（私有，含公司名）汇总成 src/pipeline.json（只有数量，不含公司名）
// 用法：node scripts/pipeline.mjs [--public]    加 --public 才会让公开站出现这一页
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const src = existsSync('data/applications.csv') ? 'data/applications.csv' : 'data/applications.example.csv'
const lines = readFileSync(src, 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'))
const head = lines[0].split(',').map(s => s.trim())
const idx = k => head.indexOf(k)
const STAGES = ['applied', 'replied', 'interview', 'offer']
const CLOSED = ['open', 'rejected', 'withdrawn']
const agg = new Map()
let latest = '', bad = 0
for (const line of lines.slice(1)) {
  const c = line.split(',').map(s => s.trim())
  const track = c[idx('track')], stage = c[idx('stage')]
  let closed = c[idx('closed')] || 'open'
  if (stage === 'offer') closed = 'open'
  if (!track || !STAGES.includes(stage) || !CLOSED.includes(closed)) { bad++; console.warn('跳过这一行：', line); continue }
  const status = stage === 'offer' ? 'offer' : closed
  const k = [track, stage, status].join('|')
  agg.set(k, (agg.get(k) ?? 0) + 1)
  const d = c[idx('date')] ?? ''
  if (d > latest) latest = d
}
const isPublic = process.argv.includes('--public')
const out = {
  public: isPublic || (existsSync('src/pipeline.json') && JSON.parse(readFileSync('src/pipeline.json', 'utf8')).public === true && !process.argv.includes('--private')),
  updated: latest,
  rows: [...agg].map(([k, n]) => { const [track, stage, status] = k.split('|'); return { track, stage, status, n } }),
}
writeFileSync('src/pipeline.json', JSON.stringify(out, null, 2) + '\n')
console.log(`来源 ${src}：${out.rows.reduce((a, r) => a + r.n, 0)} 次投递，${bad} 行被跳过；公开站${out.public ? '会' : '不会'}显示这一页`)
