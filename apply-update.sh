#!/usr/bin/env bash
# 在 notes 仓库根目录运行。解压覆盖之后执行一次。
set -e
rm -f src/content/80-resume-*.mdx src/content/81-resume-*.mdx src/content/82-resume-*.mdx
ls src/content | grep -i resume || true
npx tsc --noEmit && echo "类型检查通过"
