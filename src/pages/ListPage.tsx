import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase, type Item, type List } from '../lib/supabase'

export function ListPage() {
  const { id = '' } = useParams()
  const [list, setList] = useState<List | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newText, setNewText] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      // RLS returns nothing for lists that aren't the user's, so another user's
      // list id in the URL shows "not found" rather than their data.
      const [listRes, itemsRes] = await Promise.all([
        supabase.from('lists').select('id, name, created_at').eq('id', id).maybeSingle(),
        supabase.from('items').select('id, list_id, text, done, created_at').eq('list_id', id).order('created_at'),
      ])
      if (cancelled) return
      if (listRes.error?.code === '22P02' || (!listRes.error && !listRes.data)) setNotFound(true)
      else if (listRes.error || itemsRes.error) setError('Could not load this list. Please refresh.')
      else {
        setList(listRes.data)
        setItems(itemsRes.data ?? [])
      }
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [id])

  async function addItem(e: FormEvent) {
    e.preventDefault()
    const text = newText.trim()
    if (!text) return setError('Type something to add an item.')
    setAdding(true)
    const { data, error } = await supabase
      .from('items')
      .insert({ list_id: id, text })
      .select('id, list_id, text, done, created_at')
      .single()
    setAdding(false)
    if (error) return setError('Could not add the item. Please try again.')
    setError(null)
    setNewText('')
    setItems((prev) => [...prev, data])
  }

  async function updateItem(itemId: string, patch: Partial<Pick<Item, 'text' | 'done'>>) {
    const before = items
    setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, ...patch } : it)))
    const { error } = await supabase.from('items').update(patch).eq('id', itemId)
    if (error) {
      setItems(before)
      setError('Could not save your change. Please try again.')
    }
  }

  function startEdit(item: Item) {
    setEditingId(item.id)
    setEditText(item.text)
  }

  function saveEdit(item: Item) {
    const text = editText.trim()
    setEditingId(null)
    if (text && text !== item.text) updateItem(item.id, { text })
  }

  async function deleteItem(itemId: string) {
    const before = items
    setItems((prev) => prev.filter((it) => it.id !== itemId))
    const { error } = await supabase.from('items').delete().eq('id', itemId)
    if (error) {
      setItems(before)
      setError('Could not delete the item. Please try again.')
    }
  }

  if (loading) return <p className="muted">Loading…</p>
  if (notFound)
    return (
      <div className="card empty">
        <p>This list doesn't exist or isn't yours.</p>
        <Link to="/">← Back to your lists</Link>
      </div>
    )

  const open = items.filter((i) => !i.done)
  const done = items.filter((i) => i.done)

  const renderItem = (item: Item) => (
    <li key={item.id} className={`item ${item.done ? 'done' : ''}`}>
      <input
        type="checkbox"
        checked={item.done}
        onChange={() => updateItem(item.id, { done: !item.done })}
        aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
      />
      {editingId === item.id ? (
        <form style={{ flex: 1, display: 'flex' }} onSubmit={(e) => { e.preventDefault(); saveEdit(item) }}>
          <input
            type="text"
            aria-label="Item text"
            value={editText}
            maxLength={500}
            autoFocus
            onChange={(e) => setEditText(e.target.value)}
            onBlur={() => saveEdit(item)}
            onKeyDown={(e) => e.key === 'Escape' && setEditingId(null)}
          />
        </form>
      ) : (
        <span className="item-text" onDoubleClick={() => startEdit(item)}>{item.text}</span>
      )}
      {editingId !== item.id && (
        <div className="actions">
          <button className="btn-ghost" onClick={() => startEdit(item)} aria-label={`Edit "${item.text}"`}>Edit</button>
          <button className="btn-ghost danger" onClick={() => deleteItem(item.id)} aria-label={`Delete "${item.text}"`}>
            Delete
          </button>
        </div>
      )}
    </li>
  )

  return (
    <>
      <Link to="/" className="back">← All lists</Link>
      <div className="list-header">
        <h1>{list?.name}</h1>
        <span className={`badge ${open.length === 0 ? 'zero' : ''}`}>{open.length} open</span>
      </div>

      <form className="row-form" onSubmit={addItem}>
        <input
          type="text"
          placeholder="Add an item…"
          aria-label="New item"
          value={newText}
          maxLength={500}
          autoFocus
          onChange={(e) => setNewText(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={adding}>
          {adding ? 'Adding…' : '+ Add'}
        </button>
      </form>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <div className="card">
        {items.length === 0 ? (
          <p className="empty" style={{ margin: 0 }}>No items yet. Add your first one above.</p>
        ) : (
          <>
            {open.length > 0 ? (
              <ul className="items">{open.map(renderItem)}</ul>
            ) : (
              <p className="muted" style={{ margin: 0 }}>All done! 🎉</p>
            )}
            {done.length > 0 && (
              <>
                <p className="section-label">Done ({done.length})</p>
                <ul className="items">{done.map(renderItem)}</ul>
              </>
            )}
          </>
        )}
      </div>
    </>
  )
}
