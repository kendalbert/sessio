import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { type RoomPublic, RoomsService } from "@/client"
import { roomError } from "@/hooks/useActiveRoom"

export function RunningRoom({
  room,
  isHost,
  busy,
  onSkip,
}: {
  room: RoomPublic
  isHost: boolean
  busy: boolean
  onSkip: () => Promise<void>
}) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  const { data: movements, error } = useQuery({
    queryKey: ["room-movements", room.id],
    queryFn: async () => (await RoomsService.readRoomMovements()).data,
    enabled: room.status === "running",
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const movement = movements?.find(
    (item) => item.id === room.current_movement_id,
  )
  const deadline = room.current_movement_ends_at
    ? Date.parse(room.current_movement_ends_at)
    : NaN
  const remaining = Number.isFinite(deadline)
    ? Math.min(
        room.current_movement_duration_seconds ?? Infinity,
        Math.max(0, Math.ceil((deadline - now) / 1000)),
      )
    : null
  return (
    <section className="space-y-4 rounded-3xl border border-sessio-border bg-white p-5 text-center">
      {room.status === "ready_to_finish" ? (
        <p role="status">Séance terminée. Enregistrement du bilan…</p>
      ) : (
        <>
          <p className="text-xs font-bold uppercase tracking-widest text-sessio-secondary">
            Mouvement {(room.current_movement_index ?? 0) + 1} /{" "}
            {room.movement_ids.length}
          </p>
          <h2 className="text-xl font-bold">
            {movement?.name ?? "Chargement du mouvement…"}
          </h2>
          {movement?.description && (
            <p className="text-sm text-sessio-muted">{movement.description}</p>
          )}
          <div className="text-5xl font-extrabold tabular-nums text-sessio-primary">
            {remaining === null ? "—" : `${remaining} s`}
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {roomError(error)}
            </p>
          )}
          <p className="text-xs text-sessio-muted">
            Animation et détection de mouvement à intégrer. Le serveur pilote la
            progression.
          </p>
          {isHost && (
            <button
              type="button"
              disabled={busy || remaining === 0}
              onClick={() => void onSkip()}
              className="sessio-button sessio-button-outline w-full"
            >
              Passer le mouvement
            </button>
          )}
        </>
      )}
    </section>
  )
}
