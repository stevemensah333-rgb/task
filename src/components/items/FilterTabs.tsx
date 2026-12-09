import type { Filter } from '../../lib/items'

type Props = {
  value: Filter
  counts: Record<Filter, number>
  onChange: (filter: Filter) => void
}

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
]

/** All / Open / Done switch. Uses aria-pressed toggle buttons. */
export function FilterTabs({ value, counts, onChange }: Props) {
  return (
    <div className="segmented" role="group" aria-label="Filter items">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? 'is-active' : ''}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          <span className="segmented-count">{counts[option.value]}</span>
        </button>
      ))}
    </div>
  )
}
