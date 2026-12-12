1. 解压覆盖到 notes 仓库根目录（在 WSL 里解压，别用 Windows 资源管理器）。
2. bash apply-update.sh
   做三件事：删掉旧的三个页面文件、给 src/profile.ts 的 links 加一行 site、安装字体包。
3. 不会覆盖你的 src/profile.ts 和 src/enclub.ts 里已经填的内容。
4. 之后照常：bash scripts/deploy-public.sh https://github.com/Christinaper/folio.git
