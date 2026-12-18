import { Award, Clock, Flame, Lock, RefreshCw, Users } from "lucide-react"
import { useState } from "react"
import type { Badge } from "@/client"
import { BreakCalendar } from "@/components/statistics/BreakCalendar"
import { useStatistics } from "@/hooks/useStatistics"

function duration(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  if (hours)
    return `${hours} h ${String(minutes).padStart(2, "0")} min${rest ? ` ${rest} s` : ""}`
  if (minutes) return `${minutes} min${rest ? ` ${rest} s` : ""}`
  return `${rest} s`
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white p-3.5">
      <dt className="text-xs font-medium leading-snug text-sessio-muted">
        {label}
      </dt>
      <dd className="mt-2 break-words text-xl font-extrabold tabular-nums text-sessio-ink">
        {value}
      </dd>
    </div>
  )
}

function BadgeImage({ badge }: { badge: Badge }) {
  const [failed, setFailed] = useState(false)
  // Use the real embedded images supplied by the V2 migration or local assets.
  // Do not request external placeholder URLs from the development seed data.
  const local =
    badge.image_url.startsWith("/") && !badge.image_url.startsWith("//")
  const embedded = /^data:image\/(svg\+xml|png|jpeg|webp)[;,]/i.test(
    badge.image_url,
  )
  return !failed && (local || embedded) ? (
    <img
      src={badge.image_url}
      alt=""
      onError={() => setFailed(true)}
      className="h-12 w-12 object-contain"
    />
  ) : (
    <Award aria-hidden="true" className="h-8 w-8 text-sessio-secondary" />
  )
}

