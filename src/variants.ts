import type { Variant } from './resume'

const mods = import.meta.glob<Variant>('./resumes/*.json', { eager: true, import: 'default' })
export const variants: Variant[] = Object.values(mods)
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.slug.localeCompare(b.slug))
export const resumeId = (slug: string) => `resume-${slug}`
