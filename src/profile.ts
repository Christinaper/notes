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
  work: [
  {
    id: "main",
    company: { zh: '科润数据', en: 'Example Technology' } as B,
    role: { zh: '前端开发', en: 'Front-end Developer' } as B,
    period: '2023.09 - 2024.08',
    points: { 
      zh: ['使用 React 开发产品页面与交互组件，完成 API 对接及业务功能实现。'], 
      en: ['Developed product interfaces and interactive components with React, integrating APIs and implementing business features.']
    } as { zh: string[]; en: string[] }, // 一到两句实际做过的事
  }, 
  {
    id: "remote",
    company: { zh: 'Galavani Capital', en: 'Galavani Capital' } as B,
    role: { zh: 'Python', en: 'Python Developer' } as B,
    period: '2024.08 - 2025.06',
    points: { 
      zh: [
        '使用 Python、FastAPI 开发业务服务，按照分层架构组织 API 路由、业务逻辑及数据访问代码，提升模块可维护性。',
        '基于 PostgreSQL 和 SQLAlchemy 实现数据模型、关联查询及事务处理，优化常用业务查询。',
        '使用 Redis 缓存高频访问数据，减少数据库重复查询，改善接口响应性能。',
        '使用 Celery 实现异步任务处理，将耗时操作从 HTTP 请求中分离，支持任务调度及失败重试。',
        '使用 Docker 容器化应用，通过 Linux 环境部署和日志排查维护服务运行。',
        '使用 Pytest、HTTPX 编写接口测试，覆盖核心业务逻辑、请求校验及异常场景。'
      ], 
      en: ['test']
    } as { zh: string[]; en: string[] }, // 一到两句实际做过的事
  },
  {
   id: "studio",
   company: { zh: '兼职项目 / 内容团队', en: 'Part-time Content Project' } as B,
    role: { zh: '视频号内容运营协助', en: 'WeChat Channels Content Operations Assistant' } as B,
    period: '待补充',
    points: {
      zh: [
        '负责教师个人 IP 视频号的短视频内容发布，配合账号运营安排完成内容分发。',
        '参与 AIGC / Code-driven 视频内容的发布运营，熟悉视频号内容发布流程。',
        '根据既定推广方案执行直播加热操作，协助账号获取付费流量。'
      ],
      en: [
        'Published short-form videos for a teacher-led personal brand account on WeChat Channels.',
        'Supported the publishing and distribution of AIGC and code-driven video content.',
        'Executed livestream promotion according to predefined plans to support paid traffic acquisition.'
      ]
    } as { zh: string[]; en: string[] },}
  ],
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
