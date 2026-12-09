import type { Item } from './supabase'

export type Filter = 'all' | 'open' | 'done'

/** Open items first, then done items; each group in manual (position) order. */
export function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => Number(a.done) - Number(b.done) || a.position - b.position)
}

export function filterItems(items: Item[], filter: Filter): Item[] {
  if (filter === 'open') return items.filter((i) => !i.done)
  if (filter === 'done') return items.filter((i) => i.done)
  return items
}

/** Local calendar date as YYYY-MM-DD (the format of <input type="date"> and Postgres date). */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** An item is overdue when it is still open and its due date is before today. */
export function isOverdue(item: Pick<Item, 'done' | 'due_date'>, today: string = todayISO()): boolean {
  return !item.done && !!item.due_date && item.due_date < today
}

export function formatDue(due: string, today: string = todayISO()): string {
  if (due === today) return 'Due today'
  const date = new Date(`${due}T00:00:00`)
  const label = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  return due < today ? `Overdue · ${label}` : `Due ${label}`
}

/** A position value strictly between two neighbours (either may be missing). */
export function positionBetween(before?: number, after?: number): number {
  if (before === undefined && after === undefined) return Date.now()
  if (before === undefined) return after! - 1000
  if (after === undefined) return before + 1000
  return (before + after) / 2
}
