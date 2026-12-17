import { createFileRoute, Link } from "@tanstack/react-router"
import { Bell, ChevronRight, Home, Play, Settings, TrendingUp } from "lucide-react"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/home")({
  component: HomePage,
})

export function HomePage() {
  const { user } = useAuth()

  const firstName =
    user?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    ""

  return (
    <div className="flex min-h-svh w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-24">
      <div className="flex w-full max-w-sm flex-col">
        {/* Bouton Notification en haut à droite */}
        <div className="flex justify-end">
          <Link
            to="/notifications"
            aria-label="Notifications"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fbe4ee] text-[#1e1b2e] transition hover:bg-[#f6d2e2]"
          >
            <Bell className="h-5 w-5" />
          </Link>
        </div>

        {/* En-tête */}
        <div className="mt-3">
          <h1 className="text-3xl font-bold tracking-tight text-[#1e1b2e]">
            {firstName ? `Bonjour ${firstName}` : "Bonjour"}
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Besoin d&apos;un instant bien-être ?
          </p>
        </div>

        {/* Section Bien-être */}
        <section className="mt-7">
          <h2 className="text-xs font-medium text-[#52525b]">Bien-être</h2>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <Link
              to="/podcasts"
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#c7c4e8] bg-white px-3 py-3.5 text-left transition hover:bg-[#faf9ff]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/assets/images/podcast.svg"
                  alt="Podcasts"
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <span className="text-xs font-bold leading-snug text-[#1e1b2e]">
                  Podcasts
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#71717a]" />
            </Link>

            <Link
              to="/breathing"
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#f5c6dc] bg-white px-3 py-3.5 text-left transition hover:bg-[#fff9fc]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/assets/images/respiration.svg"
                  alt="Exercice de Respiration"
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <span className="text-xs font-bold leading-snug text-[#1e1b2e]">
                  Exercice de Respiration
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#71717a]" />
            </Link>
          </div>
        </section>

        {/* Section Pause active */}
        <section className="mt-7">
          <h2 className="text-xs font-medium text-[#52525b]">
            Lancer une pause active
          </h2>

          <Link
            to="/active_pause"
            className="mt-3 flex items-center justify-between gap-3 rounded-3xl border border-[#e7b59f] bg-[#f6dfd4] p-4 text-left transition hover:bg-[#f2d5c7]"
          >
            <div className="flex items-center gap-3">
              <img
                src="/assets/images/pause_active.svg"
                alt="Pause Active"
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div>
                <p className="text-sm font-bold text-[#1e1b2e]">Pause Active</p>
                <p className="mt-1 text-xs leading-relaxed text-[#52525b]">
                  Une séance courte pour te détendre, te concentrer ou te défouler !
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#71717a]" />
          </Link>
        </section>
      </div>

      {/* Barre de navigation inférieure : Statistiques, Avatar, Accueil, Pause active, Paramètres */}
      <nav
        aria-label="Navigation principale"
        className="fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200/80 bg-[#f1edf7] px-3 py-2 shadow-md"
      >
        <Link
          to="/statistics"
          aria-label="Statistiques"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#c9c2db] transition hover:bg-white/60 hover:text-[#5a4fcf]"
        >
          <TrendingUp className="h-5 w-5" />
        </Link>

        <Link
          to="/avatar"
          aria-label="Avatar"
          className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/60"
        >
          <img
            src="/assets/images/basique.svg"
            alt="Avatar"
            className="h-7 w-7 object-contain"
          />
        </Link>

        <Link
          to="/"
          aria-label="Accueil"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#8c84d8] bg-[#e6e1f5] text-[#1e1b2e]"
        >
          <Home className="h-5 w-5" />
        </Link>

        <Link
          to="/active_pause"
          aria-label="Pause active"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1e1b2e] transition hover:bg-white/60"
        >
          <Play className="h-5 w-5 fill-current" />
        </Link>

        <Link
          to="/settings"
          aria-label="Paramètres"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1e1b2e] transition hover:bg-white/60"
        >
          <Settings className="h-5 w-5" />
        </Link>
      </nav>
    </div>
  )
}