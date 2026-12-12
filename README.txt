解压覆盖到 notes 仓库根目录。
package.json.new 只多了两行脚本（check:public、build:public），请手动合并进你的 package.json，不要整个覆盖。
个人信息只在 src/profile.ts 填。填完后：
  npm run build:public      # 必填项没填完会失败并列出缺哪几项
  产物在 dist/，可以部署到 Vercel / GitHub Pages
本地预览公开版：VITE_SITE=public npm run dev
