import type { ComponentType } from 'react'

export type Section = 'Roadmap' | 'Job Search' | 'Harness' | 'Build' | 'Handbook' | 'Algorithms' | 'Discrete maths' | 'ML maths' | 'Tools' | 'LaTeX' | 'Resume' | 'Portfolio' | 'About'
/** 标签顺序。没有内容的标签不会显示,往 content/ 里放一篇 mdx 并写上 section 就会出现 */
export const SECTION_ORDER: Section[] = ['Roadmap', 'Job Search', 'Harness', 'Build', 'Handbook', 'Algorithms', 'Discrete maths', 'ML maths', 'Tools', 'LaTeX', 'Resume', 'Portfolio', 'About']

export type Meta = {
  id: string; order: number; title: string; short: string; section: Section
  layer?: string; must?: boolean; roles?: string; verified?: string; wide?: boolean; bare?: boolean; hidden?: boolean
}

const mods = import.meta.glob<{ default: ComponentType; frontmatter: Meta }>('./content/*.mdx', { eager: true })
import { createElement } from 'react'
import { PUBLIC } from './theme'
import { variants, resumeId } from './variants'
import { ResumePage } from './components/Resume'
import pipeline from './pipeline.json'
const PUBLIC_SECTIONS: Section[] = ['Resume', 'Portfolio']
const resumeTopics: Topic[] = variants.map((v, i) => ({
  section: 'Resume' as Section, id: resumeId(v.slug), order: i + 1, title: `简历：${v.label.zh}`, short: v.label.en, bare: true,
  Body: () => createElement(ResumePage, { slug: v.slug }),
}))
export type Topic = Meta & { Body: ComponentType }
// 旧版的 80/81/82-resume-*.mdx 如果还留在 content/ 里，id 会和 JSON 简历重复：这里直接忽略它们
const resumeIds = new Set(resumeTopics.map(t => t.id))
export const TOPICS: Topic[] = [...Object.values(mods).map(m => ({ ...m.frontmatter, Body: m.default })).filter(t => !resumeIds.has(t.id)), ...resumeTopics]
  // 公开站只有在 pipeline.json 的 public 为 true 时才带上“投递进展”，并且不进导航，只能用 #pipeline 直达
  .filter(t => !PUBLIC || PUBLIC_SECTIONS.includes(t.section) || (t.id === 'pipeline' && pipeline.public))
  .map(t => (PUBLIC && t.id === 'pipeline' ? { ...t, hidden: true } : t))
  .sort((a, b) => SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) || a.order - b.order)
export const SECTIONS = SECTION_ORDER.filter(s => TOPICS.some(t => t.section === s && !t.hidden))
