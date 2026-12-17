import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import {
  ArrowRight,
  ChevronRight,
  Home,
  Play,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react"
import { useRef, useState } from "react"

export const Route = createFileRoute("/active_pause")({
  component: ActivePausePage,
})

export function ActivePausePage() {
  const navigate = useNavigate()
  const [code, setCode] = useState<string[]>(["", "", "", "", ""])
  const [isJoining, setIsJoining] = useState<boolean>(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])

  const handleCodeChange = (index: number, value: string) => {
    setJoinError(null)
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, "")
    const nextCode = [...code]
    nextCode[index] = cleaned.slice(-1)
    setCode(nextCode)

    if (cleaned && index < 4) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    setJoinError(null)
    const roomCode = code.join("").trim().toUpperCase()

    if (roomCode.length < 5) {
      setJoinError("Entre un code à 5 caractères.")
      return
    }

    setIsJoining(true)
    try {
      const token = localStorage.getItem("access_token")
      const response = await fetch("/api/v1/rooms/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        // Adapte la clé (`code` ou `room_code`) selon le schéma Pydantic de ton backend
        body: JSON.stringify({ code: roomCode }),
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => null)
        throw new Error(errData?.detail || "Impossible de rejoindre la salle.")
      }

      const roomData = await response.json().catch(() => ({}))
    
      console.log("Salle rejointe :", roomData)
    } catch (err) {
      setJoinError(
        err instanceof Error
          ? err.message
          : "Erreur lors de la connexion à la salle.",
      )
    } finally {
      setIsJoining(false)
    }
  }

  return (
    <div className="flex min-h-svh w-full justify-center bg-[#f4f4f5] px-4 pt-12 pb-28">
      <div className="flex w-full max-w-sm flex-col">
        {/* Titre principal */}
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#1e1b2e]">
          Démarrez
          <br />
          votre pause active
        </h1>

        {/* Bouton Sessio en solo -> page session en solo */}
        <button
          type="button"
          onClick={() => navigate({ to: "/solo_session" })}
          className="mt-10 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#e86238] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6542c]"
        >
          <span>Sessio en solo</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        {/* Bloc Sessio en groupe */}
        <section className="mt-6 rounded-3xl bg-[#e86238] p-3 shadow-sm">
          <h2 className="py-2 text-center text-sm font-bold text-white">
            Sessio en groupe
          </h2>

          {/* Carte Créer une salle -> page créer une salle */}
          <Link
            to="/create_room"
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white p-3.5 text-left transition hover:bg-[#faf9ff]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dcd7f2] text-[#1e1b2e]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1e1b2e]">
                  Créer une salle
                </p>
                <p className="text-xs text-[#52525b]">
                  Préparer une séance à plusieurs
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#71717a]" />
          </Link>

          {/* Carte Rejoindre une salle */}
          <form
            onSubmit={handleJoinRoom}
            className="mt-2.5 flex flex-col items-center rounded-2xl bg-white px-4 py-5"
          >
            <div className="flex items-center gap-2">
              {code.map((char, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputsRef.current[index] = el
                  }}
                  type="text"
                  inputMode="text"
                  maxLength={1}
                  value={char}
                  placeholder="X"
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  aria-label={`Caractère ${index + 1} du code de salle`}
                  className="h-9 w-7 border-b-2 border-[#a19bb5] bg-transparent text-center text-base font-bold uppercase text-[#1e1b2e] placeholder:text-[#8b85a1] focus:border-[#e86238] focus:outline-none"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isJoining}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#f7b5d1] px-4 text-sm font-bold text-[#1e1b2e] transition hover:bg-[#f29ec2] disabled:opacity-60"
            >
              <span>
                {isJoining ? "Connexion en cours..." : "Rejoindre une salle"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            {joinError && (
              <p className="mt-2 text-center text-xs font-semibold text-red-600">
                {joinError}
              </p>
            )}

            <p className="mt-3 text-center text-xs text-[#52525b]">
              Accéder à une salle par son code.
            </p>
          </form>
        </section>
      </div>

      {/* Barre de navigation inférieure */}
      <nav
        aria-label="Navigation principale"
        className="fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200/80 bg-[#f1edf7] px-3 py-2 shadow-md"
      >
        <Link
          to="/statistics"
          aria-label="Statistiques"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1e1b2e] transition hover:bg-white/60 hover:text-[#5a4fcf]"
        >
          <TrendingUp className="h-5 w-5" />
        </Link>

        <Link
          to="/avatar"
          aria-label="Avatar"
          className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/60"
        >
          <img
            src="/assets/images/basique.svg"
            alt="Avatar"
            className="h-7 w-7 object-contain"
          />
        </Link>

        <Link
          to="/home"
          aria-label="Accueil"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1e1b2e] transition hover:bg-white/60"
        >
          <Home className="h-5 w-5" />
        </Link>

        <Link
          to="/active_pause"
          aria-label="Pause active"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#8c84d8] bg-[#e6e1f5] text-[#1e1b2e]"
        >
          <Play className="h-5 w-5 fill-current" />
        </Link>

        <Link
          to="/settings"
          aria-label="Paramètres"
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1e1b2e] transition hover:bg-white/60"
        >
          <Settings className="h-5 w-5" />
        </Link>
      </nav>
    </div>
  )
}