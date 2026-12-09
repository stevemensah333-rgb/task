import { Link } from 'react-router-dom'
import { listStats, progress } from '../../lib/items'
import type { ListWithItems } from '../../lib/types'
import { Icon } from '../ui/Icon'
import { ProgressBar } from '../ui/Progress'

/** A list on the overview page: name, progress bar and what's left. */
export function ListCard({ list, isOwner }: { list: ListWithItems; isOwner: boolean }) {
  const stats = listStats(list.items)
  const summary = stats.total === 0 ? 'Empty' : stats.open === 0 ? 'All done' : `${stats.open} left`

  return (
    <Link to={`/lists/${list.id}`} className="list-card">
      <div className="list-card-top">
        <h3 className="list-card-name">{list.name}</h3>
        {!isOwner && (
          <span className="tag tag-shared" title="Shared with you">
            <Icon name="users" size={13} /> Shared
          </span>
        )}
      </div>
      <ProgressBar value={progress(stats)} label={`${list.name}: ${stats.done} of ${stats.total} done`} />
      <div className="list-card-meta">
        <span>{summary}</span>
        {stats.overdue > 0 && <span className="tag tag-overdue">{stats.overdue} overdue</span>}
        {stats.overdue === 0 && stats.dueToday > 0 && <span className="tag tag-today">{stats.dueToday} due today</span>}
      </div>
    </Link>
  )
}
