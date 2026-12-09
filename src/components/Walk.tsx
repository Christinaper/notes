import { useEffect, useRef, useState } from 'react'

export type WalkStep = { at: [number, number]; title: string; note: string }

/** 代码走读:左边是真实代码(行号就是文件里的行号),右边一步一步讲当前高亮的几行 */
export function Walk({ code, steps, show }: { code: string; steps: WalkStep[]; show?: [number, number] }) {
  const lines = code.replace(/\n$/, '').split('\n')
  const [a, b] = show ?? [1, lines.length]
  const [i, setI] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const cur = steps[i]

  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[data-on="1"]')
    if (el && box.current) box.current.scrollTop = Math.max(0, el.offsetTop - 60)
  }, [i])

  return (
    <figure className="walk">
      <div className="code" ref={box} tabIndex={0} aria-label="代码">
        {lines.slice(a - 1, b).map((t, k) => {
          const n = a + k
          const on = n >= cur.at[0] && n <= cur.at[1]
          return (
            <div key={n} className={on ? 'ln on' : 'ln'} data-on={on ? 1 : undefined}>
              <span className="no">{n}</span>
              <code>{t || ' '}</code>
            </div>
          )
        })}
      </div>
      <figcaption aria-live="polite">
        <p className="wt"><b>{cur.title}</b><span className="rng">第 {cur.at[0]}{cur.at[1] > cur.at[0] ? `–${cur.at[1]}` : ''} 行</span></p>
        <p>{cur.note}</p>
        <div className="ctl">
          <button onClick={() => setI(i - 1)} disabled={i === 0}>上一段</button>
          <button className="primary" onClick={() => setI(i === steps.length - 1 ? 0 : i + 1)}>
            {i === steps.length - 1 ? '从头再看' : '下一段'}
          </button>
          <span className="pos">{i + 1} / {steps.length}</span>
        </div>
      </figcaption>
    </figure>
  )
}
