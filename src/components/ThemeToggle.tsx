import { useState } from 'react'
import { applyTheme, getThemeChoice, nextTheme, type ThemeChoice } from '../lib/theme'

const ICON: Record<ThemeChoice, string> = { system: '🖥️', light: '☀️', dark: '🌙' }
const LABEL: Record<ThemeChoice, string> = { system: 'System', light: 'Light', dark: 'Dark' }

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [choice, setChoice] = useState<ThemeChoice>(getThemeChoice)

  function cycle() {
    const next = nextTheme(choice)
    applyTheme(next)
    setChoice(next)
  }

  return (
    <button
      type="button"
      className={`btn-ghost theme-toggle ${className}`}
      onClick={cycle}
      aria-label={`Theme: ${LABEL[choice]}. Switch to ${LABEL[nextTheme(choice)]}.`}
      title={`Theme: ${LABEL[choice]}`}
    >
      <span aria-hidden="true">{ICON[choice]}</span>
    </button>
  )
}
