import { useState } from "react"
import {
  type NotificationPreferences as Preferences,
  readNotificationPreferences,
  saveNotificationPreferences,
} from "@/lib/notificationPreferences"

const options = [
  {
    id: "push",
    title: "Notifications push",
    description: "Alertes sur ton appareil.",
  },
  {
    id: "dailyReminders",
    title: "Rappels quotidiens",
    description: "Un rappel pour prendre une pause active chaque jour.",
  },
  {
    id: "emails",
    title: "Notifications par e-mail",
    description: "Actualités et rappels facultatifs par e-mail.",
  },
] as const satisfies readonly {
  id: keyof Preferences
  title: string
  description: string
}[]

export function NotificationPreferences({ userId }: { userId: string }) {
  const [values, setValues] = useState(() =>
    readNotificationPreferences(userId),
  )
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  const change = (id: keyof Preferences, checked: boolean) => {
    const next = { ...values, [id]: checked }
    setError("")
    setSaved(false)
    try {
      saveNotificationPreferences(userId, next)
      setValues(next)
      setSaved(true)
    } catch {
      setError("Impossible d'enregistrer tes choix sur cet appareil.")
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-sessio-muted">
        Choisis les types de notifications que tu souhaites recevoir.
      </p>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        {options.map(({ id, title, description }) => (
          <label
            key={id}
            className="flex min-h-20 cursor-pointer items-center justify-between gap-4 p-4"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-sessio-ink">
                {title}
              </span>
              <span
                id={`notification-pref-${id}`}
                className="mt-1 block text-xs text-sessio-muted"
              >
                {description}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label={title}
              aria-checked={values[id]}
              aria-describedby={`notification-pref-${id}`}
              checked={values[id]}
              onChange={(event) => change(id, event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] peer-checked:bg-sessio-secondary peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sessio-secondary motion-reduce:transition-none motion-reduce:after:transition-none"
            />
          </label>
        ))}
      </div>
      {saved && (
        <p role="status" className="text-xs text-sessio-secondary-strong">
          Préférences enregistrées.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <p className="rounded-xl bg-sessio-secondary-soft p-3 text-xs leading-relaxed text-sessio-secondary-strong">
        Tes choix sont conservés sur cet appareil, pour ton compte. L'envoi des
        push, rappels et e-mails n'est pas encore disponible. Les notifications
        internes restent accessibles depuis la cloche de l'accueil.
      </p>
    </div>
  )
}
