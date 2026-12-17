import { ArrowRight, ChevronRight, Copy, Share2, Users } from "lucide-react"
import { useState } from "react"
import { RoomConfiguration } from "@/components/active-pause/RoomConfiguration"
import { RunningRoom } from "@/components/active-pause/RunningRoom"
import { PaIcon } from "@/components/Common/PaIcon"
import { useActiveRoom } from "@/hooks/useActiveRoom"

const primary =
  "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#e86238] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6542c] disabled:opacity-50"
const secondary =
  "w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm font-bold text-[#1e1b2e] disabled:opacity-50"

export function ActivePausePage({ userId }: { userId: string | undefined }) {
  const session = useActiveRoom(userId)
  const { room, summary, busy, error, syncError, mode } = session
  const [code, setCode] = useState("")
  const [shareMessage, setShareMessage] = useState("")
  const isHost = !!room && room.host_user_id === userId
  const copy = async () => {
    if (!room) return
    try {
      await navigator.clipboard.writeText(room.code)
      setShareMessage("Code copié.")
    } catch {
      setShareMessage(
        "Copie indisponible : partage le code affiché manuellement.",
      )
    }
  }
  const share = async () => {
    if (!room) return
    if (!navigator.share) {
      await copy()
      return
    }
    try {
      await navigator.share({
        title: "Sessio",
        text: `Rejoins ma salle Sessio : ${room.code}`,
      })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy()
    }
  }
  return (
    <div className="flex min-h-full w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-6 text-[#1e1b2e]">
      <div className="flex w-full max-w-sm flex-col gap-4">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}
        {syncError && (
          <p
            role="status"
            className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900"
          >
            Synchronisation : {syncError}
          </p>
        )}
        {room ? (
          <>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#f8d7e6] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#b8326a]">
                {mode === "solo" ? "Mode solo" : "Mode collectif"}
              </span>
              <span className="text-xs font-semibold text-[#52525b]">
                {room.status === "waiting" ? "En attente" : "Séance en cours"}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {mode === "solo" ? "Pause active" : `Salle ${room.code}`}
            </h1>
            {mode === "group" && (
              <section className="rounded-2xl bg-[#ece7f8] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase">
                    Code à partager
                  </span>
                  <div className="flex items-center gap-2 rounded-xl bg-[#f7b5d1] px-3 py-2">
                    <span className="font-extrabold tracking-widest">
                      {room.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copy()}
                      aria-label="Copier le code"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void share()}
                      aria-label="Partager le code"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {shareMessage && (
                  <p role="status" className="mt-2 text-xs">
                    {shareMessage}
                  </p>
                )}
              </section>
            )}
            <section>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-[#71717a]">
                Participants ({room.participant_count})
              </h2>
              <div className="space-y-2 rounded-3xl bg-[#7567d8] p-3.5">
                {room.participants.map((p) => (
                  <div
                    key={p.user_id}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f7d9e8] font-bold">
                      {p.full_name?.trim().slice(0, 1).toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold">
                        {p.full_name || "Participant"}
                      </p>
                      <p className="text-xs text-[#5a4fcf]">
                        {[
                          p.user_id === userId ? "Moi" : "",
                          p.user_id === room.host_user_id ? "Organisateur" : "",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Membre"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
            {room.status === "waiting" ? (
              isHost ? (
                <RoomConfiguration
                  key={room.id}
                  room={room}
                  busy={busy}
                  onSave={session.save}
                  onStart={session.start}
                />
              ) : (
                <section className="rounded-2xl bg-white p-4 text-sm">
                  <h2 className="font-bold">Paramètres de la salle</h2>
                  <p className="mt-2">
                    Durée : {room.session_duration_min} min
                  </p>
                  <p className="mt-2 text-[#52525b]">
                    En attente du lancement par l’organisateur.
                  </p>
                </section>
              )
            ) : (
              <RunningRoom
                room={room}
                busy={busy}
                isHost={isHost}
                onSkip={session.skip}
              />
            )}
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={() => {
                if (
                  room.status !== "running" ||
                  window.confirm("Quitter la séance en cours ?")
                )
                  void session.leave()
              }}
            >
              {isHost && mode === "group"
                ? "Fermer la salle"
                : "Quitter la séance"}
            </button>
            <p className="text-xs text-[#52525b]">
              Synchronisation automatique toutes les 2 secondes environ pendant
              la séance ou l’attente.
            </p>
          </>
        ) : summary ? (
          <>
            <h1 className="text-3xl font-extrabold">Bilan de la pause</h1>
            <section className="space-y-3 rounded-3xl bg-[#ece7f8] p-5">
              <div className="text-center">
                <p className="flex items-center justify-center gap-2 text-4xl font-extrabold text-[#5a4fcf]">
                  <PaIcon className="h-8 w-8" />+{summary.points_earned} PA
                </p>
                <p className="mt-1 text-xs text-[#52525b]">
                  Points gagnés pendant cette séance
                </p>
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt>Mouvements terminés</dt>
                  <dd className="font-bold">{summary.completed_movements}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Mouvements passés</dt>
                  <dd className="font-bold">{summary.skipped_movements}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Durée totale</dt>
                  <dd className="font-bold">{summary.duration_seconds} s</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Activité comptabilisée</dt>
                  <dd className="font-bold">{summary.activity_seconds} s</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Bonus groupe (inclus)</dt>
                  <dd className="flex items-center gap-1 font-bold">
                    <PaIcon />
                    {summary.group_bonus} PA
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Solde total du compte</dt>
                  <dd className="flex items-center gap-1 font-bold">
                    <PaIcon />
                    {summary.action_points} PA
                  </dd>
                </div>
              </dl>
            </section>
            <img
              src="/assets/images/bravo.svg"
              alt="Bravo, séance terminée !"
              className="mx-auto w-36"
            />
            <button
              type="button"
              onClick={session.dismissSummary}
              className={primary}
            >
              Retour aux pauses actives
            </button>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight">
              Démarrez
              <br />
              votre pause active
            </h1>
            <button
              type="button"
              className={`${primary} mt-5`}
              disabled={busy || !userId}
              onClick={() => {
                setShareMessage("")
                void session.create("solo")
              }}
            >
              Sessio en solo <ArrowRight className="h-4 w-4" />
            </button>
            <section className="rounded-3xl bg-[#e86238] p-3 shadow-sm">
              <h2 className="py-2 text-center text-sm font-bold text-white">
                Sessio en groupe
              </h2>
              <button
                type="button"
                disabled={busy || !userId}
                onClick={() => {
                  setShareMessage("")
                  void session.create("group")
                }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white p-3.5 text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dcd7f2]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Créer une salle</p>
                    <p className="text-xs text-[#52525b]">
                      Préparer une séance à plusieurs
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (/^[0-9]{4}$/.test(code)) {
                    setShareMessage("")
                    void session.join(code)
                  }
                }}
                className="mt-2.5 flex flex-col items-center rounded-2xl bg-white px-4 py-5"
              >
                <label htmlFor="room-code" className="text-xs font-semibold">
                  Code de la salle (4 chiffres)
                </label>
                <input
                  id="room-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder="0000"
                  className="mt-3 w-36 border-b-2 border-[#a19bb5] bg-transparent py-2 text-center text-xl font-bold tracking-[0.3em] focus:border-[#e86238] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !userId || code.length !== 4}
                  className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#f7b5d1] px-4 text-sm font-bold disabled:opacity-50"
                >
                  Rejoindre une salle <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </section>
            <button
              type="button"
              disabled={busy || !userId}
              className={secondary}
              onClick={() => {
                setShareMessage("")
                void session.resume()
              }}
            >
              Reprendre ma salle
            </button>
            {busy && (
              <p role="status" className="text-center text-sm">
                Connexion au serveur…
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
