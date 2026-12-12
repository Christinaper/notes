import type { ComponentType } from 'react'

export type Section = 'Roadmap' | 'Job Search' | 'Harness' | 'Build' | 'Handbook' | 'Algorithms' | 'Discrete maths' | 'ML maths' | 'Tools' | 'LaTeX' | 'About'
/** 标签顺序。没有内容的标签不会显示,往 content/ 里放一篇 mdx 并写上 section 就会出现 */
export const SECTION_ORDER: Section[] = ['Roadmap', 'Job Search', 'Harness', 'Build', 'Handbook', 'Algorithms', 'Discrete maths', 'ML maths', 'Tools', 'LaTeX', 'About']

export type Meta = {
  id: string; order: number; title: string; short: string; section: Section
  layer?: string; must?: boolean; roles?: string; verified?: string; wide?: boolean
}

const mods = import.meta.glob<{ default: ComponentType; frontmatter: Meta }>('./content/*.mdx', { eager: true })
export const TOPICS = Object.values(mods).map(m => ({ ...m.frontmatter, Body: m.default }))
  .sort((a, b) => SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) || a.order - b.order)
export const SECTIONS = SECTION_ORDER.filter(s => TOPICS.some(t => t.section === s))
