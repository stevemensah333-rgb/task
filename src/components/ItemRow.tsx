import { useState } from 'react'
import type { Item } from '../lib/supabase'

type Props = {
  item: Item
  onToggle: (item: Item) => void
  onEdit: (item: Item, text: string) => void
  onDelete: (item: Item) => void
}

export function ItemRow({ item, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(item.text)

  function start() {
    setText(item.text)
    setEditing(true)
  }

  function save() {
    setEditing(false)
    const t = text.trim()
    if (t && t !== item.text) onEdit(item, t)
  }

  return (
    <li className={`item ${item.done ? 'done' : ''}`}>
      <input
        type="checkbox"
        checked={item.done}
        onChange={() => onToggle(item)}
        aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
      />
      {editing ? (
        <form className="item-edit" onSubmit={(e) => { e.preventDefault(); save() }}>
          <input
            type="text"
            aria-label="Item text"
            value={text}
            maxLength={500}
            autoFocus
            onChange={(e) => setText(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false) }}
          />
        </form>
      ) : (
        <span className="item-text" onDoubleClick={start}>{item.text}</span>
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
