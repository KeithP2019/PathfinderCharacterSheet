import { Link, NavLink, Outlet } from 'react-router-dom'
import { Scroll, Users } from 'lucide-react'
import { useCharacters } from '../../context/CharacterContext'

export function AppShell() {
  const { summaries, loadingList } = useCharacters()

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col lg:flex-row">
      <aside className="flex w-full flex-col border-b border-rule-dark/30 bg-forest text-parchment-light lg:w-64 lg:border-b-0 lg:border-r">
        <Link to="/" className="block border-b border-white/10 px-5 py-5">
          <p className="font-display text-lg font-bold tracking-wide">Pathfinder</p>
          <p className="mt-0.5 text-xs tracking-[0.18em] text-parchment-deep uppercase">
            Character Sheet
          </p>
        </Link>

        <nav className="flex-1 overflow-y-auto p-3">
          <p className="mb-2 px-2 font-display text-[0.65rem] tracking-[0.16em] text-parchment-deep uppercase">
            Roster
          </p>
          {loadingList ? (
            <p className="px-2 text-sm text-parchment-deep">Loading…</p>
          ) : summaries.length === 0 ? (
            <p className="px-2 text-sm text-parchment-deep">No characters yet.</p>
          ) : (
            <ul className="space-y-1">
              {summaries.map((c) => (
                <li key={c.id}>
                  <NavLink
                    to={`/characters/${c.id}`}
                    className={({ isActive }) =>
                      `flex items-start gap-2 rounded-sm px-2.5 py-2 transition ${
                        isActive
                          ? 'bg-forest-light text-parchment-light'
                          : 'text-parchment-deep hover:bg-white/5 hover:text-parchment-light'
                      }`
                    }
                  >
                    <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{c.name}</span>
                      <span className="block truncate text-xs opacity-75">
                        L{c.level} {c.race} {c.className}
                      </span>
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            to="/?new=1"
            className="flex items-center justify-center gap-2 rounded-sm bg-gold px-3 py-2 font-display text-xs font-bold tracking-wider text-ink uppercase transition hover:bg-gold-bright"
          >
            <Scroll className="h-3.5 w-3.5" />
            New Character
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
