import { useEffect, useState } from 'react'
import { projects, slugOk, type Variant } from '../resume'
import { variants } from '../variants'
import { jobsOf } from '../jobs'
import type { B } from '../lang'

type Draft = Variant
const lines = (a: string[] | undefined) => (a ?? []).join('\n')
const toArr = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean)

function Pair({ label, v, on, rows = 1 }: { label: string; v: B; on: (b: B) => void; rows?: number }) {
  return (
    <div className="ed-pair">
      <label>{label}</label>
      <textarea rows={rows} value={v.zh} placeholder="中文" onChange={e => on({ ...v, zh: e.target.value })} />
      <textarea rows={rows} value={v.en} placeholder="English" onChange={e => on({ ...v, en: e.target.value })} />
    </div>
  )
}
function Lines({ label, v, on, rows = 4 }: { label: string; v: { zh: string[]; en: string[] }; on: (v: { zh: string[]; en: string[] }) => void; rows?: number }) {
  // 文本框里一行一条；失焦时才整理成数组，避免输入时光标跳动
  const [zh, setZh] = useState(lines(v.zh)); const [en, setEn] = useState(lines(v.en))
  return (
    <div className="ed-pair">
      <label>{label}（一行一条）</label>
      <textarea rows={rows} value={zh} placeholder="中文" onChange={e => { setZh(e.target.value); on({ ...v, zh: toArr(e.target.value) }) }} />
      <textarea rows={rows} value={en} placeholder="English" onChange={e => { setEn(e.target.value); on({ ...v, en: toArr(e.target.value) }) }} />
    </div>
  )
}

