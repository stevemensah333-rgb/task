import { Link } from 'react-router-dom'
import { useLists } from '../hooks/useLists'
import { usePageTitle } from '../lib/a11y'
import { useAuth } from '../lib/auth'
import { daySummary, greetingFor } from '../lib/greeting'
import { formatDue, isDueToday, isOverdue, listStats, todayISO } from '../lib/items'
import { ListCard } from '../components/lists/ListCard'
import { NewListForm } from '../components/lists/NewListForm'
import { EmptyState } from '../components/ui/EmptyState'
import { Icon } from '../components/ui/Icon'

/** Home page: greeting, what needs attention today, and every list as a card. */
export function OverviewPage() {
  usePageTitle('Overview')
  const { session } = useAuth()
  const { lists, loading, error } = useLists()
  const today = todayISO()

  // Totals across all lists for the greeting sentence.
  const totals = lists.map((list) => listStats(list.items, today))
  const dueToday = totals.reduce((sum, s) => sum + s.dueToday, 0)
  const overdue = totals.reduce((sum, s) => sum + s.overdue, 0)
  const open = totals.reduce((sum, s) => sum + s.open, 0)

  // Every overdue or due-today item, most urgent first, with the list it belongs to.
  const attention = lists
    .flatMap((list) =>
      list.items
        .filter((item) => isOverdue(item, today) || isDueToday(item, today))
        .map((item) => ({ ...item, listId: list.id, listName: list.name })),
    )
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))

  return (
    <div className="page">
      <header className="page-header">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="display">{greetingFor(new Date().getHours())}.</h1>
        {!loading && <p className="lede">{daySummary(dueToday, overdue, open)}</p>}
      </header>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {attention.length > 0 && (
        <section className="section" aria-labelledby="attention-heading">
          <h2 className="section-title" id="attention-heading">Needs attention</h2>
          <ul className="attention-list">
            {attention.map((item) => (
              <li key={item.id}>
                <Link to={`/lists/${item.listId}`} className="attention-item">
                  <span className={`dot ${isOverdue(item, today) ? 'dot-overdue' : 'dot-today'}`} aria-hidden="true" />
                  <span className="attention-text">{item.text}</span>
                  <span className="attention-list-name">{item.listName}</span>
                  <span className={`due-chip ${isOverdue(item, today) ? 'is-overdue' : ''}`}>
                    <Icon name="calendar" size={13} />
                    {formatDue(item.due_date!, today)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section" aria-labelledby="lists-heading">
        <div className="section-head">
          <h2 className="section-title" id="lists-heading">Your lists</h2>
          <NewListForm className="overview-new-list" />
        </div>
        {loading ? (
          <p className="muted">Loading your lists…</p>
        ) : lists.length === 0 ? (
          <EmptyState illustration="notebook" title="Start your first list">
            <p>Type a name into “New list…”, like “Groceries” or “This week”, then add a few things to do.</p>
          </EmptyState>
        ) : (
          <div className="card-grid">
            {lists.map((list) => (
              <ListCard key={list.id} list={list} isOwner={list.user_id === session?.user.id} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
