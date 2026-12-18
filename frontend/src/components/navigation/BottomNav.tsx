import { Home, Play, Settings, TrendingUp } from "lucide-react"
import { type PageId, tabs } from "./tabs"

type BottomNavProps = {
  activePage: PageId
  onSelect: (page: PageId) => void
}

const icons = {
  statistics: TrendingUp,
  home: Home,
  "active-pause": Play,
  settings: Settings,
}

export function BottomNav({ activePage, onSelect }: BottomNavProps) {
  return (
    <div className="sessio-nav-area">
      <nav
        aria-label="Navigation principale"
        className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-[#f1edf7] px-3 py-2 shadow-md"
      >
        {tabs.map(({ id, label }) => {
          const isActive = id === activePage
          const Icon = id === "avatar" ? null : icons[id]

          return (
            <button
              key={id}
              id={`sessio-nav-${id}`}
              type="button"
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              aria-controls={`sessio-panel-${id}`}
              onClick={() => onSelect(id)}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sessio-ink transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sessio-secondary ${
                isActive
                  ? "border-sessio-lilac bg-[#e6e1f5]"
                  : "border-transparent hover:bg-white/60 hover:text-sessio-secondary"
              }`}
            >
              {Icon ? (
                <Icon
                  aria-hidden="true"
                  className={`h-5 w-5 ${id === "active-pause" ? "fill-current" : ""}`}
                />
              ) : (
                <img
                  src="/assets/images/basique.svg"
                  alt=""
                  className="h-7 w-7 object-contain"
                />
              )}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
