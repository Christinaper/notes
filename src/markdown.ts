/** 把简历和作品集数据渲染成 Markdown，给 LLM 和解析工具读。不依赖 DOM，构建时在 Node 里运行。 */
import type { Lang } from './lang'
import { profile as p } from './profile'
import { projects, tracks, trackPage, type Track } from './resume'
import { clips } from './enclub'

const v = (s: string) => s.trim() || '(not filled)'
const url = (path = '') => (p.links.site || '').replace(/#.*$/, '') + path

function contactLine(l: Lang) {
  const avail = l === 'zh' ? '到岗' : 'Available'
  return [p.city[l], v(p.phone), v(p.email), `${avail}: ${v(p.available[l])}`].join(' · ')
}
function linkLine() {
  const L = p.links
  return ([['GitHub', L.github], ['EnClub', L.enclub], ['X', L.x], ['TikTok', L.tiktok], ['YouTube', L.youtube]] as [string, string][])
    .filter(([, u]) => u).map(([n, u]) => `[${n}](${u})`).join(' · ')
}
function projectMd(id: string, l: Lang, level = '###') {
  const pr = projects[id]
  const out = [`${level} ${pr.name[l]} (${pr.kind[l]})`, '', pr.summary[l], '', ...pr.points[l].map(x => `- ${x}`)]
  out.push('', `Stack: ${pr.stack.join(', ')}`)
  if (pr.facts.length) out.push('', ...pr.facts.map(([k, f]) => `- ${k}: ${f[l]}`))
  return out.join('\n')
}

export function resumeMd(t: Track, l: Lang): string {
  const T = tracks[t]; const zh = l === 'zh'
  const ed = p.education, w = p.work
  return [
    `# ${v(p.name[l])}`, '',
    `**${zh ? '求职意向' : 'Looking for'}:** ${T.target[l]}`, '',
    contactLine(l), '', linkLine(), '',
    `## ${zh ? '个人概述' : 'Summary'}`, '', T.intro[l], '', ...T.summary[l].map(x => `- ${x}`),
    ...(t === 'content' && p.platforms[l] ? [`- ${zh ? '日常使用平台' : 'Platforms I use daily'}: ${p.platforms[l]}`] : []), '',
    `## ${zh ? '项目' : 'Projects'}`, '',
    ...T.projects.flatMap(id => [`### ${projects[id].name[l]} (${projects[id].kind[l]})`, '', ...projects[id].points[l].map(x => `- ${x}`), '']),
    `## ${zh ? '技能' : 'Skills'}`, '', ...T.skills.map(([k, s]) => `- **${k[l]}:** ${s[l]}`), '',
    `## ${zh ? '工作经历' : 'Experience'}`, '',
    `### ${v(w.company[l])} · ${w.role[l]} (${v(w.period)})`, '', ...w.points[l].map(x => `- ${v(x)}`), '',
    `## ${zh ? '教育背景' : 'Education'}`, '',
    `**${v(ed.school[l])}** · ${v(ed.major[l])} (${v(ed.period)})`, '',
  ].join('\n')
}

export function portfolioMd(l: Lang): string {
  const zh = l === 'zh'
  return [
    `# ${zh ? '作品集' : 'Portfolio'} · ${v(p.name[l])}`, '',
    zh ? '四个个人项目，每个只写做过、能核对的事。' : 'Four personal projects. Each lists only what I did and what can be checked.', '',
    ...['harness', 'notes', 'enclub', 'confettia'].flatMap(id => [projectMd(id, l, '##'), '']),
    `## ${zh ? 'EnClub 视频' : 'EnClub videos'}`, '',
    ...clips.map(c => `- ${c.title[l]}: ${url(`videos/${c.file}`)} (9:16${c.date ? `, ${c.date}` : ''}${c.duration ? `, ${c.duration}` : ''}) ${c.note[l]}`), '',
  ].join('\n')
}

const tr = (t: Track) => ({ fullstack: 'Python Full-stack', agent: 'AI Agent', content: 'Content / Social media' }[t])
export function llmsTxt(): string {
  const keys = Object.keys(tracks) as Track[]
  return [
    `# ${v(p.name.en)}: resume and portfolio`, '',
    `> Personal resume and portfolio of ${v(p.name.en)}, in English and Chinese. One resume per target role; each is a plain Markdown file. The web pages render the same data in the browser.`, '',
    '## Resumes', '',
    ...keys.flatMap(t => [
      `- [${tr(t)} (English)](${url(`resume-${t}.en.md`)}): ${tracks[t].target.en}`,
      `- [${tr(t)} (中文)](${url(`resume-${t}.zh.md`)}): ${tracks[t].target.zh}`,
    ]), '',
    '## Portfolio', '',
    `- [Portfolio (English)](${url('portfolio.en.md')}): four personal projects with stack and verifiable facts`,
    `- [作品集 (中文)](${url('portfolio.zh.md')})`, '',
    '## Web pages', '',
    ...keys.map(t => `- ${url(`#${trackPage[t]}-en`)}`), `- ${url('#portfolio')}`, '',
  ].join('\n')
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
/** 放进 index.html 的 #root 里：不运行脚本的读取工具也能看到这些文字，浏览器里 React 启动后会把它替换掉 */
export function staticFallback(): string {
  const keys = Object.keys(tracks) as Track[]
  return `<main data-static><h1>${esc(v(p.name.en))}: resume and portfolio</h1>
<p>This page is rendered by JavaScript. The same content is available as plain Markdown:</p><ul>
${keys.map(t => `<li><a href="resume-${t}.en.md">${tr(t)} resume (English)</a> · <a href="resume-${t}.zh.md">中文</a></li>`).join('\n')}
<li><a href="portfolio.en.md">Portfolio (English)</a> · <a href="portfolio.zh.md">中文</a></li>
<li><a href="llms.txt">llms.txt</a></li></ul></main>`
}
