import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLists } from '../../hooks/useLists'
import { announce } from '../../lib/a11y'
import { Icon } from '../ui/Icon'

/** "New list" field. After creating a list it opens it. */
export function NewListForm({ className = '' }: { className?: string }) {
  const { createList } = useLists()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('Give your list a name.')
    setBusy(true)
    try {
      const list = await createList(trimmed)
      setName('')
      setError(null)
      announce(`List "${list.name}" created.`)
      navigate(`/lists/${list.id}`)
    } catch {
      setError('Could not create the list. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={`new-list ${className}`} onSubmit={handleSubmit} noValidate>
      <div className="new-list-field">
        <input
          className="input"
          type="text"
          placeholder="New list…"
          aria-label="New list name"
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? 'new-list-error' : undefined}
        />
        <button type="submit" className="btn btn-primary btn-square" disabled={busy} aria-label="Create list">
          <Icon name="plus" />
        </button>
      </div>
      {error && <p className="field-error" id="new-list-error" role="alert">{error}</p>}
    </form>
  )
}
