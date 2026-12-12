import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'
// 单文件预览（--mode single）会把字体内联成巨大的文件，那个版本继续用页头里的 Google Fonts 链接
if (import.meta.env.MODE !== 'single') void import('./fonts')
createRoot(document.getElementById('root')!).render(<App />)
