import { APP_NAME } from './brand'
import { useEffect } from 'react'

/** Speak a short status message to screen readers via the polite live region in App. */
export function announce(message: string) {
  const el = document.getElementById('announcer')
  if (!el) return
  el.textContent = ''
  // A fresh write after clearing makes repeated identical messages be re-read.
  window.setTimeout(() => { el.textContent = message }, 50)
}

/** Set the browser tab title for the current page. */
export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}
