/**
 * 个人信息只在这一个文件里填。
 * 必填项留空，公开版构建会失败并列出缺哪几项（npm run check:public）。
 * 选填项（作品链接、数据）留空就不显示，不会留下占位符。
 */
import type { B } from './lang'

export const profile = {
  // —— 必填 ——
  name: { zh: 'Saki', en: 'Saki' } as B,
  phone: '000-000-0000',
  email: 'demo@example.com',
  available: { zh: '一周内', en: 'Within one week' } as B, // 例：一周内 / Within one week
  education: {
    school: { zh: '示例大学', en: 'Example University' } as B,
    major: { zh: '通信工程 · 本科', en: 'Communications Engineering · B.Eng.' } as B,   // 例：计算机科学与技术 · 本科
    period: '2019.09 - 2023.06',                         // 例：2019.09 – 2023.06
  },
  work: {
    company: { zh: '示例科技有限公司', en: 'Example Technology' } as B,
    role: { zh: '前端开发', en: 'Front-end Developer' } as B,
    period: '2023.09 - 2024.09',
    points: { 
      zh: ['使用 React 开发产品页面与交互组件，完成 API 对接及业务功能实现。'], 
      en: ['Developed product interfaces and interactive components with React, integrating APIs and implementing business features.']
    } as { zh: string[]; en: string[] }, // 一到两句实际做过的事
  },
  // —— 选填：留空就不显示 ——
  city: { zh: '北京', en: 'Beijing' } as B,
  cet6: '',                               // 例：CET-6 585
  platforms: { zh: '', en: '' } as B,    // 例：X / TikTok / Reddit
  links: {
    github: 'https://github.com/Christinaper',
    site: 'https://christinaper.github.io/folio/',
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
