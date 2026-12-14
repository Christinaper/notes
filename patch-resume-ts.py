# 在 src/resume.ts 的 Variant 类型里加上 work 字段（不会动你改过的项目内容）。用法：python3 patch-resume-ts.py
p = 'src/resume.ts'
s = open(p, encoding='utf8').read()
if 'work?:' in s:
    print('已经加过了，不用再改')
else:
    old = "  skills: { k: B; v: B }[]\n}"
    new = ("  work?: {                           // 这份简历里放哪几段经历、什么顺序；不写就按 profile.work 全部显示\n"
           "    id: string                       // profile.work 里那段经历的 id\n"
           "    role?: B                         // 想换一种职位说法时才写\n"
           "    points?: { zh: string[]; en: string[] } // 留空就用 profile 里的默认要点\n"
           "  }[]\n  skills: { k: B; v: B }[]\n}")
    assert s.count(old) == 1, '没找到 Variant 的 skills 行，请手动加'
    open(p, 'w', encoding='utf8').write(s.replace(old, new))
    print('已修改 src/resume.ts')
