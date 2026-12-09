import { useState, type FocusEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Item } from '../lib/supabase'
import { formatDue, isOverdue } from '../lib/items'

type Props = {
  item: Item
  onToggle: (item: Item) => void
  onSave: (item: Item, patch: { text: string; due_date: string | null }) => void
  onDelete: (item: Item) => void
}

export function ItemRow({ item, onToggle, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(item.text)
  const [due, setDue] = useState(item.due_date ?? '')

  const overdue = isOverdue(item)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id, disabled: editing })
  const style = { transform: CSS.Transform.toString(transform), transition }

  function start() {
    setText(item.text)
    setDue(item.due_date ?? '')
    setEditing(true)
  }

  function save() {
    setEditing(false)
    const t = text.trim()
    const d = due || null
    if (!t) return
    if (t !== item.text || d !== item.due_date) onSave(item, { text: t, due_date: d })
  }

  // Save when focus leaves the whole edit form (not when moving between its fields).
  function onFormBlur(e: FocusEvent<HTMLFormElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) save()
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`item ${item.done ? 'done' : ''} ${overdue ? 'overdue' : ''} ${isDragging ? 'dragging' : ''}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="drag-handle"
        aria-label={`Reorder "${item.text}"`}
        {...attributes}
        {...listeners}
      >
        <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true">
          {[3, 9, 15].flatMap((y) => [<circle key={`a${y}`} cx="3" cy={y} r="1.6" />, <circle key={`b${y}`} cx="9" cy={y} r="1.6" />])}
        </svg>
      </button>
      <input
        type="checkbox"
        checked={item.done}
        onChange={() => onToggle(item)}
        aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
      />
      {editing ? (
        <form
          className="item-edit"
          onSubmit={(e) => { e.preventDefault(); save() }}
          onBlur={onFormBlur}
          onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false) }}
        >
          <input
            type="text"
            aria-label="Item text"
            value={text}
            maxLength={500}
            autoFocus
            onChange={(e) => setText(e.target.value)}
          />
          <input type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button type="submit" className="btn-primary">Save</button>
        </form>
      ) : (
        <div className="item-body" onDoubleClick={start}>
          <span className="item-text">{item.text}</span>
          {item.due_date && (
            <span className={`due ${overdue ? 'due-overdue' : ''}`}>{formatDue(item.due_date)}</span>
          )}
        </div>
      )}
      {!editing && (
        <div className="actions">
          <button className="btn-ghost" onClick={start} aria-label={`Edit "${item.text}"`}>Edit</button>
          <button className="btn-ghost danger" onClick={() => onDelete(item)} aria-label={`Delete "${item.text}"`}>
            Delete
          </button>
        </div>
      )}
    </li>
  )
}
