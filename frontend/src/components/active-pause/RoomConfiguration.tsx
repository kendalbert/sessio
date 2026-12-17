import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import {
  type RoomPublic,
  type RoomSettingsUpdate,
  RoomsService,
} from "@/client"
import { roomError } from "@/hooks/useActiveRoom"

const card = "rounded-2xl border border-slate-200 bg-white p-4"
const field =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm text-[#1e1b2e]"

export function RoomConfiguration({
  room,
  busy,
  onSave,
  onStart,
}: {
  room: RoomPublic
  busy: boolean
  onSave: (body: RoomSettingsUpdate) => Promise<void>
  onStart: () => Promise<void>
}) {
  const [duration, setDuration] = useState(room.session_duration_min)
  const [goal, setGoal] = useState(room.goal ?? "")
  const [posture, setPosture] = useState(room.posture ?? "")
  const [selected, setSelected] = useState<number[]>(room.environment_ids)
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["room-environments", room.id],
    queryFn: async () => (await RoomsService.readRoomEnvironments()).data,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const dirty =
    duration !== room.session_duration_min ||
    goal !== (room.goal ?? "") ||
    posture !== (room.posture ?? "") ||
    [...selected].sort((a, b) => a - b).join() !==
      [...room.environment_ids].sort((a, b) => a - b).join()
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        void onSave({
          session_duration_min: duration,
          goal: goal || null,
          posture: posture || null,
          environment_ids: selected,
        })
      }}
    >
      <fieldset disabled={busy} className="space-y-3">
        <section className={card}>
          <label
            htmlFor="duration-range"
            className="flex justify-between text-sm font-semibold"
          >
            Durée <span>{duration} min</span>
          </label>
          <input
            id="duration-range"
            type="range"
            min={1}
            max={30}
            step={1}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="mt-3 w-full accent-[#8c84d8]"
          />
        </section>
        <section className={card}>
          <label htmlFor="room-goal" className="text-sm font-semibold">
            Objectif
          </label>
          <select
            id="room-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className={field}
          >
            <option value="">Sans préférence</option>
            <option value="mobility">Mobilité</option>
            <option value="relaxation">Détente</option>
            {goal && !["mobility", "relaxation"].includes(goal) && (
              <option value={goal}>{goal}</option>
            )}
          </select>
          <label
            htmlFor="room-posture"
            className="mt-3 block text-sm font-semibold"
          >
            Posture
          </label>
          <select
            id="room-posture"
            value={posture}
            onChange={(e) => setPosture(e.target.value)}
            className={field}
          >
            <option value="">Sans préférence</option>
            <option value="seated">Assis</option>
            <option value="standing">Debout</option>
            {posture && !["seated", "standing"].includes(posture) && (
              <option value={posture}>{posture}</option>
            )}
          </select>
        </section>
        <section className={card}>
          <h2 className="font-bold">Environnement</h2>
          {isPending && <p className="mt-2 text-xs">Chargement…</p>}
          {error && (
            <p role="alert" className="mt-2 text-xs text-red-700">
              {roomError(error)}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => void refetch()}
              >
                Réessayer
              </button>
            </p>
          )}
          {data?.available.length === 0 && (
            <p className="mt-2 text-xs">
              Aucun équipement dans le catalogue. Séance sans matériel.
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {data?.available.map((item) => {
              const id = item.id
              if (id == null) return null
              const checked = selected.includes(id)
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={checked}
                  className={`rounded-full border px-3 py-2 text-xs font-semibold ${checked ? "border-[#5a4fcf] bg-[#5a4fcf] text-white" : "border-slate-300 bg-white"}`}
                  onClick={() =>
                    setSelected((old) =>
                      checked ? old.filter((x) => x !== id) : [...old, id],
                    )
                  }
                >
                  {item.name}
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-xs text-[#52525b]">
            Sélection manuelle. Scan caméra à intégrer ultérieurement.
          </p>
        </section>
        <button
          type="submit"
          disabled={!dirty || busy}
          className="w-full rounded-xl bg-[#7567d8] p-3 text-sm font-bold text-white disabled:opacity-50"
        >
          Enregistrer les paramètres
        </button>
        {dirty && (
          <p className="text-xs font-medium text-[#52525b]">
            Enregistre tes modifications avant de démarrer.
          </p>
        )}
        <button
          type="button"
          disabled={dirty || busy}
          onClick={() => void onStart()}
          className="w-full rounded-2xl bg-[#e86238] p-3 text-sm font-bold text-white disabled:opacity-50"
        >
          Commencer la séance
        </button>
      </fieldset>
    </form>
  )
}
