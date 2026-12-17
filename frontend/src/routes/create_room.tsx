import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Copy,
  Eye,
  Play,
  Share2,
  Smile,
} from "lucide-react"
import { useState } from "react"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/create_room")({
  component: CreateRoomPage,
})

export function CreateRoomPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const roomCode = "ELAN24"
  const [copied, setCopied] = useState<boolean>(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const displayName =
    user?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "Moi"

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const handleShareCode = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Salle ${roomCode}`,
          text: `Rejoins ma session Sessio avec le code ${roomCode}`,
        })
      } catch {
        // Annulation du partage ignorée
      }
    } else {
      handleCopyCode()
    }
  }

  const handleStartSession = () => {
    setStatusMessage(`Séance lancée pour la salle ${roomCode} !`)
  }

  const handleLeaveRoom = () => {
    navigate({ to: "/active_pause" })
  }

  return (
    <div className="flex min-h-svh w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-10">
      <div className="flex w-full max-w-sm flex-col">
        {/* Barre supérieure : retour + badge MODE COLLECTIF */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate({ to: "/active_pause" })}
            aria-label="Retour"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ebe6f5] text-[#1e1b2e] transition hover:bg-[#ded7ee]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <span className="rounded-full bg-[#f8d7e6] px-3 py-1 text-[11px] font-bold tracking-wider text-[#b8326a] uppercase">
            Mode collectif
          </span>
        </div>

        {/* Titre et sous-titre */}
        <div className="mt-5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1e1b2e]">
            Salle {roomCode}
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Les participants peuvent rejoindre la séance avec ce code.
          </p>
        </div>

        {/* Bloc Code à partager */}
        <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#ece7f8] px-3.5 py-2.5">
          <span className="text-[11px] font-bold tracking-wider text-[#52525b] uppercase">
            Code à partager
          </span>

          <div className="flex items-center gap-2 rounded-xl bg-[#f7b5d1] px-3 py-1.5 text-[#1e1b2e]">
            <span className="text-xs font-extrabold tracking-wider">
              {copied ? "COPIÉ !" : roomCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copier le code"
              className="rounded p-0.5 transition hover:bg-black/10"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleShareCode}
              aria-label="Partager le code"
              className="rounded p-0.5 transition hover:bg-black/10"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Participants : uniquement la personne connectée avec sticker "Moi" */}
        <section className="mt-5">
          <h2 className="text-[11px] font-bold tracking-widest text-[#71717a] uppercase">
            Participants
          </h2>

          <div className="mt-2 rounded-3xl bg-[#7567d8] p-3.5 shadow-2xs">
            <div className="flex w-fit items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-2xs">
              <img
                src="/assets/images/basique.svg"
                alt={displayName}
                className="h-10 w-10 shrink-0 rounded-xl bg-[#f7d9e8] p-1 object-contain"
              />
              <div>
                <p className="text-sm font-bold text-[#1e1b2e]">
                  {displayName}
                </p>
                <span className="mt-1 inline-block rounded-full bg-[#ebe6f5] px-2.5 py-0.5 text-[11px] font-bold text-[#5a4fcf]">
                  Moi
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Paramètres de la salle + bouton Modifier -> /room_settting */}
        <section className="mt-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#52525b]">
              Paramètres de la salle
            </h2>

            <button
              type="button"
              onClick={() => navigate({ to: "/room_setting" })}
              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1e1b2e] transition hover:bg-slate-50"
            >
              <span>Modifier</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="relative mt-2.5 rounded-2xl border border-slate-200/90 bg-white p-4">
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[#1e1b2e]">
                  <Clock className="h-3.5 w-3.5 text-[#52525b]" />
                  <span>Durée</span>
                </div>
                <span className="font-bold text-[#1e1b2e]">5 min</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[#1e1b2e]">
                  <Smile className="h-3.5 w-3.5 text-[#52525b]" />
                  <span>Mood</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#1e1b2e]">Se défouler</span>
                  <span className="h-3.5 w-3.5 rounded-full bg-[#e86238]" />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[#1e1b2e]">
                  <Eye className="h-3.5 w-3.5 text-[#52525b]" />
                  <span>Environnement</span>
                </div>
                <span className="font-bold text-[#1e1b2e]">
                  Mur Table Poteau
                </span>
              </div>
            </div>

            {/* Sticker "Moi" au milieu des paramètres */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="rounded-full border border-[#c7c0f5] bg-[#ebe6f5] px-3 py-1 text-xs font-extrabold text-[#5a4fcf] shadow-xs">
                Moi
              </span>
            </div>
          </div>
        </section>

        {statusMessage && (
          <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-medium text-[#52525b]">
            {statusMessage}
          </p>
        )}

        {/* Boutons d'action en bas */}
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleStartSession}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#e86238] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6542c]"
          >
            <span>Commencer la séance</span>
            <Play className="h-4 w-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={handleLeaveRoom}
            className="flex h-11 w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-[#1e1b2e] transition hover:bg-slate-50"
          >
            Quitter la salle
          </button>
        </div>
      </div>
    </div>
  )
}