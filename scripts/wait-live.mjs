// 等线上页面换成刚推送的这一版。用法：node scripts/wait-live.mjs <版本号>
// 原因：git push 之后 GitHub Pages 还要几十秒到两分钟才发布，而且页面本身会被浏览器和 CDN 缓存约 10 分钟。
import { readFileSync } from 'node:fs'

const build = process.argv[2]
const profile = readFileSync('src/profile.ts', 'utf8')
const site = (process.env.SITE_URL || profile.match(/site:\s*'([^']*)'/)?.[1] || '').replace(/[?#].*$/, '')
if (!build || !site) { console.log('缺少版本号或 profile.links.site，跳过等待'); process.exit(0) }

const limit = Date.now() + 180_000
for (let n = 1; Date.now() < limit; n++) {
  try {
    // 每次用不同的查询串并禁用缓存，保证看到的是源站当前的内容
    const r = await fetch(`${site}?_=${Date.now()}`, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } })
    const html = await r.text()
    if (html.includes(`name="build-id" content="${build}"`)) { console.log(`线上已经是这一版（等了约 ${(n - 1) * 5} 秒）。`); process.exit(0) }
  } catch { /* 网络抖动就再试 */ }
  process.stdout.write('.')
  await new Promise(r => setTimeout(r, 5000))
}
console.log('\n等了 3 分钟线上还没换成新版。先去 GitHub 仓库的 Actions 页看发布有没有失败；下面的链接带了版本号，几分钟后再打开即可。')
process.exit(1)
