import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ITEM_COLUMNS, supabase, type Item, type List } from '../lib/supabase'
import { filterItems, isOverdue, sortItems, type Filter } from '../lib/items'
import { ItemRow } from '../components/ItemRow'
import { ConfirmDialog } from '../components/ConfirmDialog'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
]

export function ListPage() {
  const { id = '' } = useParams()
  const [list, setList] = useState<List | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newText, setNewText] = useState('')
  const [newDue, setNewDue] = useState('')
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      // RLS returns nothing for lists the user can't access, so another user's
      // list id in the URL shows "not found" rather than their data.
      const [listRes, itemsRes] = await Promise.all([
        supabase.from('lists').select('id, user_id, name, created_at').eq('id', id).maybeSingle(),
        supabase.from('items').select(ITEM_COLUMNS).eq('list_id', id).order('position'),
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
    const { data, error } = await supabase.from('items').insert({ list_id: id, text, due_date: newDue || null }).select(ITEM_COLUMNS).single()
    setAdding(false)
    if (error) return setError('Could not add the item. Please try again.')
    setError(null)
    setNewText('')
    setNewDue('')
    setItems((prev) => [...prev, data])
  }

  async function updateItem(itemId: string, patch: Partial<Pick<Item, 'text' | 'done' | 'due_date' | 'position'>>) {
    const before = items
    setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, ...patch } : it)))
    const { error } = await supabase.from('items').update(patch).eq('id', itemId)
    if (error) {
      setItems(before)
      setError('Could not save your change. Please try again.')
    }
  }

  async function deleteItem(item: Item) {
    const before = items
    setItems((prev) => prev.filter((it) => it.id !== item.id))
    const { error } = await supabase.from('items').delete().eq('id', item.id)
    if (error) {
      setItems(before)
      setError('Could not delete the item. Please try again.')
    }
  }

  async function clearCompleted() {
    setClearing(true)
    const { error } = await supabase.from('items').delete().eq('list_id', id).eq('done', true)
    setClearing(false)
    setConfirmClear(false)
    if (error) return setError('Could not clear completed items. Please try again.')
    setItems((prev) => prev.filter((it) => !it.done))
  }

  if (loading) return <p className="muted">Loading…</p>
  if (notFound)
    return (
      <div className="card empty">
        <p>This list doesn't exist or isn't yours.</p>
        <Link to="/">← Back to your lists</Link>
      </div>
    )

  const sorted = sortItems(items)
  const openCount = items.filter((i) => !i.done).length
  const overdueCount = items.filter((i) => isOverdue(i)).length
  const doneCount = items.length - openCount
  const visible = filterItems(sorted, filter)
  const visibleOpen = visible.filter((i) => !i.done)
  const visibleDone = visible.filter((i) => i.done)

  const row = (item: Item) => (
    <ItemRow
      key={item.id}
      item={item}
      onToggle={(it) => updateItem(it.id, { done: !it.done })}
      onSave={(it, patch) => updateItem(it.id, patch)}
      onDelete={deleteItem}
    />
  )

  const emptyMessage =
    items.length === 0
      ? 'No items yet. Add your first one above.'
      : filter === 'open'
        ? 'All done! 🎉'
        : filter === 'done'
          ? 'Nothing completed yet.'
          : ''

  return (
    <>
      <Link to="/" className="back">← All lists</Link>
      <div className="list-header">
        <h1>{list?.name}</h1>
        <div className="badges">
          {overdueCount > 0 && <span className="badge badge-overdue">{overdueCount} overdue</span>}
          <span className={`badge ${openCount === 0 ? 'zero' : ''}`}>{openCount} open</span>
        </div>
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
        <input
          type="date"
          className="date-input"
          aria-label="Due date (optional)"
          title="Due date (optional)"
          value={newDue}
          onChange={(e) => setNewDue(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={adding}>
          {adding ? 'Adding…' : '+ Add'}
        </button>
      </form>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {items.length > 0 && (
        <div className="toolbar">
          <div className="segmented" role="group" aria-label="Filter items">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                className={filter === f.value ? 'active' : ''}
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
                <span className="count">
                  {f.value === 'all' ? items.length : f.value === 'open' ? openCount : doneCount}
                </span>
              </button>
            ))}
          </div>
          <button className="btn-ghost" onClick={() => setConfirmClear(true)} disabled={doneCount === 0}>
            Clear completed
          </button>
        </div>
      )}

      <div className="card">
        {visible.length === 0 ? (
          <p className="empty" style={{ margin: 0 }}>{emptyMessage}</p>
        ) : (
          <>
            {visibleOpen.length > 0 && <ul className="items">{visibleOpen.map(row)}</ul>}
            {filter === 'all' && visibleOpen.length === 0 && <p className="muted" style={{ margin: 0 }}>All done! 🎉</p>}
            {visibleDone.length > 0 && (
              <>
                {filter === 'all' && <p className="section-label">Done ({visibleDone.length})</p>}
                <ul className="items">{visibleDone.map(row)}</ul>
              </>
            )}
          </>
        )}
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Clear completed items?"
          message={`${doneCount} completed ${doneCount === 1 ? 'item' : 'items'} will be permanently deleted.`}
          confirmLabel="Clear completed"
          busy={clearing}
          onConfirm={clearCompleted}
          onCancel={() => setConfirmClear(false)}
        />
      )}
    </>
  )
}
