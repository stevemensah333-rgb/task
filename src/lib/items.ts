// Small pure helpers for items. No React or Supabase here, so they're easy to test.

import type { Item, ItemSummary } from './types'

export type Filter = 'all' | 'open' | 'done'

/** Open items first, then done items; each group in manual (position) order. */
export function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => Number(a.done) - Number(b.done) || a.position - b.position)
}

export function filterItems(items: Item[], filter: Filter): Item[] {
  if (filter === 'open') return items.filter((item) => !item.done)
  if (filter === 'done') return items.filter((item) => item.done)
  return items
}

/** Local calendar date as 'YYYY-MM-DD' (the format of <input type="date"> and Postgres `date`). */
export function todayISO(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** An item is overdue when it is still open and its due date is before today. */
export function isOverdue(item: Pick<Item, 'done' | 'due_date'>, today: string = todayISO()): boolean {
  return !item.done && item.due_date !== null && item.due_date < today
}

export function isDueToday(item: Pick<Item, 'done' | 'due_date'>, today: string = todayISO()): boolean {
  return !item.done && item.due_date === today
}

/** Human label for a due date, e.g. "Today", "Tomorrow", "3 Mar", "Overdue · 1 Mar". */
export function formatDue(due: string, today: string = todayISO()): string {
  if (due === today) return 'Today'
  const date = new Date(`${due}T00:00:00`)
  const tomorrow = new Date(`${today}T00:00:00`)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (date.getTime() === tomorrow.getTime()) return 'Tomorrow'
  const label = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  return due < today ? `Overdue · ${label}` : label
}

/** A position strictly between two neighbours (either may be missing). */
export function positionBetween(before?: number, after?: number): number {
  if (before === undefined && after === undefined) return Date.now()
  if (before === undefined) return after! - 1000
  if (after === undefined) return before + 1000
  return (before + after) / 2
}

export type ListStats = { total: number; open: number; done: number; overdue: number; dueToday: number }

/** Counts used by progress bars and badges. */
export function listStats(items: Pick<ItemSummary, 'done' | 'due_date'>[], today: string = todayISO()): ListStats {
  const done = items.filter((item) => item.done).length
  return {
    total: items.length,
    open: items.length - done,
    done,
    overdue: items.filter((item) => isOverdue(item, today)).length,
    dueToday: items.filter((item) => isDueToday(item, today)).length,
  }
}

/** Share of items done, from 0 to 1 (0 for an empty list). */
export function progress(stats: Pick<ListStats, 'total' | 'done'>): number {
  return stats.total === 0 ? 0 : stats.done / stats.total
}
