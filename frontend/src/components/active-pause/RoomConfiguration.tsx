import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import {
  type RoomPublic,
  type RoomSettingsUpdate,
  RoomsService,
} from "@/client"
import { roomError } from "@/hooks/useActiveRoom"

const card = "rounded-2xl border border-slate-200 bg-white p-4"

const GOAL_OPTIONS: {
  value: string
  label: string
  borderClass: string
  textClass: string
  activeClass: string
}[] = [
  {
    value: "",
    label: "Sans préférence",
    borderClass: "border-slate-200",
    textClass: "text-sessio-muted",
    activeClass:
      "bg-sessio-secondary-soft ring-2 ring-sessio-accent text-sessio-ink",
  },
  {
    value: "mobility",
    label: "Mobilité",
    borderClass: "border-[#f3b69c]",
    textClass: "text-sessio-primary",
    activeClass: "bg-[#fbe4da] ring-2 ring-sessio-primary",
  },
  {
    value: "relaxation",
    label: "Détente",
    borderClass: "border-[#f5c2dc]",
    textClass: "text-[#db2777]",
    activeClass: "bg-[#fce7f3] ring-2 ring-[#ec4899]",
  },
]

const POSTURE_OPTIONS: {
  value: string
  label: string
}[] = [
  { value: "", label: "Sans préférence" },
  { value: "seated", label: "Assis" },
  { value: "standing", label: "Debout" },
]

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
  const extraGoal =
    goal && !["mobility", "relaxation"].includes(goal) ? goal : null
  const extraPosture =
    posture && !["seated", "standing"].includes(posture) ? posture : null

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
            className="mt-3 w-full accent-sessio-lilac"
          />
        </section>
        <section className={card}>
          <span className="block text-sm font-semibold">Objectif</span>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {GOAL_OPTIONS.map((opt) => {
              const isSelected = goal === opt.value
              return (
                <button
                  key={opt.value || "none"}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setGoal(opt.value)}
                  className={`rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition ${opt.borderClass} ${opt.textClass} ${
                    isSelected
                      ? opt.activeClass
                      : "bg-white opacity-90 hover:opacity-100"
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
            {extraGoal && (
              <button
                type="button"
                aria-pressed={true}
                onClick={() => setGoal(extraGoal)}
                className="rounded-xl border border-sessio-border bg-[#ebe7fa] px-3 py-2.5 text-center text-xs font-bold text-sessio-secondary ring-2 ring-[#6d5dfc] transition"
              >
                {extraGoal}
              </button>
            )}
          </div>

          <span className="mt-4 block text-sm font-semibold">Posture</span>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {POSTURE_OPTIONS.map((opt) => {
              const isSelected = posture === opt.value
              return (
                <button
                  key={opt.value || "none"}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setPosture(opt.value)}
                  className={`h-11 rounded-xl px-3 text-xs font-bold transition ${
                    isSelected
                      ? "bg-sessio-accent text-white shadow-2xs"
                      : "bg-sessio-secondary-soft text-sessio-ink hover:bg-[#e1dbf0]"
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
            {extraPosture && (
              <button
                type="button"
                aria-pressed={true}
                onClick={() => setPosture(extraPosture)}
                className="h-11 rounded-xl bg-sessio-accent px-3 text-xs font-bold text-white shadow-2xs transition"
              >
                {extraPosture}
              </button>
            )}
          </div>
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
                  className={`rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${checked ? "border-sessio-secondary bg-sessio-secondary text-white" : "border-slate-300 bg-white hover:bg-sessio-secondary-soft"}`}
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
          <p className="mt-3 text-xs text-sessio-muted">
            Sélection manuelle. Scan caméra à intégrer ultérieurement.
          </p>
        </section>
        <button
          type="submit"
          disabled={!dirty || busy}
          className="sessio-button sessio-button-secondary w-full"
        >
          Enregistrer les paramètres
        </button>
        {dirty && (
          <p className="text-xs font-medium text-sessio-muted">
            Enregistre tes modifications avant de démarrer.
          </p>
        )}
        <button
          type="button"
          disabled={dirty || busy}
          onClick={() => void onStart()}
          className="sessio-button sessio-button-primary w-full"
        >
          Commencer la séance
        </button>
      </fieldset>
    </form>
  )
}
