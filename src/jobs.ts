import { profile } from './profile'
import type { B } from './lang'

export type JobType = 'full' | 'part' | 'intern' | 'contract'
/** 经历的“事实”：公司、时间、类型只在 profile.ts 里写一次，各份简历只引用它、选择侧重 */
export type Job = {
  id?: string                          // 简历 JSON 用它来引用；不写会自动叫 job1、job2…（按顺序）
  company: B; role: B; period: string
  type?: JobType                       // 不写就是全职，不显示标签
  points: { zh: string[]; en: string[] }
}
/** 简历 JSON 里 work 字段的一项 */
export type WorkRef = { id: string; role?: B; points?: { zh: string[]; en: string[] } }
export const JOB_TYPE: Record<JobType, B> = {
  full: { zh: '全职', en: 'Full-time' }, part: { zh: '兼职', en: 'Part-time' },
  intern: { zh: '实习', en: 'Internship' }, contract: { zh: '合同/自由职业', en: 'Contract' },
}
/** profile.work 可以是一段经历，也可以是一个数组；统一成带 id 的数组 */
export const jobsOf = (): (Job & { id: string })[] => {
  const w = profile.work as unknown as Job | Job[]
  return (Array.isArray(w) ? w : [w]).map((j, i) => ({ ...j, id: j.id || `job${i + 1}` }))
}
/** 某一份简历实际显示的经历：按它的 work 字段选择、排序、改写；没有这个字段就全部显示 */
export const jobsFor = (v: { work?: WorkRef[] }): (Job & { id: string })[] => {
  const all = jobsOf()
  if (!v.work) return all
  return v.work.flatMap(x => {
    const j = all.find(a => a.id === x.id); if (!j) return []
    return [{ ...j, role: x.role && (x.role.zh || x.role.en) ? x.role : j.role, points: x.points && (x.points.zh.length || x.points.en.length) ? x.points : j.points }]
  })
}
