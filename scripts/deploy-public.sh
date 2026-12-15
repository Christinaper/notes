#!/usr/bin/env bash
# 把公开版构建结果推到一个单独的公开仓库的 gh-pages 分支。
# 用法：bash scripts/deploy-public.sh git@github.com:你的用户名/folio.git（SSH 或 https 地址都可以）
set -euo pipefail
remote="${1:?用法: bash scripts/deploy-public.sh <公开仓库地址>}"
cd "$(dirname "$0")/.."
[ -f data/applications.csv ] && node scripts/pipeline.mjs   # 有投递记录就先汇总成 src/pipeline.json
export VITE_BUILD_ID="$(date +%Y%m%d%H%M%S)"   # 写进页面里，用来确认线上已经是这一版
npm run build:public          # 必填项没填完会在这里停下
cd dist
touch .nojekyll               # 让 GitHub 原样发布，不用 Jekyll 处理
git init -q -b gh-pages
git add -A
git commit -q -m "deploy $(date '+%F %H:%M')"
git push -f "$remote" gh-pages
cd ..
echo "已推送，正在等 GitHub Pages 发布这一版（通常 1 到 2 分钟）……"
node scripts/wait-live.mjs "$VITE_BUILD_ID" || true
node scripts/print-links.mjs "$VITE_BUILD_ID"