function BadgeCard({ badge, earned }: { badge: Badge; earned: boolean }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white p-3">
      <div
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${earned ? "bg-sessio-secondary-soft" : "bg-sessio-bg"}`}
      >
        {earned ? (
          <BadgeImage key={badge.image_url} badge={badge} />
        ) : (
          <Lock aria-hidden="true" className="h-6 w-6 text-sessio-subtle" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-bold">{badge.name}</p>
        {badge.description && (
          <p className="mt-1 break-words text-xs leading-relaxed text-sessio-muted">
            {badge.description}
          </p>
        )}
        <p
          className={`mt-1.5 text-xs font-semibold ${earned ? "text-[#4d43b5]" : "text-sessio-subtle"}`}
        >
          {earned ? "Débloqué" : "À débloquer"}
        </p>
      </div>
    </li>
  )
}

export function StatisticsPage({ userId }: { userId: string | undefined }) {
  const { statistics, catalog, unlocked } = useStatistics(userId)
  const stats = statistics.data
  const loading =
    statistics.isFetching || catalog.isFetching || unlocked.isFetching
  const failed = statistics.isError || catalog.isError || unlocked.isError
  const ready =
    statistics.isSuccess && catalog.isSuccess && unlocked.isSuccess && !loading
  const earnedIds = new Set(unlocked.data?.map((badge) => badge.id) ?? [])
  // Preserve badges already unlocked even if the public catalog temporarily omits one.
  const badges = [
    ...new Map(
      [...(catalog.data ?? []), ...(unlocked.data ?? [])].map((badge) => [
        badge.id,
        badge,
      ]),
    ).values(),
  ].sort(
    (a, b) =>
      Number(earnedIds.has(b.id)) - Number(earnedIds.has(a.id)) ||
      a.name.localeCompare(b.name, "fr"),
  )

  const refresh = () => {
    void statistics.refetch()
    void catalog.refetch()
    void unlocked.refetch()
  }

  return (
    <div
      data-testid="sessio-statistics"
      data-ready={ready}
      className="flex min-h-full w-full justify-center bg-sessio-bg px-4 pt-6 pb-6 text-sessio-ink"
    >
      <div className="flex w-full max-w-sm flex-col gap-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Statistiques
            </h1>
            <p className="mt-1 text-sm text-sessio-muted">
              Retrouve tes progrès depuis tes premières pauses.
            </p>
          </div>
          <button
            type="button"
            aria-label="Actualiser les statistiques et les badges"
            title="Actualiser"
            disabled={!userId || loading}
            onClick={refresh}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sessio-secondary-soft text-sessio-secondary disabled:opacity-50"
          >
            <RefreshCw
              className={`h-5 w-5 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
            />
          </button>
        </header>
        {failed && (
          <p
            role="status"
            className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900"
          >
            Certaines données n'ont pas pu être actualisées. Les dernières
            données disponibles sont conservées. Réessaie avec le bouton
            d'actualisation.
          </p>
        )}
        {!stats ? (
          <p
            role="status"
            className="rounded-2xl bg-white p-4 text-sm text-sessio-muted"
          >
            {statistics.isError
              ? "Statistiques indisponibles."
              : "Chargement de tes statistiques…"}
          </p>
        ) : (
          <>
            <section className="rounded-3xl bg-sessio-secondary-soft p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-sessio-secondary">
                <Clock className="h-5 w-5" /> Temps d'activité
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-sessio-secondary">
                {duration(stats.total_activity_seconds)}
              </p>
              <p className="mt-1 text-xs text-sessio-muted">
                Temps de mouvements comptabilisé par Sessio
              </p>
            </section>
            <section aria-label="Mes compteurs">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-sessio-muted">
                Mes pauses
              </h2>
              <dl className="grid grid-cols-2 gap-2.5">
                <Metric
                  label="Pauses actives"
                  value={stats.active_breaks_count}
                />
                <Metric
                  label="Mouvements terminés"
                  value={stats.completed_exercises_count}
                />
                <Metric
                  label="Salles créées"
                  value={stats.created_rooms_count}
                />
                <Metric
                  label="Pauses collectives"
                  value={stats.group_breaks_count}
                />
                <Metric
                  label="Durée moyenne d'une pause"
                  value={
                    stats.active_breaks_count
                      ? duration(stats.average_break_duration_min * 60)
                      : "—"
                  }
                />
                <Metric
                  label="Durée moyenne d'utilisation"
                  value={
                    stats.usage_sessions_count
                      ? duration(stats.average_usage_min * 60)
                      : "—"
                  }
                />
              </dl>
              <p className="mt-2 text-xs leading-relaxed text-sessio-muted">
                L'utilisation correspond au temps où l'application est au
                premier plan, pas à une mesure d'activité physique. Chaque
                ouverture de l'application constitue une session de mesure.
              </p>
            </section>
            <section className="rounded-3xl bg-[#f6dfd4] p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <Flame className="h-5 w-5 text-[#b84a28]" /> Régularité
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-2.5">
                <Metric
                  label="Série actuelle"
                  value={`${stats.current_streak} j`}
                />
                <Metric
                  label="Meilleure série"
                  value={`${stats.best_streak} j`}
                />
              </dl>
              <p className="mt-2 text-xs text-sessio-muted">
                Jours consécutifs avec au moins un mouvement terminé (jours
                UTC).
              </p>
            </section>
            <section className="flex items-center gap-3 rounded-2xl bg-[#f8d7e6] p-3.5">
              <Users className="h-6 w-6 shrink-0 text-[#9d285d]" />
              <p className="text-xs leading-relaxed">
                Les séances collectives comptent dans tes progrès dès qu'un
                mouvement a été réalisé en groupe.
              </p>
            </section>
          </>
        )}
        <BreakCalendar userId={userId} />
        <section aria-label="Mes badges">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold">Mes badges</h2>
            {catalog.data && unlocked.data && (
              <span className="rounded-full bg-sessio-secondary-soft px-3 py-1 text-xs font-bold text-sessio-secondary">
                {earnedIds.size}/{badges.length} débloqués
              </span>
            )}
          </div>
          {catalog.data && unlocked.data ? (
            badges.length ? (
              <ul className="space-y-2.5">
                {badges.map((badge) => (
                  <BadgeCard
                    key={badge.id}
                    badge={badge}
                    earned={earnedIds.has(badge.id)}
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-white p-4 text-sm">
                Aucun badge disponible dans le catalogue.
              </p>
            )
          ) : (
            <p
              role="status"
              className="rounded-2xl bg-white p-4 text-sm text-sessio-muted"
            >
              {catalog.isError || unlocked.isError
                ? "Badges indisponibles."
                : "Chargement des badges…"}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
