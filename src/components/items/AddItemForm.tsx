import { forwardRef, useState, type FormEvent } from 'react'
import { Icon } from '../ui/Icon'

type Props = {
  /** Returns true if the item was added, so the form can clear itself. */
  onAdd: (text: string, dueDate: string | null) => Promise<boolean>
  onEmpty: () => void
}

/** The "Add an item…" bar with an optional due date. */
export const AddItemForm = forwardRef<HTMLInputElement, Props>(function AddItemForm({ onAdd, onEmpty }, ref) {
  const [text, setText] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return onEmpty()
    setBusy(true)
    const added = await onAdd(trimmed, dueDate || null)
    setBusy(false)
    if (added) {
      setText('')
      setDueDate('')
    }
  }

  return (
    <form className="add-bar" onSubmit={handleSubmit}>
      <span className="add-bar-icon"><Icon name="plus" /></span>
      <input
        ref={ref}
        className="add-bar-text"
        type="text"
        placeholder="Add an item…"
        aria-label="New item"
        value={text}
        maxLength={500}
        autoFocus
        onChange={(event) => setText(event.target.value)}
      />
      <input
        className="add-bar-date"
        type="date"
        aria-label="Due date (optional)"
        title="Due date (optional)"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Adding…' : 'Add'}
      </button>
    </form>
  )
})
