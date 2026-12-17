import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  Home,
  Play,
  Settings,
  TrendingUp,
} from "lucide-react"
import { useRef, useState } from "react"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
})

export function SettingsPage() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)

  const handlePhotoClick = () => {
    fileInputRef.current?.click()
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    setAvatarPreview(previewUrl)
    // TODO: Envoyer `file` vers l'API backend si un endpoint d'upload est prêt
  }

  const handleLogout = () => {
    logout?.()
    navigate({ to: "/welcome" })
  }

  return (
    <div className="flex min-h-svh w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-28">
      <div className="flex w-full max-w-sm flex-col">
        {/* Barre supérieure : retour + badge PROFIL */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate({ to: "/home" })}
            aria-label="Retour"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ebe6f5] text-[#1e1b2e] transition hover:bg-[#ded7ee]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <span className="rounded-full bg-[#ebe6f5] px-3 py-1 text-[11px] font-bold tracking-wider text-[#5a4fcf] uppercase">
            Profil
          </span>
        </div>

        {/* Titre */}
        <div className="mt-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1e1b2e]">
            Paramètres
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Gère ton compte et tes préférences.
          </p>
        </div>

        {/* Carte Photo de profil (appareil photo / galerie) */}
        <div className="mt-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handlePhotoChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={handlePhotoClick}
            className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left transition hover:bg-[#faf9ff]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#ebe6f5] text-[#5a4fcf]">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Aperçu photo de profil"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Camera className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-[#1e1b2e]">
                Photo de profil
              </p>
              <p className="text-xs text-[#52525b]">
                Toucher pour prendre ou ajouter une photo
              </p>
            </div>
          </button>
        </div>

        {/* Groupe 1 : Compte */}
        <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <Link
            to="/modifier_compte"
            className="flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Modifier mon compte</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </Link>

          <div className="mx-4 h-px bg-slate-100" />

          <button
            type="button"
            onClick={() => navigate({ to: "/recover-password" })}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Mot de passe et sécurité</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </button>

          <div className="mx-4 h-px bg-slate-100" />

          <button
            type="button"
            onClick={() => console.log("Comptes synchronisés")}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Comptes synchronisés</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </button>
        </section>

        {/* Groupe 2 : Notifications & Calendrier */}
        <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <Link
            to="/notifications"
            className="flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Paramètres des notifications</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </Link>

          <div className="mx-4 h-px bg-slate-100" />

          <Link
            to="/calendrier"
            className="flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Lier mon calendrier</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </Link>
        </section>

        {/* Groupe 3 : Support */}
        <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <button
            type="button"
            onClick={() => console.log("Feedback")}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Feedback</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </button>

          <div className="mx-4 h-px bg-slate-100" />

          <button
            type="button"
            onClick={() => console.log("Termes et politiques")}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff]"
          >
            <span>Termes et politiques</span>
            <ChevronRight className="h-4 w-4 text-[#71717a]" />
          </button>
        </section>

        {/* Bouton Se déconnecter -> page welcome */}
        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 flex h-12 w-full items-center justify-center rounded-2xl border border-[#8c84d8] bg-transparent text-sm font-bold text-[#4840a8] transition hover:bg-[#eceaf8]"
        >
          Se déconnecter
        </button>
      </div>

      {/* Barre de navigation inférieure : Statistiques, Avatar, Accueil, Pause active, Paramètres */}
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
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1e1b2e] transition hover:bg-white/60"
        >
          <Play className="h-5 w-5 fill-current" />
        </Link>

        <Link
          to="/settings"
          aria-label="Paramètres"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#8c84d8] bg-[#e6e1f5] text-[#1e1b2e]"
        >
          <Settings className="h-5 w-5" />
        </Link>
      </nav>
    </div>
  )
}