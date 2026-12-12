#!/usr/bin/env bash
# 把公开版构建结果推到一个单独的公开仓库的 gh-pages 分支。
# 用法：bash scripts/deploy-public.sh https://github.com/你的用户名/resume.git
set -euo pipefail
remote="${1:?用法: bash scripts/deploy-public.sh <公开仓库地址>}"
cd "$(dirname "$0")/.."
npm run build:public          # 必填项没填完会在这里停下
cd dist
touch .nojekyll               # 让 GitHub 原样发布，不用 Jekyll 处理
rm -rf .git                   # # 每次部署都使用全新的 Git 历史
git init -q -b gh-pages
git add -A
git commit -q -m "deploy $(date '+%F %H:%M')"
git push -f "$remote" gh-pages
echo "已推送。几十秒后访问：https://github.com/ 上该仓库 Settings → Pages 里显示的地址"
