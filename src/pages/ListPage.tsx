import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ITEM_COLUMNS, supabase, type Item, type List } from '../lib/supabase'
import { filterItems, isOverdue, positionBetween, sortItems, type Filter } from '../lib/items'
import { ItemRow } from '../components/ItemRow'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ShareDialog } from '../components/ShareDialog'
import { useAuth } from '../lib/auth'
import { announce, usePageTitle } from '../lib/a11y'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
]

export function ListPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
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
  const [sharing, setSharing] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const newItemRef = useRef<HTMLInputElement>(null)
  usePageTitle(list?.name)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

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
    announce(`Added "${data.text}".`)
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
    // The focused Delete button is gone; put focus somewhere predictable.
    newItemRef.current?.focus()
    const { error } = await supabase.from('items').delete().eq('id', item.id)
    if (!error) announce(`Deleted "${item.text}".`)
    if (error) {
      setItems(before)
      setError('Could not delete the item. Please try again.')
    }
  }

  // Items are reordered within their group (open or done). The moved item gets a
  // position halfway between its new neighbours, so only one row is updated.
  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const moved = items.find((i) => i.id === active.id)
    if (!moved) return
    const group = sortItems(items).filter((i) => i.done === moved.done)
    const from = group.findIndex((i) => i.id === active.id)
    const to = group.findIndex((i) => i.id === over.id)
    if (from < 0 || to < 0) return
    const reordered = arrayMove(group, from, to)
    const position = positionBetween(reordered[to - 1]?.position, reordered[to + 1]?.position)
    updateItem(moved.id, { position })
  }


  const textOf = (itemId: string | number) => items.find((i) => i.id === itemId)?.text ?? 'item'
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up "${textOf(active.id)}".`,
    onDragOver: ({ active, over }) =>
      over ? `"${textOf(active.id)}" is over "${textOf(over.id)}".` : `"${textOf(active.id)}" is no longer over a position.`,
    onDragEnd: ({ active, over }) =>
      over ? `"${textOf(active.id)}" was dropped at the position of "${textOf(over.id)}".` : `"${textOf(active.id)}" was dropped.`,
    onDragCancel: ({ active }) => `Reordering cancelled. "${textOf(active.id)}" was returned to its place.`,
  }

  async function clearCompleted() {
    setClearing(true)
    const { error } = await supabase.from('items').delete().eq('list_id', id).eq('done', true)
    setClearing(false)
    setConfirmClear(false)
    if (error) return setError('Could not clear completed items. Please try again.')
    setItems((prev) => prev.filter((it) => !it.done))
    announce('Completed items cleared.')
    newItemRef.current?.focus()
  }

  async function leaveList() {
    const { error } = await supabase.from('list_shares').delete().eq('list_id', id).eq('user_id', session!.user.id)
    setConfirmLeave(false)
    if (error) return setError('Could not leave the list. Please try again.')
    navigate('/', { replace: true })
  }

  if (loading) return <p className="muted">Loading…</p>
  if (notFound)
    return (
      <div className="card empty">
        <p>This list doesn't exist or you don't have access to it.</p>
        <Link to="/">← Back to your lists</Link>
      </div>
    )

  const isOwner = list?.user_id === session?.user.id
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
      onToggle={(it) => {
        updateItem(it.id, { done: !it.done })
        announce(it.done ? `"${it.text}" marked as not done.` : `"${it.text}" marked as done.`)
      }}
      onSave={(it, patch) => updateItem(it.id, patch)}
      onDelete={deleteItem}
    />
  )

  const sortableGroup = (group: Item[]) => (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'To reorder, press Space or Enter to pick up the item, use the Up and Down arrow keys to move it, then press Space or Enter again to drop it. Press Escape to cancel.',
        },
      }}
    >
      <SortableContext items={group.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="items">{group.map(row)}</ul>
      </SortableContext>
    </DndContext>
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
          {!isOwner && <span className="badge badge-shared">Shared with you</span>}
          {overdueCount > 0 && <span className="badge badge-overdue">{overdueCount} overdue</span>}
          <span className={`badge ${openCount === 0 ? 'zero' : ''}`}>{openCount} open</span>
          {isOwner ? (
            <button className="btn-secondary btn-sm" onClick={() => setSharing(true)}>Share</button>
          ) : (
            <button className="btn-secondary btn-sm" onClick={() => setConfirmLeave(true)}>Leave list</button>
          )}
        </div>
      </div>

      <form className="row-form" onSubmit={addItem}>
        <input
          type="text"
          placeholder="Add an item…"
          aria-label="New item"
          ref={newItemRef}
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
            {visibleOpen.length > 0 && sortableGroup(visibleOpen)}
            {filter === 'all' && visibleOpen.length === 0 && <p className="muted" style={{ margin: 0 }}>All done! 🎉</p>}
            {visibleDone.length > 0 && (
              <>
                {filter === 'all' && <p className="section-label">Done ({visibleDone.length})</p>}
                {sortableGroup(visibleDone)}
              </>
            )}
          </>
        )}
      </div>

      {sharing && list && <ShareDialog listId={list.id} listName={list.name} onClose={() => setSharing(false)} />}

      {confirmLeave && (
        <ConfirmDialog
          title="Leave this list?"
          message="You will lose access to it until the owner shares it with you again."
          confirmLabel="Leave list"
          onConfirm={leaveList}
          onCancel={() => setConfirmLeave(false)}
        />
      )}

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
