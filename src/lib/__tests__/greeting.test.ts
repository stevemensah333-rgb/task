import { describe, expect, it } from 'vitest'
import { daySummary, greetingFor } from '../greeting'

describe('greetingFor', () => {
  it.each([
    [5, 'Good morning'],
    [11, 'Good morning'],
    [12, 'Good afternoon'],
    [17, 'Good afternoon'],
    [18, 'Good evening'],
    [2, 'Good evening'],
  ])('hour %i → %s', (hour, expected) => expect(greetingFor(hour)).toBe(expected))
})

describe('daySummary', () => {
  it('mentions both due today and overdue', () => expect(daySummary(2, 1, 5)).toBe('2 items due today and 1 item overdue.'))
  it('mentions only overdue', () => expect(daySummary(0, 3, 5)).toBe("3 items overdue. Let's catch up."))
  it('mentions only due today', () => expect(daySummary(1, 0, 5)).toBe('1 item due today.'))
  it('falls back to open items', () => expect(daySummary(0, 0, 4)).toMatch(/Nothing due today\. 4 open items/))
  it('celebrates an empty plate', () => expect(daySummary(0, 0, 0)).toBe('All clear. Nothing on your plate.'))
})
