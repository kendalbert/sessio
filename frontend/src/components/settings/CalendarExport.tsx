import { useRef, useState } from "react"

export function buildCalendarEvent(
  start: Date,
  minutes: number,
  reminder: boolean,
) {
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z")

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

interface ImportedEvent {
  summary: string
  dtstart: string
}

function parseIcsEvents(content: string): ImportedEvent[] {
  const unfolded = content.replace(/\r?\n[ \t]/g, "")
  const blocks = unfolded.split(/BEGIN:VEVENT/i).slice(1)
  return blocks.map((block) => {
    const summaryMatch = block.match(/^SUMMARY(?:;[^:\r\n]*)?:([^\r\n]*)/im)
    const startMatch = block.match(/^DTSTART(?:;[^:\r\n]*)?:([^\r\n]*)/im)
    return {
      summary: summaryMatch?.[1]?.trim() || "Pause active Sessio",
      dtstart: startMatch?.[1]?.trim() || "",
    }
  })
}

export function CalendarExport({ userId: _userId }: { userId: string }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [fileName, setFileName] = useState("")
  const [events, setEvents] = useState<ImportedEvent[]>([])
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    setNotice("")
    setError("")
    setEvents([])
    setFileName("")

    if (!file) return

    const isIcs =
      file.name.toLowerCase().endsWith(".ics") ||
      file.type === "text/calendar"

    if (!isIcs) {
      setError("Sélectionne un fichier calendrier au format .ics.")
      return
    }

    try {
      const text = await file.text()
      if (!/BEGIN:VCALENDAR/i.test(text)) {
        setError("Ce fichier ne semble pas être un calendrier .ics valide.")
        return
      }
      const parsed = parseIcsEvents(text)
      setFileName(file.name)
      setEvents(parsed)
      setNotice(
        parsed.length > 0
          ? `Fichier « ${file.name} » importé (${parsed.length} événement${parsed.length > 1 ? "s" : ""} détecté${parsed.length > 1 ? "s" : ""}).`
          : `Fichier « ${file.name} » importé.`,
      )
    } catch {
      setError("Impossible de lire le fichier .ics sélectionné.")
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-[#52525b]">
        Choisis un fichier calendrier (.ics) depuis ton répertoire local. Aucun
        compte externe n'est connecté et aucune donnée n'est envoyée à Sessio.
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept=".ics,text/calendar"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-full rounded-xl bg-[#5a4fcf] p-3 text-sm font-bold text-white transition hover:bg-[#4840a8]"
      >
        Importer le fichier .ics
      </button>

      {fileName && (
        <p className="text-xs font-semibold text-[#1e1b2e]">
          Fichier sélectionné : {fileName}
        </p>
      )}

      {events.length > 0 && (
        <ul className="space-y-1.5 rounded-xl bg-[#f8f7fc] p-3 text-xs text-[#1e1b2e]">
          {events.map((ev, index) => (
            <li key={`${ev.summary}-${ev.dtstart}-${index}`} className="flex justify-between gap-2">
              <span className="font-semibold">{ev.summary}</span>
              <span className="text-[#52525b]">{ev.dtstart || "Horaire non précisé"}</span>
            </li>
          ))}
        </ul>
      )}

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
        Le fichier est lu localement dans ton navigateur sans synchronisation
        automatique avec un calendrier externe.
      </p>
    </div>
  )
}