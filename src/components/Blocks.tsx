import type { ReactNode } from 'react'

export const Problem = ({ children }: { children: ReactNode }) => <div className="problem">{children}</div>

export function Ask({ q, children }: { q: string; children: ReactNode }) {
  return <details className="ask"><summary>{q}</summary><div>{children}</div></details>
}
