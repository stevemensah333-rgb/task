import { useRef, useState } from 'react'

type Props = {
  initialValue: string
  label: string
  maxLength: number
  className?: string
  onSave: (value: string) => void
  onCancel: () => void
}

/**
 * A text field for renaming something in place.
 * Enter or leaving the field saves; Escape cancels. Empty or unchanged values are ignored.
 */
export function InlineEdit({ initialValue, label, maxLength, className = '', onSave, onCancel }: Props) {
  const [value, setValue] = useState(initialValue)
  // Set when Escape is pressed, so the blur that follows doesn't save anyway.
  const cancelled = useRef(false)

  function finish() {
    if (cancelled.current) return
    const trimmed = value.trim()
    if (trimmed && trimmed !== initialValue) onSave(trimmed)
    else onCancel()
  }

  return (
    <form
      className={`inline-edit ${className}`}
      onSubmit={(event) => {
        event.preventDefault()
        finish()
      }}
    >
      <input
        className="input"
        type="text"
        aria-label={label}
        value={value}
        maxLength={maxLength}
        autoFocus
        onFocus={(event) => event.target.select()}
        onChange={(event) => setValue(event.target.value)}
        onBlur={finish}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            cancelled.current = true
            onCancel()
          }
        }}
      />
    </form>
  )
}
