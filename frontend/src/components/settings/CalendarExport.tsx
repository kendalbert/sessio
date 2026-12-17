import { useState } from "react"
import { readDefaultDuration } from "@/hooks/useSettings"

const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z")

// A single event, expressed in UTC from the user's local date/time.
export function buildCalendarEvent(
  start: Date,
  minutes: number,
  reminder: boolean,
) {
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 30
  )
    throw new Error("Date ou durée invalide")
  const end = new Date(start.getTime() + minutes * 60_000)
  const uid = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("")
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sessio//Pauses actives//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}@sessio`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    "SUMMARY:Pause active Sessio",
    "DESCRIPTION:Prends un moment pour ta pause active.",
    ...(reminder
      ? [
          "BEGIN:VALARM",
          "TRIGGER:-PT5M",
          "ACTION:DISPLAY",
          "DESCRIPTION:Pause active Sessio",
          "END:VALARM",
        ]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n")
}

export function CalendarExport({ userId }: { userId: string }) {
  const [dateTime, setDateTime] = useState("")
  const [minutes, setMinutes] = useState(readDefaultDuration(userId))
  const [reminder, setReminder] = useState(true)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  return (
    <form
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault()
        setNotice("")
        setError("")
        try {
          const start = new Date(dateTime)
          if (
            !Number.isFinite(start.getTime()) ||
            start.getTime() <= Date.now()
          ) {
            setError("Choisis une date et une heure futures.")
            return
          }
          const url = URL.createObjectURL(
            new Blob([buildCalendarEvent(start, minutes, reminder)], {
              type: "text/calendar;charset=utf-8",
            }),
          )
          const a = document.createElement("a")
          a.href = url
          a.download = "sessio-pause-active.ics"
          document.body.appendChild(a)
          a.click()
          a.remove()
          window.setTimeout(() => URL.revokeObjectURL(url), 1000)
          setNotice(
            "Fichier généré. Ouvre-le dans ton calendrier pour ajouter la pause.",
          )
        } catch {
          setError("Impossible de générer le fichier calendrier.")
        }
      }}
    >
      <p className="text-sm text-[#52525b]">
        Crée un événement à importer dans ton calendrier. Aucun compte externe
        n'est connecté et aucune donnée n'est envoyée à Sessio.
      </p>
      <label className="block text-sm font-semibold">
        Date et heure locales
        <input
          required
          type="datetime-local"
          value={dateTime}
          onChange={(e) => setDateTime(e.target.value)}
          className="mt-2 block w-full min-w-0 rounded-xl border border-slate-300 bg-white p-2 text-sm text-[#1e1b2e]"
        />
      </label>
      <label className="block text-sm font-semibold">
        Durée (minutes)
        <input
          required
          type="number"
          min={1}
          max={30}
          step={1}
          value={minutes}
          onChange={(e) => setMinutes(e.target.valueAsNumber || 0)}
          className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-2 text-sm"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={reminder}
          onChange={(e) => setReminder(e.target.checked)}
          className="accent-[#5a4fcf]"
        />{" "}
        Ajouter un rappel 5 minutes avant
      </label>
      <button
        type="submit"
        className="w-full rounded-xl bg-[#5a4fcf] p-3 text-sm font-bold text-white"
      >
        Télécharger le fichier .ics
      </button>
      {notice && (
        <p role="status" className="text-sm text-[#4840a8]">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <p className="text-xs text-[#52525b]">
        Le calendrier de destination peut ignorer le rappel ou demander une
        confirmation. Il n'y a pas de synchronisation automatique.
      </p>
    </form>
  )
}
