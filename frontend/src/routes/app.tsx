import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"
import { BottomNav } from "@/components/navigation/BottomNav"
import { PageViewport } from "@/components/navigation/PageViewport"
import type { PageId } from "@/components/navigation/tabs"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import { useUsageReporting } from "@/hooks/useStatistics"
import { ActivePausePage } from "@/pages/ActivePausePage"
import { AvatarPage } from "@/pages/AvatarPage"
import { HomePage } from "@/pages/HomePage"
import { SettingsPage } from "@/pages/SettingsPage"
import { StatisticsPage } from "@/pages/StatisticsPage"
import "@/components/navigation/sessio-navigation.css"

export const Route = createFileRoute("/app")({
  beforeLoad: () => {
    if (!isLoggedIn()) {
      throw redirect({ to: "/login" })
    }
  },
  component: SessioApp,
  head: () => ({ meta: [{ title: "Sessio" }] }),
})

function SessioApp() {
  const [activePage, setActivePage] = useState<PageId>("home")
  const { user, logout } = useAuth()
  useUsageReporting(user?.id)
  const firstName =
    user?.full_name?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || ""

  const selectPage = (page: PageId) => {
    setActivePage(page)
    // Move focus out of the panel before it becomes inert. The menu never moves.
    document
      .getElementById(`sessio-nav-${page}`)
      ?.focus({ preventScroll: true })
  }

  return (
    <div className="sessio-shell">
      <PageViewport
        activePage={activePage}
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
            <ActivePausePage key={user?.id ?? "pending"} userId={user?.id} />
          ),
          settings: (
            <SettingsPage
              key={user?.id ?? "pending"}
              user={user}
              active={activePage === "settings"}
              onHome={() => selectPage("home")}
              onLogout={logout}
            />
          ),
        }}
      />
      <BottomNav activePage={activePage} onSelect={selectPage} />
    </div>
  )
}
