#!/usr/bin/env bash
# 把公开版构建结果推到一个单独的公开仓库的 gh-pages 分支。
# 用法：bash scripts/deploy-public.sh git@github.com:你的用户名/folio.git（SSH 或 https 地址都可以）
set -euo pipefail
remote="${1:?用法: bash scripts/deploy-public.sh <公开仓库地址>}"
cd "$(dirname "$0")/.."
[ -f data/applications.csv ] && node scripts/pipeline.mjs   # 有投递记录就先汇总成 src/pipeline.json
npm run build:public          # 必填项没填完会在这里停下
cd dist
touch .nojekyll               # 让 GitHub 原样发布，不用 Jekyll 处理
git init -q -b gh-pages
git add -A
git commit -q -m "deploy $(date '+%F %H:%M')"
git push -f "$remote" gh-pages
cd ..
echo "已推送。GitHub Pages 通常一两分钟内更新。"
node scripts/print-links.mjs
