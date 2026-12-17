import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Bell } from "lucide-react"
import { useRef, useState } from "react"
import { NotificationsService } from "@/client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { settingsError } from "@/hooks/useSettings"

const smallButton =
  "rounded-xl border border-[#c7c4e8] bg-white px-3 py-2 text-xs font-bold text-[#4840a8] disabled:opacity-50"

export function NotificationBell({ userId }: { userId: string | undefined }) {
  const queryClient = useQueryClient()
  const key = ["notifications", "me", userId] as const
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      (await NotificationsService.readNotifications({ signal })).data,
    enabled: !!userId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: false,
  })
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [error, setError] = useState("")
  const entries = query.data ?? []
  const unread = entries.filter((entry) => !entry.is_read).length

  const markRead = async (id: string) => {
    const token = localStorage.getItem("access_token")
    if (!userId || !token || lock.current) return
    lock.current = true
    setBusy(true)
    setError("")
    try {
      await NotificationsService.updateNotification({
        body: { notification_id: id, is_read: true },
      })
      if (localStorage.getItem("access_token") !== token) return
      // Reflect the confirmed server mutation immediately, even if refresh fails.
      queryClient.setQueryData<typeof query.data>(key, (old) =>
        old?.map((entry) =>
          entry.id === id ? { ...entry, is_read: true } : entry,
        ),
      )
      await queryClient.invalidateQueries({ queryKey: key })
    } catch (e) {
      if (localStorage.getItem("access_token") === token)
        setError(settingsError(e))
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open && userId) {
          setError("")
          if (!query.isFetching && !busy) void query.refetch()
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          disabled={!userId}
          aria-label={
            unread > 0 ? `Notifications (${unread} non lues)` : "Notifications"
          }
          data-testid="sessio-notification-bell"
          data-ready={
            userId && !query.isPending && !query.isFetching ? "true" : "false"
          }
          className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#fbe4ee] text-[#1e1b2e] disabled:opacity-50"
        >
          <Bell aria-hidden="true" className="h-5 w-5" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#5a4fcf] px-1 text-[10px] font-bold text-white"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl bg-[#f4f4f5] text-[#1e1b2e]">
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>
            Retrouve les messages liés à tes pauses actives.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">
              {query.data ? `${unread} non lue(s)` : "Messages"}
            </p>
            <button
              type="button"
              className={smallButton}
              disabled={busy || query.isFetching}
              onClick={() => {
                setError("")
                void query.refetch()
              }}
            >
              Actualiser
            </button>
          </div>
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
            <p className="rounded-xl bg-white p-4 text-sm">
              Aucune notification.
            </p>
          )}
          {entries.map((entry) => (
            <article
              key={entry.id}
              className={`rounded-2xl border p-4 ${entry.is_read ? "border-slate-200 bg-white" : "border-[#c7c4e8] bg-[#ece7f8]"}`}
            >
              <h3 className="break-words text-sm font-bold">{entry.title}</h3>
              <p className="mt-1 break-words text-sm">{entry.message}</p>
              <p className="mt-2 text-xs text-[#52525b]">
                {new Date(entry.created_at).toLocaleString("fr-FR")}
              </p>
              {!entry.is_read && (
                <button
                  type="button"
                  disabled={busy || query.isFetching}
                  className={`${smallButton} mt-3`}
                  onClick={() => void markRead(entry.id)}
                >
                  Marquer comme lue
                </button>
              )}
            </article>
          ))}
          <p className="text-xs text-[#52525b]">
            Les messages internes ne sont pas encore conservés après un
            redémarrage du serveur.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
