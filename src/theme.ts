import { useSyncExternalStore } from 'react'

export type Theme = 'paper' | 'story'
export const PUBLIC = import.meta.env.VITE_SITE === 'public'
const KEY = 'notes.theme'
const read = (): Theme => {
  try { const s = localStorage.getItem(KEY); if (s === 'paper' || s === 'story') return s } catch { /* 用默认 */ }
  return PUBLIC ? 'story' : 'paper'
}
let theme: Theme = read()
const subs = new Set<() => void>()
document.documentElement.dataset.theme = theme
export const setTheme = (t: Theme) => {
  theme = t
  try { localStorage.setItem(KEY, t) } catch { /* 只保留本次 */ }
  document.documentElement.dataset.theme = t
  subs.forEach(f => f())
}
export const useTheme = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => theme)
