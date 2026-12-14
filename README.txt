投递进展（Sankey）+ 阶段条 + iOS 15 兼容

1. 在 ~/projects/notes 里解压（WSL 里解压），覆盖同名文件。
2. 准备数据：cp data/applications.example.csv data/applications.csv，然后改成你自己的投递记录。
   公司名只留在这个 csv 里，网站只拿到数量。
3. 汇总：node scripts/pipeline.mjs --public   （--public 表示公开站也显示；不想公开就不加）
   以后 deploy-public.sh 会自动先汇总，一条命令发布。
4. 直链：https://christinaper.github.io/folio/#pipeline （不在导航里，只有拿到链接的人能点开）
5. 状态页加阶段条：在 src/content/00-status.mdx 里 <Status .../> 下面加一行
   <StageBoard now="S0" done={['S1']} have={['手写了一个能跑的 agent 循环（harness.py）', 'S1 后端 10 个测试全绿', '简历和作品集站已上线']} />
