// 列出每份简历的直链，最近保存的排在最前。deploy 脚本最后会运行它。
import { readdirSync, readFileSync } from 'node:fs'

const profile = readFileSync('src/profile.ts', 'utf8')
const site = (profile.match(/site:\s*'([^']*)'/)?.[1] ?? '').replace(/#.*$/, '')
const vs = readdirSync('src/resumes').filter(f => f.endsWith('.json'))
  .map(f => JSON.parse(readFileSync(`src/resumes/${f}`, 'utf8')))
  .sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? ''))

console.log('\n简历直链（最近保存的在最前）：')
vs.forEach((v, i) => {
  const when = v.updated ? new Date(v.updated).toLocaleString('zh-CN') : '未记录时间'
  console.log(`\n${i === 0 ? '★' : ' '} ${v.slug}  ${v.label.zh} / ${v.label.en}  （${when}）`)
  console.log(`    ${site}#resume-${v.slug}-en`)
  console.log(`    ${site}#resume-${v.slug}-zh`)
})
if (JSON.parse(readFileSync('src/pipeline.json', 'utf8')).public) console.log(`\n投递进展：${site}#pipeline`)
console.log(`\n作品集：${site}#portfolio\n全部链接：${site}#links\n`)
