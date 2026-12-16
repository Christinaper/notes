// 用命令更新投递记录，不用手改 csv。改完会自动重新汇总，开着 npm run dev 的页面会立刻变。
//   node scripts/apply.mjs add   <方向> <stage> [份数] [--channel Boss] [--company 名称] [--lowq]
//   node scripts/apply.mjs move  <方向> <从stage> <到stage> [份数] [--channel Boss] [--company 名称] [--lowq]
//   node scripts/apply.mjs close <方向> <stage> <rejected|withdrawn> [份数] [--channel ..] [--company ..] [--lowq]
//   node scripts/apply.mjs show
// 例：今天打了 12 个招呼         node scripts/apply.mjs add "AI Agent" contacted 12 --channel Boss
//     其中 3 个回复了、简历投出   node scripts/apply.mjs move "AI Agent" contacted applied 3 --channel Boss
//     有 2 份没了下文就关掉       node scripts/apply.mjs close "AI Agent" applied rejected 2
//     一个外包                    node scripts/apply.mjs add "AI Agent" applied 1 --lowq
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { STAGES, CLOSED, readRows } from './pipeline.mjs'

const FILE = 'data/applications.csv'
if (!existsSync(FILE)) { copyFileSync('data/applications.example.csv', FILE); console.log('已从示例创建 data/applications.csv，里面的示例行请自己删掉或改掉') }

const args = process.argv.slice(2)
const flags = {}, pos = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--lowq') flags.lowq = true
  else if (args[i] === '--channel' || args[i] === '--company') flags[args[i].slice(2)] = args[++i]
  else pos.push(args[i])
}
const [cmd, track, a, b, c] = pos
const today = new Date().toISOString().slice(0, 10)
const text = readFileSync(FILE, 'utf8')
const { head, rows, bad } = readRows(FILE)
if (bad.length) { console.error('csv 里有不合规的行，先修好再用命令：\n' + bad.join('\n')); process.exit(1) }
const comments = text.split(/\r?\n/).filter(l => l.startsWith('#'))

const key = r => [r.track, r.channel, r.company, r.stage, r.closed, r.tag].join('|')
const match = (r, stage, closed = 'open') =>
  r.track === track && r.stage === stage && r.closed === closed &&
  (r.tag === 'lowq') === !!flags.lowq && (!flags.channel || r.channel === flags.channel) && (!flags.company || r.company === flags.company)
const num = s => { const n = s === undefined ? 1 : Number(s); if (!Number.isInteger(n) || n < 1) { console.error('份数要是正整数'); process.exit(1) } return n }
const need = (s, list, what) => { if (!list.includes(s)) { console.error(`${what} 只能是：${list.join(' / ')}`); process.exit(1) } }
const put = r => { const f = rows.find(x => key(x) === key(r)); if (f) { f.n += r.n; f.date = today } else rows.push({ ...r, date: today }) }
const take = (stage, n, closed) => {                    // 从匹配的行里扣掉 n 份（先扣旧的），返回被扣的行的信息
  const pool = rows.filter(r => match(r, stage, closed)).sort((x, y) => x.date.localeCompare(y.date))
  if (pool.reduce((s, r) => s + r.n, 0) < n) { console.error(`${track} 在 ${stage} 只有 ${pool.reduce((s, r) => s + r.n, 0)} 份，不够 ${n} 份`); process.exit(1) }
  const out = []; let left = n
  for (const r of pool) { const t = Math.min(r.n, left); r.n -= t; left -= t; out.push({ ...r, n: t }); if (!left) break }
  return out
}

if (cmd === 'show') {
  const g = new Map(); for (const r of rows) { const k = `${r.tag === 'lowq' ? '[低质量] ' : ''}${r.track}  ${r.stage}${r.closed === 'open' ? '' : '/' + r.closed}`; g.set(k, (g.get(k) ?? 0) + r.n) }
  for (const [k, n] of [...g].sort()) console.log(`${String(n).padStart(4)}  ${k}`); process.exit(0)
} else if (cmd === 'add') {
  need(a, STAGES, 'stage')
  put({ track, channel: flags.channel ?? '', company: flags.company ?? '', stage: a, closed: 'open', tag: flags.lowq ? 'lowq' : '', n: num(b), note: '' })
} else if (cmd === 'move') {
  need(a, STAGES, '起点 stage'); need(b, STAGES, '终点 stage')
  for (const r of take(a, num(c), 'open')) put({ ...r, stage: b, closed: 'open' })
} else if (cmd === 'close') {
  need(a, STAGES, 'stage'); need(b, CLOSED.filter(x => x !== 'open'), '结果')
  for (const r of take(a, num(c), 'open')) put({ ...r, closed: b })
} else { console.error('用法见文件开头的注释'); process.exit(1) }

const cols = head
const csv = [...comments, cols.join(','), ...rows.filter(r => r.n > 0).sort((x, y) => x.date.localeCompare(y.date)).map(r => cols.map(k => r[k] ?? '').join(','))].join('\n') + '\n'
writeFileSync(FILE, csv)
execFileSync('node', ['scripts/pipeline.mjs'], { stdio: 'inherit' })
