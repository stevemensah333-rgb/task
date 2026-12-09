// Text for the overview page header. Pure functions so they're easy to test.

export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 18) return 'Good afternoon'
  return 'Good evening'
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** One friendly sentence about what needs attention today. */
export function daySummary(dueToday: number, overdue: number, open: number): string {
  if (overdue > 0 && dueToday > 0)
    return `${plural(dueToday, 'item')} due today and ${plural(overdue, 'item')} overdue.`
  if (overdue > 0) return `${plural(overdue, 'item')} overdue. Let's catch up.`
  if (dueToday > 0) return `${plural(dueToday, 'item')} due today.`
  if (open > 0) return `Nothing due today. ${plural(open, 'open item')} whenever you're ready.`
  return 'All clear. Nothing on your plate.'
}
