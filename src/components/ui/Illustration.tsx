// Simple drawn illustrations for empty states and the sign-in screen.
// They use the theme colours (currentColor + CSS variables), so they work in
// light and dark mode. Decorative only, so hidden from screen readers.

type Props = { name: 'notebook' | 'emptyList' | 'allDone' | 'welcome'; size?: number }

export function Illustration({ name, size = 160 }: Props) {
  return (
    <svg
      className="illustration"
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {DRAWINGS[name]}
    </svg>
  )
}

const DRAWINGS = {
  // An open notebook with a pencil: "no lists yet".
  notebook: (
    <>
      <ellipse cx="80" cy="138" rx="56" ry="6" fill="var(--illus-shadow)" stroke="none" />
      <path d="M30 40c16-6 34-6 50 4v86c-16-10-34-10-50-4V40z" fill="var(--illus-paper)" />
      <path d="M130 40c-16-6-34-6-50 4v86c16-10 34-10 50-4V40z" fill="var(--illus-paper)" />
      <path d="M42 62c10-3 20-2 28 2M42 78c10-3 20-2 28 2M42 94c8-2 15-2 22 0" opacity=".5" />
      <path d="M92 64l6 6 12-14" stroke="var(--accent)" strokeWidth="3.5" />
      <path d="M92 90h20M92 104h14" opacity=".5" />
      <path d="M118 18l14 14-36 36-17 3 3-17 36-36z" fill="var(--illus-accent-soft)" />
      <path d="M112 24l14 14" />
    </>
  ),
  // A clipboard with blank lines: "no items in this list".
  emptyList: (
    <>
      <ellipse cx="80" cy="140" rx="48" ry="6" fill="var(--illus-shadow)" stroke="none" />
      <rect x="36" y="26" width="88" height="108" rx="10" fill="var(--illus-paper)" />
      <rect x="60" y="18" width="40" height="16" rx="5" fill="var(--illus-accent-soft)" />
      <circle cx="54" cy="62" r="6" />
      <path d="M68 62h38" opacity=".5" />
      <circle cx="54" cy="84" r="6" />
      <path d="M68 84h30" opacity=".5" />
      <circle cx="54" cy="106" r="6" strokeDasharray="3 4" />
      <path d="M68 106h22" opacity=".3" strokeDasharray="3 5" />
    </>
  ),
  // A sun rising over a hill with a tick: "everything's done".
  allDone: (
    <>
      <circle cx="80" cy="74" r="30" fill="var(--illus-accent-soft)" />
      <path d="M66 74l9 9 19-19" stroke="var(--accent)" strokeWidth="4" />
      <path d="M80 26v-10M80 132v-6M32 74H20M140 74h-12M46 40l-8-8M122 116l-6-6M114 40l8-8M38 116l8-8" opacity=".6" />
      <path d="M16 140c24-18 48-18 64-8s40 10 64-8" fill="none" />
    </>
  ),
  // Stacked cards with ticks for the sign-in page.
  welcome: (
    <>
      <rect x="30" y="48" width="100" height="78" rx="12" fill="var(--illus-paper)" transform="rotate(-6 80 87)" />
      <rect x="30" y="40" width="100" height="78" rx="12" fill="var(--illus-paper)" />
      <path d="M46 62l5 5 10-10" stroke="var(--accent)" strokeWidth="3.5" />
      <path d="M70 62h42" opacity=".5" />
      <path d="M46 82l5 5 10-10" stroke="var(--accent)" strokeWidth="3.5" />
      <path d="M70 82h34" opacity=".5" />
      <circle cx="53" cy="102" r="6" />
      <path d="M70 102h26" opacity=".5" />
      <circle cx="128" cy="34" r="12" fill="var(--illus-accent-soft)" />
    </>
  ),
}
