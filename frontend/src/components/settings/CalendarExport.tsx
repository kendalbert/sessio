import { type ChangeEvent, useRef, useState } from "react"

interface ImportedEvent {
  summary: string
  dtstart: string
}

// Read the file locally; preserve dates as supplied by the calendar.
// Only complete VEVENT blocks are listed, and repeated events are not expanded.
function parseIcsEvents(content: string): ImportedEvent[] {
  const unfolded = content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n|\r/g, "\n")
    .replace(/\n[ \t]/g, "")

  if (
    !/^BEGIN:VCALENDAR[ \t]*$/im.test(unfolded) ||
    !/^END:VCALENDAR[ \t]*$/im.test(unfolded)
  ) {
    throw new Error("Ce fichier ne semble pas être un calendrier .ics valide.")
  }

  return unfolded
    .split(/^BEGIN:VEVENT[ \t]*$/im)
    .slice(1)
    .flatMap((block) => {
      const end = block.match(/^END:VEVENT[ \t]*$/im)
      if (!end || end.index === undefined) return []
      const event = block.slice(0, end.index)
      // An alarm may contain its own SUMMARY: use only the event properties.
      const properties = event.replace(
        /^BEGIN:VALARM[ \t]*\n[\s\S]*?^END:VALARM[ \t]*$/gim,
        "",
      )
      const summary = properties
        .match(/^SUMMARY(?:;[^:\n]*)?:([^\n]*)/im)?.[1]
        ?.trim()
      const dtstart = properties
        .match(/^DTSTART(?:;[^:\n]*)?:([^\n]*)/im)?.[1]
        ?.trim()
      return [
        {
          summary: summary
            ? summary.replace(/\\([nN,;\\])/g, (_, value: string) =>
                value.toLowerCase() === "n" ? " " : value,
              )
            : "Événement sans titre",
          dtstart: dtstart || "",
        },
      ]
    })
}

// Keep the existing component name/props so the SettingsPage integration stays compatible.
// This panel now imports rather than exports calendars.
export function CalendarExport({ userId: _userId }: { userId: string }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [fileName, setFileName] = useState("")
  const [events, setEvents] = useState<ImportedEvent[]>([])
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setNotice("")
    setError("")
    setEvents([])
    setFileName("")

    if (
      !file.name.toLowerCase().endsWith(".ics") &&
      file.type !== "text/calendar"
    ) {
      setError("Sélectionne un fichier calendrier au format .ics.")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choisis un fichier calendrier de 5 Mo maximum.")
      return
    }

    setLoading(true)
    try {
      const parsed = parseIcsEvents(await file.text())
      setFileName(file.name)
      setEvents(parsed)
      setNotice(
        parsed.length
          ? `Fichier « ${file.name} » importé (${parsed.length} événement${parsed.length > 1 ? "s" : ""} détecté${parsed.length > 1 ? "s" : ""}).`
          : "Fichier importé. Aucun événement détecté.",
      )
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message.startsWith("Ce fichier")
          ? cause.message
          : "Impossible de lire le fichier .ics sélectionné.",
      )
    } finally {
      setLoading(false)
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
        disabled={loading}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        className="w-full rounded-xl bg-[#5a4fcf] p-3 text-sm font-bold text-white transition hover:bg-[#4840a8] disabled:opacity-50"
      >
        {loading ? "Lecture du calendrier…" : "Importer le fichier .ics"}
      </button>
      {fileName && (
        <p className="break-all text-xs font-semibold text-[#1e1b2e]">
          Fichier sélectionné : {fileName}
        </p>
      )}
      {events.length > 0 && (
        <ul className="max-h-80 space-y-1.5 overflow-y-auto rounded-xl bg-[#f8f7fc] p-3 text-xs text-[#1e1b2e]">
          {events.map((event, index) => (
            <li
              key={`${event.summary}-${event.dtstart}-${index}`}
              className="flex flex-wrap justify-between gap-2"
            >
              <span className="min-w-0 break-words font-semibold">
                {event.summary}
              </span>
              <span className="break-all text-[#52525b]">
                {event.dtstart || "Horaire non précisé"}
              </span>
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
        Les événements sont affichés localement, sans synchronisation ni
        sauvegarde. Les dates sont celles du fichier importé.
      </p>
    </div>
  )
}
