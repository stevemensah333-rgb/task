import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useListItems } from '../hooks/useListItems'
import { useLists } from '../hooks/useLists'
import { announce, usePageTitle } from '../lib/a11y'
import { useAuth } from '../lib/auth'
import { filterItems, listStats, progress, sortItems, type Filter } from '../lib/items'
import * as api from '../lib/api'
import type { Item } from '../lib/types'
import { AddItemForm } from '../components/items/AddItemForm'
import { FilterTabs } from '../components/items/FilterTabs'
import { ItemRow } from '../components/items/ItemRow'
import { SortableGroup } from '../components/items/SortableGroup'
import { ShareDialog } from '../components/lists/ShareDialog'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { Icon } from '../components/ui/Icon'
import { InlineEdit } from '../components/ui/InlineEdit'
import { ProgressRing } from '../components/ui/Progress'

/** Which dialog (if any) is open on this page. */
type Dialog = null | 'share' | 'deleteList' | 'leaveList' | 'clearCompleted'

export function ListPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const lists = useLists()
  const { list, setList, items, loading, notFound, error, setError, add, update, remove, clearCompleted, reorder } =
    useListItems(id)

  const [filter, setFilter] = useState<Filter>('all')
  const [renaming, setRenaming] = useState(false)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [busy, setBusy] = useState(false)
  const addInputRef = useRef<HTMLInputElement>(null)
  usePageTitle(list?.name)

  if (loading) return <p className="page muted">Loading…</p>
  if (notFound || !list) {
    return (
      <div className="page">
        <EmptyState illustration="emptyList" title="List not found">
          <p>This list doesn't exist or you don't have access to it.</p>
          <Link to="/" className="btn btn-secondary">Back to overview</Link>
        </EmptyState>
      </div>
    )
  }

  const isOwner = list.user_id === session?.user.id
  const stats = listStats(items)
  const visible = filterItems(sortItems(items), filter)
  const visibleOpen = visible.filter((item) => !item.done)
  const visibleDone = visible.filter((item) => item.done)

  // ── Actions ──────────────────────────────────────────────────────────────
  async function handleAdd(text: string, dueDate: string | null) {
    const item = await add(text, dueDate)
    if (item) announce(`Added "${item.text}".`)
    return item !== null
  }

  function handleToggle(item: Item) {
    update(item.id, { done: !item.done })
    announce(item.done ? `"${item.text}" marked as not done.` : `"${item.text}" marked as done.`)
  }

  function handleDelete(item: Item) {
    remove(item.id)
    announce(`Deleted "${item.text}".`)
    addInputRef.current?.focus() // the focused Delete button is gone; move focus somewhere predictable
  }

  async function handleRename(name: string) {
    setRenaming(false)
    try {
      await lists.renameList(list!.id, name)
      setList({ ...list!, name })
      announce(`List renamed to "${name}".`)
    } catch {
      setError('Could not rename the list. Please try again.')
    }
  }

  async function handleDeleteList() {
    setBusy(true)
    try {
      await lists.deleteList(list!.id)
      announce(`List "${list!.name}" deleted.`)
      navigate('/', { replace: true })
    } catch {
      setError('Could not delete the list. Please try again.')
      setBusy(false)
      setDialog(null)
    }
  }

  async function handleLeaveList() {
    setBusy(true)
    try {
      await api.removeShare(list!.id, session!.user.id)
      await lists.reload()
      announce(`You left "${list!.name}".`)
      navigate('/', { replace: true })
    } catch {
      setError('Could not leave the list. Please try again.')
      setBusy(false)
      setDialog(null)
    }
  }

  async function handleClearCompleted() {
    setDialog(null)
    await clearCompleted()
    announce('Completed items cleared.')
    addInputRef.current?.focus()
  }

  const renderRow = (item: Item) => (
    <ItemRow
      key={item.id}
      item={item}
      onToggle={handleToggle}
      onSave={(it, changes) => update(it.id, changes)}
      onDelete={handleDelete}
    />
  )

  // ── Page ─────────────────────────────────────────────────────────────────
  return (
    <div className="page">
      <Link to="/" className="back-link">
        <Icon name="arrowLeft" size={16} /> All lists
      </Link>

      <header className="list-header">
        <div className="list-title-row">
          {renaming ? (
            <InlineEdit
              className="title-edit"
              initialValue={list.name}
              label="List name"
              maxLength={100}
              onSave={handleRename}
              onCancel={() => setRenaming(false)}
            />
          ) : (
            <h1 className="display list-title">{list.name}</h1>
          )}
          <div className="list-actions">
            {isOwner ? (
              <>
                <button type="button" className="btn btn-secondary btn-small" onClick={() => setDialog('share')}>
                  <Icon name="share" size={16} /> Share
                </button>
                <button type="button" className="icon-btn" onClick={() => setRenaming(true)} aria-label="Rename list" title="Rename list">
                  <Icon name="pencil" />
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn-danger"
                  onClick={() => setDialog('deleteList')}
                  aria-label="Delete list"
                  title="Delete list"
                >
                  <Icon name="trash" />
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-secondary btn-small" onClick={() => setDialog('leaveList')}>
                <Icon name="door" size={16} /> Leave list
              </button>
            )}
          </div>
        </div>

        <div className="list-stats">
          <ProgressRing value={progress(stats)} label={`${stats.done} of ${stats.total} items done`} />
          <div>
            <p className="list-stats-main">
              {stats.total === 0 ? (
                'No items yet'
              ) : (
                <>
                  {stats.done} of {stats.total} done
                  <span className="muted"> · {stats.open} open</span>
                </>
              )}
            </p>
            <div className="list-stats-tags">
              {!isOwner && (
                <span className="tag tag-shared">
                  <Icon name="users" size={13} /> Shared with you
                </span>
              )}
              {stats.overdue > 0 && <span className="tag tag-overdue">{stats.overdue} overdue</span>}
              {stats.dueToday > 0 && <span className="tag tag-today">{stats.dueToday} due today</span>}
            </div>
          </div>
        </div>
      </header>

      <AddItemForm ref={addInputRef} onAdd={handleAdd} onEmpty={() => setError('Type something to add an item.')} />

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {items.length > 0 && (
        <div className="toolbar">
          <FilterTabs value={filter} onChange={setFilter} counts={{ all: stats.total, open: stats.open, done: stats.done }} />
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setDialog('clearCompleted')} disabled={stats.done === 0}>
            <Icon name="sweep" size={16} /> Clear completed
          </button>
        </div>
      )}

      <section className="items-panel" aria-label="Items">
        {items.length === 0 ? (
          <EmptyState illustration="emptyList" title="Nothing here yet">
            <p>Add your first item above. You can give it a due date too.</p>
          </EmptyState>
        ) : visible.length === 0 ? (
          filter === 'open' ? (
            <EmptyState illustration="allDone" title="All done!">
              <p>Every item in this list is ticked off. Nice work.</p>
            </EmptyState>
          ) : (
            <p className="items-note">Nothing completed yet. Tick an item and it'll show up here.</p>
          )
        ) : (
          <>
            {visibleOpen.length > 0 && (
              <SortableGroup items={visibleOpen} onReorder={reorder}>
                {visibleOpen.map(renderRow)}
              </SortableGroup>
            )}
            {filter === 'all' && visibleOpen.length === 0 && (
              <p className="items-note items-note-done">
                <Icon name="check" size={16} /> All done! Everything here is ticked off.
              </p>
            )}
            {visibleDone.length > 0 && (
              <>
                {filter === 'all' && <h2 className="eyebrow items-divider">Done · {visibleDone.length}</h2>}
                <SortableGroup items={visibleDone} onReorder={reorder}>
                  {visibleDone.map(renderRow)}
                </SortableGroup>
              </>
            )}
          </>
        )}
      </section>

      {dialog === 'share' && <ShareDialog listId={list.id} listName={list.name} onClose={() => setDialog(null)} />}
      {dialog === 'deleteList' && (
        <ConfirmDialog
          title="Delete this list?"
          message={`“${list.name}” and all ${stats.total} of its items will be permanently deleted.`}
          confirmLabel="Delete list"
          busy={busy}
          onConfirm={handleDeleteList}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'leaveList' && (
        <ConfirmDialog
          title="Leave this list?"
          message="You'll lose access until the owner shares it with you again."
          confirmLabel="Leave list"
          busy={busy}
          onConfirm={handleLeaveList}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'clearCompleted' && (
        <ConfirmDialog
          title="Clear completed items?"
          message={`${stats.done} completed ${stats.done === 1 ? 'item' : 'items'} will be permanently deleted.`}
          confirmLabel="Clear completed"
          onConfirm={handleClearCompleted}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  )
}
