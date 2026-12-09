import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Modal } from './Modal'

type Share = { user_id: string; email: string }

export function shareErrorMessage(message: string): string {
  if (message.includes('user_not_found')) return 'No account uses that email. Ask them to sign up first.'
  if (message.includes('cannot_share_with_self')) return "That's your own email. You already have access."
  if (message.includes('not_owner')) return 'Only the owner of this list can share it.'
  return 'Could not share the list. Please try again.'
}

export function ShareDialog({ listId, listName, onClose }: { listId: string; listName: string; onClose: () => void }) {
  const [shares, setShares] = useState<Share[]>([])
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase
      .from('list_shares')
      .select('user_id, email')
      .eq('list_id', listId)
      .order('created_at')
      .then(({ data, error }) => {
        if (error) setError('Could not load who this list is shared with.')
        else setShares(data)
      })
  }, [listId])

  async function share(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setStatus(null)
    const value = email.trim()
    if (!value) return setError('Enter the email of the person to share with.')
    setBusy(true)
    const { data, error } = await supabase.rpc('share_list', { p_list_id: listId, p_email: value })
    setBusy(false)
    if (error) return setError(shareErrorMessage(error.message))
    const { data: rows } = await supabase.from('list_shares').select('user_id, email').eq('list_id', listId).order('created_at')
    setShares(rows ?? [])
    setEmail('')
    setStatus(`Shared with ${data}.`)
  }

  async function remove(s: Share) {
    setError(null)
    const { error } = await supabase.from('list_shares').delete().eq('list_id', listId).eq('user_id', s.user_id)
    if (error) return setError('Could not remove access. Please try again.')
    setShares((prev) => prev.filter((x) => x.user_id !== s.user_id))
    setStatus(`Removed ${s.email}.`)
  }

  return (
    <Modal title={`Share "${listName}"`} onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>
        People you share with can see, add, edit, tick off and delete items. Only you can rename, delete or share the list.
      </p>
      <form className="row-form" onSubmit={share} noValidate>
        <input
          type="email"
          aria-label="Email to share with"
          placeholder="friend@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Sharing…' : 'Share'}</button>
      </form>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <p className="sr-only" role="status">{status}</p>

      <h3 className="section-label">Shared with</h3>
      {shares.length === 0 ? (
        <p className="muted">Only you can see this list.</p>
      ) : (
        <ul className="share-list">
          {shares.map((s) => (
            <li key={s.user_id}>
              <span>{s.email}</span>
              <button className="btn-ghost danger" onClick={() => remove(s)} aria-label={`Stop sharing with ${s.email}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  )
}
