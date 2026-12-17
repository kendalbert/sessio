import { createFileRoute, Link, redirect } from "@tanstack/react-router"
import { useState } from "react"
import { BottomNav } from "@/components/navigation/BottomNav"
import { PageViewport } from "@/components/navigation/PageViewport"
import type { PageId } from "@/components/navigation/tabs"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import { HomePage } from "@/pages/HomePage"
import { ActivePausePage } from "@/pages/ActivePausePage"
import { StatisticsPage } from "@/pages/StatisticsPage"
import { useUsageReporting } from "@/hooks/useStatistics"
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

// A real page slot, intentionally without fabricated data or API calls.
function PendingPage({ title }: { title: string }) {
  return (
    <div className="mx-auto w-full max-w-sm px-4 pt-12 pb-6">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 text-sm text-[#52525b]">
        Cette page sera intégrée à la prochaine étape de développement.
      </p>
    </div>
  )
}

function SessioApp() {
  const [activePage, setActivePage] = useState<PageId>("home")
  const { user, logout } = useAuth()
  useUsageReporting(user?.id)
  const firstName =
    user?.full_name?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || ""

  const selectPage = (page: PageId) => {
    setActivePage(page)
    // Move focus out of the panel before it becomes inert. The menu never moves.
    document.getElementById(`sessio-nav-${page}`)?.focus({ preventScroll: true })
  }

  return (
    <div className="sessio-shell">
      <PageViewport
        activePage={activePage}
        pages={{
          statistics: <StatisticsPage key={user?.id ?? "pending"} userId={user?.id} />,
          avatar: <PendingPage title="Avatar" />,
          home: (
            <HomePage
              firstName={firstName}
              onOpenActivePause={() => selectPage("active-pause")}
            />
          ),
          "active-pause": <ActivePausePage key={user?.id ?? "pending"} userId={user?.id} />,
          settings: (
            <div className="mx-auto w-full max-w-sm px-4 pt-12 pb-6">
              <h1 className="text-3xl font-bold tracking-tight">Paramètres</h1>
              <p className="mt-3 text-sm text-[#52525b]">
                Les paramètres Sessio seront intégrés ultérieurement.
              </p>
              <Link
                to="/settings"
                className="mt-6 block rounded-2xl border border-[#c7c4e8] bg-white p-4 text-sm font-semibold"
              >
                Modifier mon compte
              </Link>
              <button
                type="button"
                onClick={logout}
                className="mt-3 w-full rounded-2xl border border-[#8c84d8] p-4 text-sm font-bold text-[#4840a8]"
              >
                Se déconnecter
              </button>
            </div>
          ),
        }}
      />
      <BottomNav activePage={activePage} onSelect={selectPage} />
    </div>
  )
}
