import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'
import './fontgate.css'
// 单文件预览（--mode single）会把字体内联成巨大的文件，那个版本继续用页头里的 Google Fonts 链接
const selfHosted = import.meta.env.MODE !== 'single'
if (selfHosted) void import('./fonts')
createRoot(document.getElementById('root')!).render(<App />)

// 等“首屏一定会用到的几个字重”下载完再显示；超过 1.2 秒就不等了
const reveal = () => document.documentElement.classList.remove('fonts-pending')
if (selfHosted && document.fonts) {
  const want = [
    '700 1em "Barlow Condensed"', '400 1em "Inter"', '600 1em "Inter"', '400 1em "JetBrains Mono"',
  ].map(f => document.fonts.load(f).catch(() => []))
  // 中文用 Noto Sans SC 时，只加载这页实际出现的字，不是整套字体
  const text = document.getElementById('root')?.textContent?.slice(0, 200) || '中文'
  want.push(document.fonts.load('400 1em "Noto Sans SC"', text).catch(() => []))
  void Promise.race([Promise.all(want), new Promise(r => setTimeout(r, 1200))]).then(reveal)
  setTimeout(reveal, 1500)
} else reveal()
