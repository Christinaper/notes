import { useState } from 'react'

export function Checklist({ id, items }: { id: string; items: string[] }) {
  const key = `notes.check.${id}`
  const [on, setOn] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? '[]') } catch { return [] }
  })
  const flip = (n: number) => {
    const next = on.includes(n) ? on.filter(x => x !== n) : [...on, n]
    setOn(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* 只保留本次 */ }
  }
  return (
    <div className="check">
      <ul>
        {items.map((t, n) => (
          <li key={n}>
            <label><input type="checkbox" checked={on.includes(n)} onChange={() => flip(n)} /><span>{t}</span></label>
          </li>
        ))}
      </ul>
      <p className="count">{on.length} / {items.length} 完成。勾选只存在这个浏览器里。</p>
    </div>
  )
}
