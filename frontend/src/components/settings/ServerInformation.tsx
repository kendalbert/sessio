import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { NotificationsService, PoliciesService } from "@/client"
import { settingsError } from "@/hooks/useSettings"

const options = {
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retry: false,
} as const
const smallButton =
  "rounded-xl border border-[#c7c4e8] bg-white px-3 py-2 text-xs font-bold text-[#4840a8] disabled:opacity-50"

export function NotificationsPanel({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const key = ["notifications", "me", userId] as const
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      (await NotificationsService.readNotifications({ signal })).data,
    ...options,
    refetchOnMount: "always",
  })
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [error, setError] = useState("")
  const markRead = async (id: string) => {
    const token = localStorage.getItem("access_token")
    if (!token || lock.current) return
    lock.current = true
    setBusy(true)
    setError("")
    try {
      await NotificationsService.updateNotification({
        body: { notification_id: id, is_read: true },
      })
      if (localStorage.getItem("access_token") === token)
        await queryClient.invalidateQueries({ queryKey: key })
    } catch (e) {
      if (localStorage.getItem("access_token") === token)
        setError(settingsError(e))
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const entries = query.data ?? []
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">
          {entries.filter((n) => !n.is_read).length} non lue(s)
        </p>
        <button
          type="button"
          className={smallButton}
          disabled={busy || query.isFetching}
          onClick={() => void query.refetch()}
        >
          Actualiser
        </button>
      </div>
      <p className="text-xs text-[#52525b]">
        Notifications internes liées aux salles. Elles ne sont pas encore
        persistantes après un redémarrage du serveur. Les notifications push ne
        sont pas disponibles.
      </p>
      {query.isFetching && (
        <p role="status" className="text-sm">
          Actualisation…
        </p>
      )}
      {(error || query.isError) && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error || settingsError(query.error)}
        </p>
      )}
      {query.isSuccess && entries.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-sm">Aucune notification.</p>
      )}
      {entries.map((n) => (
        <article
          key={n.id}
          className={`rounded-2xl border p-4 ${n.is_read ? "border-slate-200 bg-white" : "border-[#c7c4e8] bg-[#ece7f8]"}`}
        >
          <h3 className="break-words text-sm font-bold">{n.title}</h3>
          <p className="mt-1 break-words text-sm">{n.message}</p>
          <p className="mt-2 text-xs text-[#52525b]">
            {new Date(n.created_at).toLocaleString("fr-FR")}
          </p>
          {!n.is_read && (
            <button
              type="button"
              disabled={busy || query.isFetching}
              className={`${smallButton} mt-3`}
              onClick={() => void markRead(n.id)}
            >
              Marquer comme lue
            </button>
          )}
        </article>
      ))}
    </div>
  )
}

// Render plain text, never raw HTML from the server. Preserve the document's contents.
export function PoliciesPanel() {
  const [document, setDocument] = useState<"terms" | "privacy">("terms")
  const query = useQuery({
    queryKey: ["policies"],
    queryFn: async ({ signal }) =>
      (await PoliciesService.readPolicies({ signal })).data,
    ...options,
  })
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
        Documents provisoires du prototype, à valider par l'établissement avant
        un déploiement public.
      </p>
      <div className="flex gap-2">
        {(
          [
            ["terms", "CGU"],
            ["privacy", "Confidentialité"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={document === id}
            onClick={() => setDocument(id)}
            className={`flex-1 rounded-xl p-3 text-xs font-bold ${document === id ? "bg-[#5a4fcf] text-white" : "bg-white text-[#4840a8]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {query.isPending && (
        <p role="status" className="text-sm">
          Chargement…
        </p>
      )}
      {query.isError && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {settingsError(query.error)}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void query.refetch()}
          >
            Réessayer
          </button>
        </p>
      )}
      {query.data && (
        <article className="whitespace-pre-wrap break-words rounded-2xl bg-white p-4 text-sm leading-relaxed">
          {query.data[document]}
        </article>
      )}
    </div>
  )
}
