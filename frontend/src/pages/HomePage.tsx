import { Bell, ChevronRight } from "lucide-react"

type HomePageProps = {
  firstName: string
  onOpenActivePause: () => void
}

export function HomePage({ firstName, onOpenActivePause }: HomePageProps) {
  return (
    <div className="flex min-h-full w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-6">
      <div className="flex w-full max-w-sm flex-col">
        {/* Bouton Notification en haut à droite */}
        <div className="flex justify-end">
          <button
            type="button"
            disabled
            title="Notifications : à venir"
            aria-label="Notifications (à venir)"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fbe4ee] text-[#1e1b2e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Bell className="h-5 w-5" />
          </button>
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
            <button
              type="button"
              disabled
              title="Podcasts : à venir"
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#c7c4e8] bg-white px-3 py-3.5 text-left disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/assets/images/podcast.svg"
                  alt=""
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <span className="text-xs font-bold leading-snug text-[#1e1b2e]">
                  Podcasts
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#71717a]" />
            </button>

            <button
              type="button"
              disabled
              title="Respiration : à venir"
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#f5c6dc] bg-white px-3 py-3.5 text-left disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/assets/images/respiration.svg"
                  alt=""
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <span className="text-xs font-bold leading-snug text-[#1e1b2e]">
                  Exercice de Respiration
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#71717a]" />
            </button>
          </div>
          <p className="mt-2 text-xs text-[#52525b]">
            Podcasts et respiration : à venir.
          </p>
        </section>

        {/* Section Pause active */}
        <section className="mt-7">
          <h2 className="text-xs font-medium text-[#52525b]">
            Lancer une pause active
          </h2>

          <button
            type="button"
            onClick={onOpenActivePause}
            aria-label="Ouvrir la pause active"
            className="mt-3 flex items-center justify-between gap-3 rounded-3xl border border-[#e7b59f] bg-[#f6dfd4] p-4 text-left transition hover:bg-[#f2d5c7]"
          >
            <div className="flex items-center gap-3">
              <img
                src="/assets/images/pause_active.svg"
                alt=""
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div>
                <p className="text-sm font-bold text-[#1e1b2e]">Pause Active</p>
                <p className="mt-1 text-xs leading-relaxed text-[#52525b]">
                  Une séance courte pour te détendre, te concentrer ou te
                  défouler !
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#71717a]" />
          </button>
        </section>
      </div>
    </div>
  )
}
