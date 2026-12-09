import type { ReactNode } from 'react'
import { Illustration } from './Illustration'

type Props = {
  illustration: 'notebook' | 'emptyList' | 'allDone'
  title: string
  children?: ReactNode
}

export function EmptyState({ illustration, title, children }: Props) {
  return (
    <div className="empty-state">
      <Illustration name={illustration} size={140} />
      <h2 className="empty-state-title">{title}</h2>
      {children && <div className="empty-state-body">{children}</div>}
    </div>
  )
}
