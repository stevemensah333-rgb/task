import { useState } from 'react'
import { applyTheme, getThemeChoice, nextTheme, type ThemeChoice } from '../../lib/theme'
import { Icon, type IconName } from './Icon'

const ICONS: Record<ThemeChoice, IconName> = { system: 'monitor', light: 'sun', dark: 'moon' }
const LABELS: Record<ThemeChoice, string> = { system: 'System', light: 'Light', dark: 'Dark' }

/** Cycles System → Light → Dark. The choice is saved in localStorage. */
export function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>(getThemeChoice)

  function switchTheme() {
    const next = nextTheme(choice)
    applyTheme(next)
    setChoice(next)
  }

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={switchTheme}
      aria-label={`Theme: ${LABELS[choice]}. Switch to ${LABELS[nextTheme(choice)]}.`}
      title={`Theme: ${LABELS[choice]}`}
    >
      <Icon name={ICONS[choice]} />
    </button>
  )
}
