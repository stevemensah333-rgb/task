import { describe, expect, it } from 'vitest'
import { filterItems, formatDue, isDueToday, isOverdue, listStats, positionBetween, progress, sortItems, todayISO } from '../items'
import type { Item } from '../types'

const item = (over: Partial<Item>): Item => ({
  id: Math.random().toString(36).slice(2),
  list_id: 'l1',
  text: 'x',
  done: false,
  due_date: null,
  position: 0,
  created_at: '2026-01-01T00:00:00Z',
  ...over,
})

describe('sortItems', () => {
  it('puts open items before done items, each in position order', () => {
    const items = [
      item({ text: 'done-b', done: true, position: 2 }),
      item({ text: 'open-b', position: 5 }),
      item({ text: 'done-a', done: true, position: 1 }),
      item({ text: 'open-a', position: 3 }),
    ]
    expect(sortItems(items).map((i) => i.text)).toEqual(['open-a', 'open-b', 'done-a', 'done-b'])
  })

  it('does not mutate the input', () => {
    const items = [item({ position: 2 }), item({ position: 1 })]
    const copy = [...items]
    sortItems(items)
    expect(items).toEqual(copy)
  })
})

describe('filterItems', () => {
  const items = [item({ text: 'a' }), item({ text: 'b', done: true })]
  it('all returns everything', () => expect(filterItems(items, 'all')).toHaveLength(2))
  it('open returns only open items', () => expect(filterItems(items, 'open').map((i) => i.text)).toEqual(['a']))
  it('done returns only done items', () => expect(filterItems(items, 'done').map((i) => i.text)).toEqual(['b']))
})

describe('todayISO', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('isOverdue', () => {
  const today = '2026-03-10'
  it('is true for an open item due before today', () => expect(isOverdue({ done: false, due_date: '2026-03-09' }, today)).toBe(true))
  it('is false for an item due today', () => expect(isOverdue({ done: false, due_date: today }, today)).toBe(false))
  it('is false for a future due date', () => expect(isOverdue({ done: false, due_date: '2026-04-01' }, today)).toBe(false))
  it('is false once the item is done', () => expect(isOverdue({ done: true, due_date: '2026-01-01' }, today)).toBe(false))
  it('is false with no due date', () => expect(isOverdue({ done: false, due_date: null }, today)).toBe(false))
})

describe('formatDue', () => {
  it('says "Today" for today', () => expect(formatDue('2026-03-10', '2026-03-10')).toBe('Today'))
  it('says "Tomorrow" for the next day', () => expect(formatDue('2026-03-11', '2026-03-10')).toBe('Tomorrow'))
  it('handles tomorrow across a month boundary', () => expect(formatDue('2026-04-01', '2026-03-31')).toBe('Tomorrow'))
  it('prefixes past dates with Overdue', () => expect(formatDue('2026-03-01', '2026-03-10')).toMatch(/^Overdue · /))
  it('shows later dates as a plain date', () => expect(formatDue('2026-03-20', '2026-03-10')).not.toMatch(/Overdue|Today|Tomorrow/))
})

describe('isDueToday', () => {
  it('is true for an open item due today', () => expect(isDueToday({ done: false, due_date: '2026-03-10' }, '2026-03-10')).toBe(true))
  it('is false once done', () => expect(isDueToday({ done: true, due_date: '2026-03-10' }, '2026-03-10')).toBe(false))
})

describe('listStats and progress', () => {
  const today = '2026-03-10'
  const items = [
    { done: true, due_date: null },
    { done: false, due_date: '2026-03-01' },
    { done: false, due_date: today },
    { done: false, due_date: null },
  ]
  it('counts totals, open, done, overdue and due today', () =>
    expect(listStats(items, today)).toEqual({ total: 4, open: 3, done: 1, overdue: 1, dueToday: 1 }))
  it('progress is the share of items done', () => expect(progress({ total: 4, done: 1 })).toBe(0.25))
  it('progress of an empty list is 0', () => expect(progress({ total: 0, done: 0 })).toBe(0))
})

describe('positionBetween', () => {
  it('returns the midpoint between two neighbours', () => expect(positionBetween(10, 20)).toBe(15))
  it('goes before the first item', () => expect(positionBetween(undefined, 10)).toBeLessThan(10))
  it('goes after the last item', () => expect(positionBetween(10, undefined)).toBeGreaterThan(10))
  it('returns a number when the list is empty', () => expect(typeof positionBetween()).toBe('number'))
  it('stays strictly between after many halvings', () => {
    let lo = 0
    const hi = 1
    for (let n = 0; n < 40; n++) lo = positionBetween(lo, hi)
    expect(lo).toBeGreaterThan(0)
    expect(lo).toBeLessThan(hi)
  })
})
