import { useEffect, useState } from "react"

import { BottomNav } from "@/components/navigation/BottomNav"
import { PageViewport } from "@/components/navigation/PageViewport"
import type { PageId } from "@/components/navigation/tabs"
import { useActiveRoom } from "@/hooks/useActiveRoom"
import useAuth from "@/hooks/useAuth"
import { useUsageReporting } from "@/hooks/useStatistics"
import { ActivePausePage } from "@/pages/ActivePausePage"
import { AvatarPage } from "@/pages/AvatarPage"
import { HomePage } from "@/pages/HomePage"
import { SettingsPage } from "@/pages/SettingsPage"
import { StatisticsPage } from "@/pages/StatisticsPage"
import "@/components/navigation/sessio-navigation.css"

export function AppPage() {
  const [activePage, setActivePage] = useState<PageId>("home")
  const { user, logout } = useAuth()
  const session = useActiveRoom(user?.id)
  const inSession = session.room !== null
  useUsageReporting(user?.id)

  useEffect(() => {
    if (inSession) setActivePage("active-pause")
  }, [inSession])
  const firstName =
    user?.full_name?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || ""

  const selectPage = (page: PageId) => {
    setActivePage(page)
    // Move focus out of the panel before it becomes inert. The menu never moves.
    document
      .getElementById(`sessio-nav-${page}`)
      ?.focus({ preventScroll: true })
  }

  if (session.initializing) {
    return (
      <div className="sessio-shell">
        <p
          role="status"
          className="flex flex-1 items-center justify-center text-sm text-sessio-muted"
        >
          Chargement…
        </p>
      </div>
    )
  }

  const visiblePage: PageId = inSession ? "active-pause" : activePage

  return (
    <div className="sessio-shell">
      <PageViewport
        activePage={visiblePage}
        pages={{
          statistics: (
            <StatisticsPage key={user?.id ?? "pending"} userId={user?.id} />
          ),
          avatar: (
            <AvatarPage
              key={user?.id ?? "pending"}
              userId={user?.id}
              currentAvatarId={user?.current_avatar_id}
            />
          ),
          home: (
            <HomePage
              firstName={firstName}
              userId={user?.id}
              onOpenActivePause={() => selectPage("active-pause")}
            />
          ),
          "active-pause": (
            <ActivePausePage
              key={user?.id ?? "pending"}
              userId={user?.id}
              session={session}
            />
          ),
          settings: (
            <SettingsPage
              key={user?.id ?? "pending"}
              user={user}
              active={visiblePage === "settings"}
              onHome={() => selectPage("home")}
              onLogout={logout}
            />
          ),
        }}
      />
      {!inSession && (
        <BottomNav
          activePage={activePage}
          onSelect={selectPage}
          currentAvatarId={user?.current_avatar_id}
        />
      )}
    </div>
  )
}
