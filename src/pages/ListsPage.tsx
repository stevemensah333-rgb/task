import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useAuth } from '../lib/auth'
import { announce, usePageTitle } from '../lib/a11y'

type ListRow = { id: string; user_id: string; name: string; created_at: string; openCount: number }

export function ListsPage() {
  const { session } = useAuth()
  const userId = session?.user.id
  usePageTitle('Your lists')
  const [lists, setLists] = useState<ListRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [toDelete, setToDelete] = useState<ListRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    // RLS means this only ever returns the current user's lists.
    // items(count) filtered to done=false gives the open-item count per list.
    const { data, error } = await supabase
      .from('lists')
      .select('id, user_id, name, created_at, items(count)')
      .eq('items.done', false)
      .order('created_at', { ascending: true })
    if (error) setError('Could not load your lists. Please refresh.')
    else {
      setError(null)
      setLists(
        data.map((l) => ({
          id: l.id,
          user_id: l.user_id,
          name: l.name,
          created_at: l.created_at,
          openCount: (l.items as unknown as { count: number }[])[0]?.count ?? 0,
        })),
      )
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function createList(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return setError('Please give your list a name.')
    setCreating(true)
    const { data, error } = await supabase.from('lists').insert({ name }).select('id, user_id, name, created_at').single()
    setCreating(false)
    if (error) return setError('Could not create the list. Please try again.')
    setError(null)
    setNewName('')
    setLists((prev) => [...prev, { ...data, openCount: 0 }])
    announce(`List "${data.name}" created.`)
  }

  function startRename(list: ListRow) {
    setEditingId(list.id)
    setEditName(list.name)
  }

  async function saveRename(id: string) {
    const name = editName.trim()
    const original = lists.find((l) => l.id === id)
    setEditingId(null)
    if (!name || !original || name === original.name) return
    setLists((prev) => prev.map((l) => (l.id === id ? { ...l, name } : l)))
    const { error } = await supabase.from('lists').update({ name }).eq('id', id)
    if (!error) announce(`List renamed to "${name}".`)
    if (error) {
      setError('Could not rename the list. Please try again.')
      setLists((prev) => prev.map((l) => (l.id === id ? { ...l, name: original.name } : l)))
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    const { error } = await supabase.from('lists').delete().eq('id', toDelete.id)
    setDeleting(false)
    if (error) setError('Could not delete the list. Please try again.')
    else {
      setLists((prev) => prev.filter((l) => l.id !== toDelete.id))
      announce(`List "${toDelete.name}" deleted.`)
    }
    setToDelete(null)
  }

  return (
    <>
      <h1>Your lists</h1>

      <form className="row-form" onSubmit={createList}>
        <input
          type="text"
          placeholder="New list name, e.g. Groceries"
          aria-label="New list name"
          value={newName}
          maxLength={100}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={creating}>
          {creating ? 'Creating…' : '+ Create list'}
        </button>
      </form>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : lists.length === 0 ? (
        <div className="card empty">You don't have any lists yet. Create your first one above.</div>
      ) : (
        <ul className="list-grid">
          {lists.map((list) => (
            <li key={list.id} className="card list-card">
              {editingId === list.id ? (
                <form
                  className="row-form"
                  style={{ margin: 0, flex: 1 }}
                  onSubmit={(e) => { e.preventDefault(); saveRename(list.id) }}
                >
                  <input
                    type="text"
                    aria-label="List name"
                    value={editName}
                    maxLength={100}
                    autoFocus
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => saveRename(list.id)}
                    onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
                  />
                </form>
              ) : (
                <>
                  <Link to={`/lists/${list.id}`} aria-label={`${list.name}, ${list.openCount} open ${list.openCount === 1 ? 'item' : 'items'}${list.user_id !== userId ? ', shared with you' : ''}`}>{list.name}</Link>
                  <span className={`badge ${list.openCount === 0 ? 'zero' : ''}`} aria-hidden="true">
                    {list.openCount} open
                  </span>
                  {list.user_id !== userId && <span className="badge badge-shared" aria-hidden="true">Shared</span>}
                  {list.user_id === userId && (
                    <div className="actions">
                      <button className="btn-ghost" onClick={() => startRename(list)} aria-label={`Rename ${list.name}`}>
                        Rename
                      </button>
                      <button className="btn-ghost danger" onClick={() => setToDelete(list)} aria-label={`Delete ${list.name}`}>
                        Delete
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete list?"
          message={`"${toDelete.name}" and all its items will be permanently deleted.`}
          confirmLabel="Delete list"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  )
}
