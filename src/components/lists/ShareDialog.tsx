import { useEffect, useState, type FormEvent } from 'react'
import * as api from '../../lib/api'
import { announce } from '../../lib/a11y'
import { shareErrorMessage } from '../../lib/shareErrors'
import type { Share } from '../../lib/types'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'

type Props = { listId: string; listName: string; onClose: () => void }

/** Owner-only dialog: share the list by email and see/remove who has access. */
export function ShareDialog({ listId, listName, onClose }: Props) {
  const [shares, setShares] = useState<Share[]>([])
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.fetchShares(listId).then(setShares, () => setError('Could not load who this list is shared with.'))
  }, [listId])

  async function handleShare(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const value = email.trim()
    if (!value) return setError('Enter the email of the person to share with.')
    setBusy(true)
    try {
      const sharedWith = await api.shareList(listId, value)
      setShares(await api.fetchShares(listId))
      setEmail('')
      announce(`Shared with ${sharedWith}.`)
    } catch (err) {
      setError(shareErrorMessage(err instanceof Error ? err.message : ''))
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(share: Share) {
    setError(null)
    try {
      await api.removeShare(listId, share.user_id)
      setShares((prev) => prev.filter((s) => s.user_id !== share.user_id))
      announce(`Removed ${share.email}.`)
    } catch {
      setError('Could not remove access. Please try again.')
    }
  }

  return (
    <Modal title={`Share “${listName}”`} onClose={onClose}>
      <p className="modal-text">
        People you share with can add, edit, tick off and delete items. Only you can rename, delete or share the list.
      </p>
      <form className="share-form" onSubmit={handleShare} noValidate>
        <input
          className="input"
          type="email"
          aria-label="Email to share with"
          placeholder="friend@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Sharing…' : 'Share'}
        </button>
      </form>
      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <h3 className="eyebrow">People with access</h3>
      {shares.length === 0 ? (
        <p className="muted">Only you can see this list.</p>
      ) : (
        <ul className="share-list">
          {shares.map((share) => (
            <li key={share.user_id}>
              <span className="avatar" aria-hidden="true">{share.email[0]?.toUpperCase()}</span>
              <span className="share-email">{share.email}</span>
              <button
                type="button"
                className="icon-btn icon-btn-danger"
                onClick={() => handleRemove(share)}
                aria-label={`Stop sharing with ${share.email}`}
              >
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="modal-actions">
        <button className="btn btn-secondary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  )
}
