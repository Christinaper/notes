import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { resumeMd, portfolioMd, llmsTxt, staticFallback } from '../src/markdown'
import type { Variant } from '../src/resume'

/** 读 src/resumes/*.json（在 Node 里不能用 import.meta.glob） */
export function readVariants(dir = 'src/resumes'): Variant[] {
  return readdirSync(dir).filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Variant)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.slug.localeCompare(b.slug))
}

/** 公开版构建时，额外输出给 LLM 读的 Markdown 文件和 llms.txt，并在 index.html 里放一份不依赖脚本的文字 */
export function llmFiles(): Plugin {
  return {
    name: 'llm-files',
    transformIndexHtml(html) {
      return html
        .replace('<div id="root"></div>', `<div id="root">${staticFallback(readVariants())}</div>`)
        .replace('</head>', '<link rel="alternate" type="text/plain" href="llms.txt"></head>')
    },
    generateBundle() {
      const vs = readVariants()
      const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
      for (const t of vs) for (const l of ['en', 'zh'] as const) emit(`resume-${t.slug}.${l}.md`, resumeMd(t, l))
      for (const l of ['en', 'zh'] as const) emit(`portfolio.${l}.md`, portfolioMd(l))
      emit('llms.txt', llmsTxt(vs))
    },
  }
}
