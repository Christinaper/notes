import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { llmFiles } from './scripts/vite-llm'
import { devSaveResumes } from './scripts/vite-dev-save'

export default defineConfig(({ mode, command }) => ({
  base: './', // 相对路径：放在任何子目录（如 GitHub Pages 的 /仓库名/）都能用
  plugins: [
    { enforce: 'pre' as const, ...mdx({ providerImportSource: '@mdx-js/react', remarkPlugins: [remarkGfm, remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }]] }) },
    react({ include: /\.(tsx|ts|mdx)$/ }),
    ...(mode === 'single' ? [viteSingleFile()] : []),
    ...(command === 'serve' ? [devSaveResumes()] : []),
    ...(process.env.VITE_SITE === 'public' && mode !== 'single' ? [llmFiles()] : []),
  ],
}))