export default function ResumeEditor({ saved, onDraft }: { saved: Variant; onDraft: (v: Variant | null) => void }) {
  const [d, setD] = useState<Draft>(saved)
  // 保存会让开发服务器整页刷新，所以把「刚保存过」记在 sessionStorage 里，刷新后编辑器仍然打开并显示结果
  const [msg, setMsg] = useState(() => { try { return sessionStorage.getItem('notes.savedMsg') ?? '' } catch { return '' } })
  const [newSlug, setNewSlug] = useState('')
  useEffect(() => { onDraft(d) }, [d])
  useEffect(() => () => onDraft(null), [])
  useEffect(() => { try { sessionStorage.removeItem('notes.savedMsg') } catch { /* 没有也行 */ } }, [])
  const set = (p: Partial<Draft>) => setD(x => ({ ...x, ...p }))

  const move = (i: number, dir: -1 | 1) => setD(x => {
    const a = [...x.projects]; const j = i + dir
    if (j < 0 || j >= a.length) return x
    ;[a[i], a[j]] = [a[j], a[i]]; return { ...x, projects: a }
  })
  const setProj = (i: number, p: Partial<Draft['projects'][number]>) => setD(x => ({ ...x, projects: x.projects.map((q, k) => k === i ? { ...q, ...p } : q) }))
  const allJobs = jobsOf()
  const dWork: NonNullable<Draft['work']> = d.work ?? allJobs.map(j => ({ id: j.id }))   // 没有 work 字段时等于“全部显示”
  const setWork = (w: NonNullable<Draft['work']>) => set({ work: w })
  const moveJob = (i: number, dir: -1 | 1) => { const a = [...dWork]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setWork(a) }
  const setJob = (i: number, p: Partial<NonNullable<Draft['work']>[number]>) => setWork(dWork.map((q, k) => k === i ? { ...q, ...p } : q))
  const jobsNotIn = allJobs.filter(j => !dWork.some(w => w.id === j.id))
  const notIn = Object.keys(projects).filter(id => !d.projects.some(p => p.id === id))

  const save = async (v: Draft) => {
    setMsg('保存中…')
    try {
      const r = await fetch('/__resumes/save', { method: 'POST', body: JSON.stringify(v) })
      if (!r.ok) { setMsg('保存失败：' + await r.text()); return false }
      const j = await r.json(); const m = `已保存到 ${j.file}，现在可以运行 deploy 脚本`; setMsg(m); try { sessionStorage.setItem('notes.savedMsg', m); sessionStorage.setItem('notes.editing', v.slug) } catch { /* 没有也行 */ } return true
    } catch (e) { setMsg('保存失败：' + String(e)); return false }
  }
  const saveAs = async () => {
    if (!slugOk(newSlug)) { setMsg('名字只能用小写字母、数字、连字符，最长 31 位，且不能以 -en 或 -zh 结尾'); return }
    if (variants.some(v => v.slug === newSlug)) { setMsg('这个名字已经有了'); return }
    const v = { ...d, slug: newSlug, order: Math.max(0, ...variants.map(x => x.order ?? 0)) + 1 }
    if (await save(v)) setTimeout(() => { location.hash = `#resume-${newSlug}` }, 600)
  }

  return (
    <div className="editor">
      <h2>编辑 <span className="mono">{saved.slug}</span></h2>
      <Pair label="链接表里的名字" v={d.label} on={label => set({ label })} />
      <Pair label="求职意向" v={d.target} on={target => set({ target })} />
      <Pair label="一句话简介" v={d.intro} on={intro => set({ intro })} rows={2} />
      <Lines label="个人概述" v={d.summary} on={summary => set({ summary })} />
      <label className="ed-check"><input type="checkbox" checked={!!d.showPlatforms} onChange={e => set({ showPlatforms: e.target.checked })} /> 显示「日常使用平台」（来自 profile.ts）</label>

      <h3>项目：勾选、排序、改写</h3>
      {d.projects.map((pj, i) => {
        const base = projects[pj.id]
        return (
          <fieldset key={pj.id} className="ed-proj">
            <legend>{base?.name.zh ?? pj.id}</legend>
            <div className="ed-row">
              <button onClick={() => move(i, -1)} disabled={i === 0}>上移</button>
              <button onClick={() => move(i, 1)} disabled={i === d.projects.length - 1}>下移</button>
              <button onClick={() => setD(x => ({ ...x, projects: x.projects.filter((_, k) => k !== i) }))}>移除</button>
            </div>
            <label className="ed-small">技术栈（逗号分隔，留空用默认：{base?.stack.join(', ')}）</label>
            <input value={(pj.stack ?? []).join(', ')} onChange={e => setProj(i, { stack: e.target.value.split(',').map(x => x.trim()).filter(Boolean) })} />
            <Lines label="要点（留空用默认）" v={pj.points ?? { zh: [], en: [] }} on={points => setProj(i, { points })} rows={5} />
            <button className="ed-small" onClick={() => base && setProj(i, { points: { zh: [...base.points.zh], en: [...base.points.en] } })}>把默认要点复制进来再改</button>
          </fieldset>
        )
      })}
      {notIn.length > 0 && <div className="ed-row">加入：{notIn.map(id => <button key={id} onClick={() => setD(x => ({ ...x, projects: [...x.projects, { id }] }))}>{projects[id].name.zh.split('：')[0]}</button>)}</div>}

      <h3>工作经历：勾选、排序、改写</h3>
      {dWork.map((w, i) => {
        const base = allJobs.find(j => j.id === w.id)
        return (
          <fieldset key={w.id} className="ed-proj">
            <legend>{base ? `${base.company.zh || base.id}（${base.period}）` : `${w.id}（profile.ts 里没有这个 id）`}</legend>
            <div className="ed-row">
              <button onClick={() => moveJob(i, -1)} disabled={i === 0}>上移</button>
              <button onClick={() => moveJob(i, 1)} disabled={i === dWork.length - 1}>下移</button>
              <button onClick={() => setWork(dWork.filter((_, k) => k !== i))}>这份简历不放这段</button>
            </div>
            <Pair label={`职位（留空用默认：${base?.role.zh ?? ''}）`} v={w.role ?? { zh: '', en: '' }} on={role => setJob(i, { role })} />
            <Lines label="要点（留空用默认）" v={w.points ?? { zh: [], en: [] }} on={points => setJob(i, { points })} rows={4} />
            <button className="ed-small" onClick={() => base && setJob(i, { points: { zh: [...base.points.zh], en: [...base.points.en] } })}>把默认要点复制进来再改</button>
          </fieldset>
        )
      })}
      {jobsNotIn.length > 0 && <div className="ed-row">加入：{jobsNotIn.map(j => <button key={j.id} onClick={() => setWork([...dWork, { id: j.id }])}>{j.company.zh || j.id}</button>)}</div>}

      <h3>技能</h3>
      {d.skills.map((s, i) => (
        <div key={i} className="ed-skill">
          <Pair label="类别" v={s.k} on={k => setD(x => ({ ...x, skills: x.skills.map((q, j) => j === i ? { ...q, k } : q) }))} />
          <Pair label="内容" v={s.v} on={v => setD(x => ({ ...x, skills: x.skills.map((q, j) => j === i ? { ...q, v } : q) }))} rows={2} />
          <button onClick={() => setD(x => ({ ...x, skills: x.skills.filter((_, j) => j !== i) }))}>删除这一行</button>
        </div>
      ))}
      <div className="ed-row"><button onClick={() => setD(x => ({ ...x, skills: [...x.skills, { k: { zh: '', en: '' }, v: { zh: '', en: '' } }] }))}>加一行技能</button></div>

      <div className="ed-save">
        <button className="primary" onClick={() => save(d)}>保存</button>
        <button onClick={() => setD(saved)}>放弃改动</button>
        <span className="ed-new"><input value={newSlug} placeholder="新岗位的名字，如 acme-backend" onChange={e => setNewSlug(e.target.value.toLowerCase())} /><button onClick={saveAs}>另存为新岗位</button></span>
        <p className="mono meta" role="status">{msg}</p>
      </div>
    </div>
  )
}
