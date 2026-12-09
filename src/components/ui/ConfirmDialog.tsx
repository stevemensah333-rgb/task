import { useRef } from 'react'
import { Modal } from './Modal'

type Props = {
  title: string
  message: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** "Are you sure?" dialog. Focus starts on Cancel so Enter never destroys anything by accident. */
export function ConfirmDialog({ title, message, confirmLabel, busy = false, onConfirm, onCancel }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  return (
    <Modal title={title} role="alertdialog" onClose={onCancel} initialFocus={cancelRef}>
      <p className="modal-text">{message}</p>
      <div className="modal-actions">
        <button ref={cancelRef} className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
