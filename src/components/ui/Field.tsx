import type { InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  hint?: string
  /** id of the form's error message; when set, the field is marked invalid and linked to it. */
  errorId?: string
}

/** A labelled text input, with an optional hint underneath. */
export function Field({ id, label, hint, errorId, ...inputProps }: Props) {
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} className="input" aria-invalid={!!errorId} aria-describedby={describedBy} {...inputProps} />
      {hint && <small id={hintId} className="field-hint">{hint}</small>}
    </div>
  )
}
