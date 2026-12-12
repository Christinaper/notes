import { useSyncExternalStore } from 'react'

export type Lang = 'zh' | 'en'
export type B = { zh: string; en: string }
const KEY = 'notes.lang'
const read = (): Lang => {
  try { const s = localStorage.getItem(KEY); if (s === 'zh' || s === 'en') return s } catch { /* 用默认 */ }
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}
let lang: Lang = read()
const subs = new Set<() => void>()
document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
export const setLang = (l: Lang) => {
  lang = l
  try { localStorage.setItem(KEY, l) } catch { /* 只保留本次 */ }
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'
  subs.forEach(f => f())
}
export const useLang = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => lang)
