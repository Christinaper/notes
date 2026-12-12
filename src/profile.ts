/**
 * 个人信息只在这一个文件里填。
 * 必填项留空，公开版构建会失败并列出缺哪几项（npm run check:public）。
 * 选填项（作品链接、数据）留空就不显示，不会留下占位符。
 */
import type { B } from './lang'

export const profile = {
  // —— 必填 ——
  name: { zh: '', en: '' } as B,
  phone: '',
  email: '',
  available: { zh: '', en: '' } as B, // 例：一周内 / Within one week
  education: {
    school: { zh: '', en: '' } as B,
    major: { zh: '', en: '' } as B,   // 例：计算机科学与技术 · 本科
    period: '',                         // 例：2019.09 – 2023.06
  },
  work: {
    company: { zh: '', en: '' } as B,
    role: { zh: '前端开发', en: 'Front-end Developer' } as B,
    period: '',
    points: { zh: [''], en: [''] } as { zh: string[]; en: string[] }, // 一到两句实际做过的事
  },
  // —— 选填：留空就不显示 ——
  city: { zh: '北京', en: 'Beijing' } as B,
  cet6: '',                               // 例：CET-6 585
  platforms: { zh: '', en: '' } as B,    // 例：X / TikTok / Reddit
  links: {
    github: 'https://github.com/Christinaper',
    enclub: '',   // 小红书 EnClub 主页
    x: '', tiktok: '', youtube: '',
    notesSite: '', // 工程笔记站的公开地址
  },
  metrics: {
    enclubPosts: '', enclubViews: '', enclubBest: '', enclubFollowers: '',
    enclubStart: '', confettiaPeriod: '',
  },
}

/** 列出还没填的必填项 */
export function missing(p = profile): string[] {
  const out: string[] = []
  const walk = (v: unknown, path: string) => {
    if (typeof v === 'string') { if (!v.trim()) out.push(path) }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k)
  }
  const { name, phone, email, available, education, work } = p
  walk({ name, phone, email, available, education, work }, '')
  return out
}
