import { useState } from 'react'

/** 拖动滑块,看 clip() 会把多长的输出砍成什么样,以及它之后每一轮都要重发多少 */
export function ClipDemo() {
  const [len, setLen] = useState(20000)
  const [max, setMax] = useState(8000)
  const [later, setLater] = useState(6)
  const half = Math.floor(max / 2)
  const cut = len > max ? len - 2 * half : 0
  const sent = len > max ? 2 * half : len
  const pct = (n: number) => `${(n / Math.max(len, 1)) * 100}%`
  const resent = sent * (later + 1)
  const noClip = len * (later + 1)

  return (
    <figure className="demo">
      <div className="row">
        <label htmlFor="cd-len">工具输出长度 <b>{len.toLocaleString()}</b> 字符</label>
        <input id="cd-len" type="range" min={0} max={40000} step={500} value={len} onChange={e => setLen(+e.target.value)} />
      </div>
      <div className="row">
        <label htmlFor="cd-max">MAX_OUTPUT <b>{max.toLocaleString()}</b></label>
        <input id="cd-max" type="range" min={1000} max={20000} step={1000} value={max} onChange={e => setMax(+e.target.value)} />
      </div>
      <div className="row">
        <label htmlFor="cd-later">之后还会有几轮 <b>{later}</b></label>
        <input id="cd-later" type="range" min={0} max={15} value={later} onChange={e => setLater(+e.target.value)} />
      </div>
      <div className="bar" role="img" aria-label={`头 ${cut ? half : len} 字符,中间砍掉 ${cut},尾 ${cut ? half : 0}`}>
        {cut > 0 ? (
          <>
            <span className="keep" style={{ width: pct(half) }}>头 {half.toLocaleString()}</span>
            <span className="gone" style={{ width: pct(cut) }}>砍掉 {cut.toLocaleString()}</span>
            <span className="keep" style={{ width: pct(half) }}>尾 {half.toLocaleString()}</span>
          </>
        ) : <span className="keep" style={{ width: '100%' }}>{len ? '原样保留' : '空输出'}</span>}
      </div>
      <p className="out">
        模型这一轮看到 <b>{sent.toLocaleString()}</b> 字符。它会留在历史里,之后每一轮都重发,
        到结束共重发 <b>{resent.toLocaleString()}</b> 字符{len > max && <>,不截断是 <b>{noClip.toLocaleString()}</b></>}。
        完整输出在日志里,不丢。
      </p>
    </figure>
  )
}
