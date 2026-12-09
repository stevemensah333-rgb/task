// Light / dark theme handling.
//
// The user's choice ('system', 'light' or 'dark') is saved in localStorage.
// We always put the *resolved* theme on <html data-theme="…">, so the CSS only
// needs one set of dark colours. index.html runs the same logic before the
// first paint to avoid a flash of the wrong theme.

export type ThemeChoice = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'theme'
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getThemeChoice(): ThemeChoice {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

function resolve(choice: ThemeChoice): 'light' | 'dark' {
  if (choice !== 'system') return choice
  return systemDark().matches ? 'dark' : 'light'
}

export function applyTheme(choice: ThemeChoice) {
  if (choice === 'system') localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, choice)
  document.documentElement.dataset.theme = resolve(choice)
}

/** Keep following the operating system when the user hasn't picked a theme. */
export function watchSystemTheme() {
  systemDark().addEventListener('change', () => {
    if (getThemeChoice() === 'system') applyTheme('system')
  })
}

export const nextTheme = (choice: ThemeChoice): ThemeChoice =>
  choice === 'system' ? 'light' : choice === 'light' ? 'dark' : 'system'
