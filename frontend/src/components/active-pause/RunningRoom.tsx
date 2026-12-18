import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { type RoomPublic, RoomsService } from "@/client"
import { AvatarStage } from "@/components/active-pause/AvatarStage"
import { roomError } from "@/hooks/useActiveRoom"

function formatTime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(total / 60)
  const remainder = total % 60
  return `${minutes}:${String(remainder).padStart(2, "0")}`
}

export function RunningRoom({
  room,
  isHost,
  busy,
  showNames,
  onSkip,
}: {
  room: RoomPublic
  isHost: boolean
  busy: boolean
  showNames: boolean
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
  const durations =
    room.movement_durations_seconds.length > 0
      ? room.movement_durations_seconds
      : room.movement_ids.map(
          () => room.current_movement_duration_seconds ?? 30,
        )
  const currentIndex = room.current_movement_index ?? 0
  const totalDuration =
    room.planned_duration_seconds ||
    durations.reduce((sum, duration) => sum + duration, 0)
  const remainingAfterCurrent = durations
    .slice(currentIndex + 1)
    .reduce((sum, duration) => sum + duration, 0)
  const currentRemaining = Number.isFinite(deadline)
    ? Math.max(
        0,
        Math.min(
          room.current_movement_duration_seconds ?? Infinity,
          (deadline - now) / 1000,
        ),
      )
    : (remaining ?? room.remaining_seconds)
  const elapsed = Math.max(
    0,
    Math.min(
      totalDuration,
      totalDuration - currentRemaining - remainingAfterCurrent,
    ),
  )
  const progressPercent =
    totalDuration > 0 ? Math.min(100, (elapsed / totalDuration) * 100) : 0
  const boundaries: { index: number; left: number }[] = []
  let cumulative = 0
  for (let index = 0; index < durations.length - 1; index += 1) {
    cumulative += durations[index]
    if (totalDuration > 0) {
      boundaries.push({
        index,
        left: (cumulative / totalDuration) * 100,
      })
    }
  }
  return (
    <section className="space-y-3 rounded-3xl border border-sessio-border bg-white p-4 text-center">
      {room.status === "ready_to_finish" ? (
        <p role="status">Séance terminée. Enregistrement du bilan…</p>
      ) : (
        <>
          <div className="space-y-2 text-left">
            <h2 className="text-base font-bold">Progression de la session</h2>
            <div
              role="progressbar"
              aria-label="Progression de la session"
              aria-valuemin={0}
              aria-valuemax={totalDuration}
              aria-valuenow={Math.round(elapsed)}
              className="relative flex h-3 w-full overflow-hidden rounded-full bg-sessio-accent"
            >
              {durations.map((duration, index) => (
                <div
                  key={`${room.movement_ids[index] ?? index}-${index}`}
                  data-testid="movement-segment"
                  aria-current={index === currentIndex ? "step" : undefined}
                  style={{ flexGrow: Math.max(duration, 1), flexBasis: 0 }}
                  className="h-full bg-sessio-accent"
                />
              ))}
              <div
                data-testid="session-progress-fill"
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-sessio-primary transition-[width] duration-200 ease-linear"
                style={{ width: `${progressPercent}%` }}
              />
              {boundaries.map((boundary) => (
                <span
                  key={boundary.index}
                  aria-hidden="true"
                  className="absolute inset-y-0 z-10 w-[3px] -translate-x-1/2 bg-black"
                  style={{ left: `${boundary.left}%` }}
                />
              ))}
            </div>
            <div className="flex justify-between text-sm font-semibold tabular-nums text-sessio-primary">
              <span>{formatTime(elapsed)}</span>
              <span>{formatTime(totalDuration)}</span>
            </div>
          </div>
          <h2 className="text-xl font-bold">
            {movement?.name ?? "Chargement du mouvement…"}
          </h2>
          {movement?.description && (
            <p className="text-sm text-sessio-muted">{movement.description}</p>
          )}
          <div className="text-5xl font-extrabold tabular-nums text-sessio-primary">
            {remaining === null ? "—" : `${remaining} s`}
          </div>
          <AvatarStage
            key={movement?.id ?? "loading"}
            participants={room.participants}
            animation={movement?.animation}
            showNames={showNames}
          />
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {roomError(error)}
            </p>
          )}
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
