#!/usr/bin/env bash
# 在 notes 仓库根目录运行。解压覆盖之后再执行一次。
set -e
rm -f src/content/80-resume.mdx src/content/81-portfolio.mdx src/content/82-portfolio-enclub.mdx
grep -q "site:" src/profile.ts || sed -i "/github:/a\\    site: 'https://christinaper.github.io/folio/'," src/profile.ts
npm i @fontsource/barlow-condensed @fontsource/inter @fontsource/jetbrains-mono @fontsource/newsreader @fontsource/noto-sans-sc
npx tsc --noEmit && echo "类型检查通过"
