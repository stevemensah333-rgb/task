import { useState, type FocusEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { formatDue, isOverdue } from '../../lib/items'
import type { Item } from '../../lib/types'
import { GripIcon, Icon } from '../ui/Icon'

type Props = {
  item: Item
  onToggle: (item: Item) => void
  onSave: (item: Item, changes: { text: string; due_date: string | null }) => void
  onDelete: (item: Item) => void
}

/** One to-do item: drag handle, checkbox, text, due date and edit/delete buttons. */
export function ItemRow({ item, onToggle, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const overdue = isOverdue(item)

  // Drag-and-drop wiring from dnd-kit. Only the handle starts a drag.
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: editing,
  })
  const style = { transform: CSS.Transform.toString(transform), transition }

  const classes = ['item', item.done && 'is-done', overdue && 'is-overdue', isDragging && 'is-dragging']
    .filter(Boolean)
    .join(' ')

  return (
    <li ref={setNodeRef} style={style} className={classes}>
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="drag-handle"
        aria-label={`Reorder "${item.text}"`}
        {...attributes}
        {...listeners}
      >
        <GripIcon />
      </button>

      <input
        type="checkbox"
        className="checkbox"
        checked={item.done}
        onChange={() => onToggle(item)}
        aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
      />

      {editing ? (
        <ItemEditor
          item={item}
          onSave={(changes) => {
            setEditing(false)
            onSave(item, changes)
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <div className="item-main" onDoubleClick={() => setEditing(true)}>
            <span className="item-text">{item.text}</span>
            {item.due_date && (
              <span className={`due-chip ${overdue ? 'is-overdue' : ''}`}>
                <Icon name="calendar" size={13} />
                {formatDue(item.due_date)}
              </span>
            )}
          </div>
          <div className="item-actions">
            <button type="button" className="icon-btn" onClick={() => setEditing(true)} aria-label={`Edit "${item.text}"`}>
              <Icon name="pencil" size={17} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              onClick={() => onDelete(item)}
              aria-label={`Delete "${item.text}"`}
            >
              <Icon name="trash" size={17} />
            </button>
          </div>
        </>
      )}
    </li>
  )
}

type EditorProps = {
  item: Item
  onSave: (changes: { text: string; due_date: string | null }) => void
  onCancel: () => void
}

/** Inline form for changing an item's text and due date. Escape cancels. */
function ItemEditor({ item, onSave, onCancel }: EditorProps) {
  const [text, setText] = useState(item.text)
  const [due, setDue] = useState(item.due_date ?? '')

  function save() {
    const trimmed = text.trim()
    const dueDate = due || null
    if (!trimmed || (trimmed === item.text && dueDate === item.due_date)) return onCancel()
    onSave({ text: trimmed, due_date: dueDate })
  }

  // Save when focus leaves the whole form (not when moving between its fields).
  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) save()
  }

  return (
    <form
      className="item-editor"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <input
        className="input"
        type="text"
        aria-label="Item text"
        value={text}
        maxLength={500}
        autoFocus
        onChange={(event) => setText(event.target.value)}
      />
      <input className="input input-date" type="date" aria-label="Due date" value={due} onChange={(event) => setDue(event.target.value)} />
      <button type="submit" className="btn btn-primary btn-small">Save</button>
    </form>
  )
}
