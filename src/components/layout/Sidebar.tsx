import { NavLink } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { useLists } from '../../hooks/useLists'
import { listStats } from '../../lib/items'
import { NewListForm } from '../lists/NewListForm'
import { Icon } from '../ui/Icon'

/** Desktop sidebar: link to the overview, every list with its open count, and "New list". */
export function Sidebar() {
  const { session } = useAuth()
  const { lists, loading } = useLists()
  const userId = session?.user.id

  const ownLists = lists.filter((list) => list.user_id === userId)
  const sharedLists = lists.filter((list) => list.user_id !== userId)

  const renderLink = (list: (typeof lists)[number]) => {
    const { open } = listStats(list.items)
    return (
      <li key={list.id}>
        <NavLink to={`/lists/${list.id}`} className="nav-link">
          <span className="nav-link-name">{list.name}</span>
          {open > 0 && <span className="nav-count" aria-label={`${open} open`}>{open}</span>}
        </NavLink>
      </li>
    )
  }

  return (
    <nav className="sidebar" aria-label="Lists">
      <NavLink to="/" end className="nav-link nav-link-home">
        <Icon name="home" size={17} />
        <span className="nav-link-name">Overview</span>
      </NavLink>

      <h2 className="eyebrow sidebar-heading">My lists</h2>
      {loading ? (
        <p className="muted sidebar-note">Loading…</p>
      ) : ownLists.length === 0 ? (
        <p className="muted sidebar-note">No lists yet.</p>
      ) : (
        <ul className="nav-list">{ownLists.map(renderLink)}</ul>
      )}

      {sharedLists.length > 0 && (
        <>
          <h2 className="eyebrow sidebar-heading">Shared with me</h2>
          <ul className="nav-list">{sharedLists.map(renderLink)}</ul>
        </>
      )}

      <NewListForm className="sidebar-new-list" />
    </nav>
  )
}
