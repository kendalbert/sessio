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
    <section className="space-y-4 rounded-3xl border border-[#c7c0f5] bg-white p-5 text-center">
      {room.status === "ready_to_finish" ? (
        <p role="status">Séance terminée. Enregistrement du bilan…</p>
      ) : (
        <>
          <p className="text-xs font-bold uppercase tracking-widest text-[#5a4fcf]">
            Mouvement {(room.current_movement_index ?? 0) + 1} /{" "}
            {room.movement_ids.length}
          </p>
          <h2 className="text-xl font-bold">
            {movement?.name ?? "Chargement du mouvement…"}
          </h2>
          {movement?.description && (
            <p className="text-sm text-[#52525b]">{movement.description}</p>
          )}
          <div className="text-5xl font-extrabold tabular-nums text-[#e86238]">
            {remaining === null ? "—" : `${remaining} s`}
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {roomError(error)}
            </p>
          )}
          {movement && !movement.is_validated && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              Mouvement de test non validé. Ne pas utiliser comme consigne
              d’exercice.
            </p>
          )}
          <p className="text-xs text-[#52525b]">
            Animation et détection de mouvement à intégrer. Le serveur pilote la
            progression.
          </p>
          {isHost && (
            <button
              type="button"
              disabled={busy || remaining === 0}
              onClick={() => void onSkip()}
              className="w-full rounded-xl border border-[#8c84d8] p-3 text-sm font-bold text-[#5a4fcf] disabled:opacity-50"
            >
              Passer le mouvement
            </button>
          )}
        </>
      )}
    </section>
  )
}
