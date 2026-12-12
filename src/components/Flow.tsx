import { useEffect, useRef, useState } from 'react'

export type Step = {
  from: number; to: number; label: string; note: string; kind?: 'ok' | 'fail' | 'wait'
  payload?: string   // 画在箭头下面的短内容,如请求体、SQL 参数
  evidence?: string  // 当前步骤的完整证据:请求、SQL、报错原文、数据库里的内容
  at?: [number, number] // 对应代码的行号;场景带 code 时,右边高亮这几行
}
export type Scenario = { name: string; steps: Step[]; code?: string; file?: string }

const COL = 170, TOP = 54

/** 时序图。场景可以带 code:图在左,对应的代码和证据在右,点到哪一步高亮哪几行 */
export function Flow({ actors, scenarios }: { actors: string[]; scenarios: Scenario[] }) {
  const [s, setS] = useState(0)
  const [i, setI] = useState(0)
  const sc = scenarios[s]
  const steps = sc.steps
  const cur = steps[i]
  const coded = scenarios.some(x => x.code)
  const ROW = scenarios.some(x => x.steps.some(t => t.payload)) ? 62 : 46
  const w = actors.length * COL
  const h = TOP + Math.max(...scenarios.map(x => x.steps.length)) * ROW + 10
  const x = (n: number) => n * COL + COL / 2
  const box = useRef<HTMLDivElement>(null)
  const codeBox = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current
    if (el) el.scrollLeft = ((x(cur.from) + x(cur.to)) / 2 / w) * el.scrollWidth - el.clientWidth / 2
    const on = codeBox.current?.querySelector<HTMLElement>('[data-on="1"]')
    if (on && codeBox.current) codeBox.current.scrollTop = Math.max(0, on.offsetTop - 70)
  }, [s, i])

  const lines = sc.code ? sc.code.replace(/\n$/, '').split('\n') : []

  return (
    <figure className="flow" tabIndex={-1} onKeyDown={e => {
      if (e.key === 'ArrowRight') setI(Math.min(i + 1, steps.length - 1))
      if (e.key === 'ArrowLeft') setI(Math.max(i - 1, 0))
    }}>
      {scenarios.length > 1 && (
        <div className="tabs" role="group" aria-label="场景">
          {scenarios.map((x, n) => (
            <button key={x.name} aria-pressed={n === s} onClick={() => { setS(n); setI(0) }}>{x.name}</button>
          ))}
        </div>
      )}
      <div className="ctl stepbar">
        <button onClick={() => setI(i - 1)} disabled={i === 0}>上一步</button>
        <span className="stepno">{i + 1} / {steps.length}</span>
        <button className="primary" onClick={() => setI(i === steps.length - 1 ? 0 : i + 1)}>
          {i === steps.length - 1 ? '从头再看' : '下一步'}
        </button>
        {cur.at && <span className="pos">代码第 {cur.at[0]}{cur.at[1] > cur.at[0] ? `–${cur.at[1]}` : ''} 行</span>}
        <span className="keys">← → 也可以翻页</span>
      </div>
      <div className={coded ? 'pair' : undefined}>
        <div className="scroll" ref={box}>
          <svg viewBox={`0 0 ${w} ${h}`} style={{ minWidth: w * 0.82, maxWidth: w * 1.15 }} role="img" aria-label={`时序图：${sc.name}`}>
            {actors.map((a, n) => (
              <g key={a} className={cur.from === n || cur.to === n ? 'actor on' : 'actor'}>
                <line x1={x(n)} x2={x(n)} y1={34} y2={h} />
                <rect x={x(n) - 72} y={4} width={144} height={30} rx={4} />
                <text x={x(n)} y={24}>{a}</text>
              </g>
            ))}
            {steps.map((st, n) => {
              const y = TOP + n * ROW + 18
              const self = st.from === st.to
              const dir = st.to > st.from ? 1 : -1
              const x1 = x(st.from), x2 = x(st.to) - dir * 3
              const left = self && st.from === actors.length - 1
              const lx = self ? x1 + (left ? -42 : 42) : (x1 + x2) / 2
              const side = left ? -1 : 1
              const anchor = self ? (left ? 'end' : 'start') : 'middle'
              return (
                <g key={`${s}-${n}`} className={`msg ${st.kind ?? ''} ${n === i ? 'now' : n < i ? 'done' : 'todo'}`} onClick={() => setI(n)}>
                  <rect className={n === i ? 'hit band' : 'hit'} x={0} y={y - 30} width={w} height={ROW} />
                  {self ? (
                    <>
                      <path d={`M${x1} ${y - 12} h${side * 30} v18 h${-side * 24}`} />
                      <polygon points={`${x1},${y + 6} ${x1 + side * 8},${y + 2} ${x1 + side * 8},${y + 10}`} />
                    </>
                  ) : (
                    <>
                      <line x1={x1} x2={x2} y1={y} y2={y} />
                      <polygon points={`${x2},${y} ${x2 - dir * 9},${y - 4.5} ${x2 - dir * 9},${y + 4.5}`} />
                    </>
                  )}
                  <text x={lx} y={self ? y + 1 : y - 7} style={{ textAnchor: anchor }}>{st.label}</text>
                  {st.payload && <text className="pl" x={lx} y={self ? y + 19 : y + 17} style={{ textAnchor: anchor }}>{st.payload}</text>}
                </g>
              )
            })}
          </svg>
        </div>
        {coded && (
          <div className="codebox">
            <div className="fname">{sc.file ?? ''}</div>
            <div className="code" ref={codeBox} tabIndex={0} aria-label="对应的代码">
              {lines.map((t, k) => {
                const n = k + 1
                const on = !!cur.at && n >= cur.at[0] && n <= cur.at[1]
                return (
                  <div key={n} className={on ? 'ln on' : 'ln'} data-on={on ? 1 : undefined}>
                    <span className="no">{n}</span><code>{t || ' '}</code>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
      <figcaption aria-live="polite">
        <p>{cur.note}</p>
        {cur.evidence && <pre className="ev">{cur.evidence}</pre>}
      </figcaption>
    </figure>
  )
}
