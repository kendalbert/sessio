import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState, useSyncExternalStore } from "react"
import {
  calendarCells,
  currentCalendarMonth,
  monthKey,
  parseCalendarSnapshot,
  readCalendarSnapshot,
  shiftCalendarMonth,
  subscribeCalendar,
} from "@/lib/breakCalendar"

const categories = [
  { id: "concentration", label: "Concentration", color: "#8273d6" },
  { id: "energy", label: "Se défouler", color: "#df7047" },
  { id: "relaxation", label: "Détente", color: "#d96899" },
  { id: "mobility", label: "Mobilité", color: "#418c9b" },
  { id: "unclassified", label: "Sans objectif", color: "#85858f" },
] as const

const weekdays = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"]
const monthFormat = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})
const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "full",
  timeZone: "UTC",
})

export function BreakCalendar({ userId }: { userId: string | undefined }) {
  const [month, setMonth] = useState(currentCalendarMonth)
  const snapshot = useSyncExternalStore(
    subscribeCalendar,
    () => readCalendarSnapshot(userId),
    () => "[]",
  )
  const prefix = `${month.year}-${String(month.month).padStart(2, "0")}-`
  const records = parseCalendarSnapshot(snapshot).filter((record) =>
    record.day.startsWith(prefix),
  )
  const today = new Date().toISOString().slice(0, 10)
  const canGoBack = month.year > 1970 || month.month > 1
  const canGoForward = monthKey(month) < monthKey(currentCalendarMonth())

  return (
    <section
      aria-label="Calendrier des pauses actives"
      className="rounded-3xl border border-sessio-soft-border bg-white p-3.5 text-sessio-ink"
    >
      <h2 className="text-sm font-bold text-sessio-secondary-strong">
        Mes pauses actives
      </h2>
      <div className="mb-2 mt-1 flex items-center justify-between gap-1">
        <p className="text-base font-extrabold capitalize">
          {monthFormat.format(
            new Date(Date.UTC(month.year, month.month - 1, 1)),
          )}
        </p>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            aria-label="Mois précédent"
            disabled={!canGoBack}
            onClick={() => setMonth((value) => shiftCalendarMonth(value, -1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-sessio-secondary hover:bg-sessio-secondary-soft disabled:opacity-30"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Mois suivant"
            disabled={!canGoForward}
            onClick={() => setMonth((value) => shiftCalendarMonth(value, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-sessio-secondary hover:bg-sessio-secondary-soft disabled:opacity-30"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div
        className="grid grid-cols-7 text-center text-xs font-medium text-sessio-muted"
        aria-hidden="true"
      >
        {weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-y-1">
        {calendarCells(month).map((day, index) => {
          if (!day) return <li key={`empty-${index}`} aria-hidden="true" />
          const dayRecords = records.filter((record) => record.day === day)
          const dots = categories.filter((category) =>
            dayRecords.some((record) => record.category === category.id),
          )
          const description = dots
            .map(
              (category) =>
                `${category.label} : ${dayRecords.filter((record) => record.category === category.id).length}`,
            )
            .join(", ")
          return (
            <li
              key={day}
              data-date={day}
              className="flex min-h-9 min-w-0 flex-col items-center justify-start gap-0.5 pt-1 text-center text-xs tabular-nums"
              title={description || undefined}
            >
              <span className="sr-only">
                {dayFormat.format(new Date(`${day}T00:00:00Z`))}
                {description ? ` — ${description}` : ""}
              </span>
              <span
                aria-hidden="true"
                className={
                  day === today
                    ? "flex h-5 min-w-5 items-center justify-center rounded-full bg-sessio-secondary-soft font-bold text-sessio-secondary"
                    : "flex h-5 items-center justify-center"
                }
              >
                {Number(day.slice(-2))}
              </span>
              <span
                aria-hidden="true"
                className="flex flex-wrap justify-center gap-0.5 px-0.5"
              >
                {dots.map((category) => (
                  <span
                    key={category.id}
                    data-category={category.id}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                ))}
              </span>
            </li>
          )
        })}
      </ol>
      <div className="mt-2 border-t border-sessio-soft-border pt-2">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sessio-muted">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              {category.label}
            </li>
          ))}
        </ul>
        <p role="status" className="mt-2 text-xs text-sessio-muted">
          {records.length} pause{records.length === 1 ? "" : "s"} enregistrée
          {records.length === 1 ? "" : "s"} ce mois-ci.
        </p>
        <p className="mt-1 text-[11px] text-sessio-muted">
          Historique local à ce navigateur, depuis l’ajout du calendrier (dates
          UTC).
        </p>
      </div>
    </section>
  )
}
