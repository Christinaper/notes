import { writeFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const SLUG = /^[a-z0-9][a-z0-9-]{0,30}$/

/**
 * 只在开发服务器里生效：浏览器里点「保存」，把简历写回 src/resumes/<slug>.json。
 * 公开版和单文件预览里没有这个接口。
 */
export function devSaveResumes(): Plugin {
  return {
    name: 'dev-save-resumes',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__resumes/save', (req, res) => {
        const host = String(req.headers.host ?? '')
        const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
        const fail = (code: number, msg: string) => { res.statusCode = code; res.end(msg) }
        if (req.method !== 'POST') return fail(405, 'POST only')
        if (!local) return fail(403, '只接受来自本机的请求')
        let body = ''
        req.on('data', c => { body += c; if (body.length > 200_000) req.destroy() })
        req.on('end', () => {
          try {
            const v = JSON.parse(body)
            if (typeof v?.slug !== 'string' || !SLUG.test(v.slug) || /-(en|zh)$/.test(v.slug)) return fail(400, 'slug 只能用小写字母、数字、连字符，且不能以 -en 或 -zh 结尾')
            v.updated = new Date().toISOString()
            writeFileSync(`src/resumes/${v.slug}.json`, JSON.stringify(v, null, 2) + '\n')
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ ok: true, file: `src/resumes/${v.slug}.json`, updated: v.updated }))
          } catch (e) { fail(400, String(e)) }
        })
      })
    },
  }
}
