import type { Plugin } from 'vite'
import { resumeMd, portfolioMd, llmsTxt, staticFallback } from '../src/markdown'
import { tracks, type Track } from '../src/resume'

/** 公开版构建时，额外输出给 LLM 读的 Markdown 文件和 llms.txt，并在 index.html 里放一份不依赖脚本的文字 */
export function llmFiles(): Plugin {
  return {
    name: 'llm-files',
    transformIndexHtml(html) {
      return html
        .replace('<div id="root"></div>', `<div id="root">${staticFallback()}</div>`)
        .replace('</head>', '<link rel="alternate" type="text/plain" href="llms.txt"></head>')
    },
    generateBundle() {
      const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
      for (const t of Object.keys(tracks) as Track[]) for (const l of ['en', 'zh'] as const) emit(`resume-${t}.${l}.md`, resumeMd(t, l))
      for (const l of ['en', 'zh'] as const) emit(`portfolio.${l}.md`, portfolioMd(l))
      emit('llms.txt', llmsTxt())
    },
  }
}
