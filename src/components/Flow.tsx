import { useEffect, useRef, useState } from 'react'

export type Step = { from: number; to: number; label: string; note: string; kind?: 'ok' | 'fail' | 'wait' }
export type Scenario = { name: string; steps: Step[] }

const COL = 170, ROW = 46, TOP = 54

/** 时序图：actors 是参与者，每一步是一条消息；scenarios 用来对比正常和出错 */
export function Flow({ actors, scenarios }: { actors: string[]; scenarios: Scenario[] }) {
  const [s, setS] = useState(0)
  const [i, setI] = useState(0)
  const steps = scenarios[s].steps
  const cur = steps[i]
  const w = actors.length * COL
  const h = TOP + Math.max(...scenarios.map(x => x.steps.length)) * ROW + 10
  const x = (n: number) => n * COL + COL / 2
  const box = useRef<HTMLDivElement>(null)
  // 窄屏时把当前这一步横向滚到中间
  useEffect(() => {
    const el = box.current
    if (el) el.scrollLeft = ((x(cur.from) + x(cur.to)) / 2 / w) * el.scrollWidth - el.clientWidth / 2
  }, [s, i])

  return (
    <figure className="flow">
      {scenarios.length > 1 && (
        <div className="tabs" role="group" aria-label="场景">
          {scenarios.map((sc, n) => (
            <button key={sc.name} aria-pressed={n === s} onClick={() => { setS(n); setI(0) }}>{sc.name}</button>
          ))}
        </div>
      )}
      <div className="scroll" ref={box}>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ minWidth: w * 0.82, maxWidth: w * 1.15 }} role="img" aria-label={`时序图：${scenarios[s].name}`}>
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
                <text x={lx} y={self ? y + 1 : y - 7} style={{ textAnchor: self ? (left ? 'end' : 'start') : 'middle' }}>{st.label}</text>
              </g>
            )
          })}
        </svg>
      </div>
      <figcaption aria-live="polite">
        <p><b>第 {i + 1} 步，共 {steps.length} 步。</b>{cur.note}</p>
        <div className="ctl">
          <button onClick={() => setI(i - 1)} disabled={i === 0}>上一步</button>
          <button className="primary" onClick={() => setI(i === steps.length - 1 ? 0 : i + 1)}>
            {i === steps.length - 1 ? '从头再看' : '下一步'}
          </button>
        </div>
      </figcaption>
    </figure>
  )
}
