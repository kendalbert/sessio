import type { ReactNode } from "react"
import { type PageId, tabs } from "./tabs"

type PageViewportProps = {
  activePage: PageId
  pages: Record<PageId, ReactNode>
}

export function PageViewport({ activePage, pages }: PageViewportProps) {
  const activeIndex = tabs.findIndex(({ id }) => id === activePage)

  return (
    <main className="sessio-viewport">
      <div
        className="sessio-track"
        style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
      >
        {tabs.map(({ id, label }) => (
          <section
            key={id}
            id={`sessio-panel-${id}`}
            aria-label={label}
            inert={id !== activePage}
            className="sessio-page"
          >
            {pages[id]}
          </section>
        ))}
      </div>
    </main>
  )
}
