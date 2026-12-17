import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  ArrowLeft,
  ArrowRight,
  Pencil,
  Plus,
  ScanLine,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react"
import { useRef, useState } from "react"

export const Route = createFileRoute("/solo_session")({
  component: SoloSessionPage,
})

type ObjectiveType = "Se défouler" | "Détente" | "Concentration"
type PostureType = "Debout" | "Assis"

interface EnvironmentItem {
  id: string
  label: string
}

const OBJECTIVES: {
  label: ObjectiveType
  activeClass: string
  borderClass: string
  textClass: string
}[] = [
  {
    label: "Se défouler",
    activeClass: "bg-[#fbe4da] ring-2 ring-[#e86238]",
    borderClass: "border-[#f3b69c]",
    textClass: "text-[#e86238]",
  },
  {
    label: "Détente",
    activeClass: "bg-[#fce7f3] ring-2 ring-[#ec4899]",
    borderClass: "border-[#f5c2dc]",
    textClass: "text-[#db2777]",
  },
  {
    label: "Concentration",
    activeClass: "bg-[#ebe7fa] ring-2 ring-[#6d5dfc]",
    borderClass: "border-[#c7c0f5]",
    textClass: "text-[#5a4fcf]",
  },
]

const SUGGESTED_ENVIRONMENT_ITEMS = [
  "Bureau",
  "Canapé",
  "Tapis",
  "Fenêtre",
  "Lit",
  "Tabouret / Pouf",
  "Escaliers",
]

export function SoloSessionPage() {
  const navigate = useNavigate()

  const [duration, setDuration] = useState<number>(10)
  const [objective, setObjective] = useState<ObjectiveType>("Se défouler")
  const [posture, setPosture] = useState<PostureType>("Debout")

  const [items, setItems] = useState<EnvironmentItem[]>([
    { id: "chair", label: "Chaise" },
    { id: "table", label: "Table" },
    { id: "wall", label: "Mur" },
  ])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState<string>("")

  // Liste de choix pour "Ajouter un élément"
  const [isPickingItem, setIsPickingItem] = useState<boolean>(false)
  const [selectedSuggestions, setSelectedSuggestions] = useState<string[]>([])

  // Caméra / Scan d'environnement
  const scanInputRef = useRef<HTMLInputElement | null>(null)
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null)

  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState<boolean>(false)

  const startEdit = (item: EnvironmentItem) => {
    setEditingId(item.id)
    setEditingValue(item.label)
  }

  const saveEdit = (id: string) => {
    const trimmed = editingValue.trim()
    if (trimmed) {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, label: trimmed } : item)),
      )
    }
    setEditingId(null)
    setEditingValue("")
  }

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const toggleSuggestion = (label: string) => {
    setSelectedSuggestions((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    )
  }

  const handleConfirmSuggestions = () => {
    if (selectedSuggestions.length === 0) {
      setIsPickingItem(false)
      return
    }

    const existingLabels = new Set(items.map((i) => i.label.toLowerCase()))
    const toAdd: EnvironmentItem[] = selectedSuggestions
      .filter((label) => !existingLabels.has(label.toLowerCase()))
      .map((label, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        label,
      }))

    if (toAdd.length > 0) {
      setItems((prev) => [...prev, ...toAdd])
    }

    setSelectedSuggestions([])
    setIsPickingItem(false)
  }

  const handleScanClick = () => {
    scanInputRef.current?.click()
  }

  const handleScanCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setScanPreviewUrl(url)
    setStatusMessage("Photo capturée pour l'environnement.")
  }

  const handlePresets = () => {
    setDuration(10)
    setObjective("Détente")
    setPosture("Assis")
    setStatusMessage("Préréglage rapide appliqué (10 min · Détente · Assis).")
  }

  const handleLaunch = async () => {
    setIsStarting(true)
    setStatusMessage(null)

    const payload = {
      duration_minutes: duration,
      objective,
      environment: items.map((i) => i.label),
      posture,
    }

    try {
      const token = localStorage.getItem("access_token")
      const response = await fetch("/api/v1/rooms/me/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => null)
        throw new Error(errData?.detail || "Impossible de démarrer la séance.")
      }

      const sessionData = await response.json().catch(() => ({}))
      console.log("Session solo démarrée :", sessionData)
      setStatusMessage(
        `Séance lancée : ${duration} min · ${objective} · ${posture}`,
      )
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Erreur lors du lancement de la séance.",
      )
    } finally {
      setIsStarting(false)
    }
  }

  return (
    <div className="flex min-h-svh w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-10">
      <div className="flex w-full max-w-sm flex-col">
        {/* Barre supérieure : retour + badge PRÉPARATION */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate({ to: "/active_pause" })}
            aria-label="Retour"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ebe6f5] text-[#1e1b2e] transition hover:bg-[#ded7ee]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <span className="rounded-full bg-[#ebe6f5] px-3 py-1 text-[11px] font-bold tracking-wider text-[#5a4fcf] uppercase">
            Préparation
          </span>
        </div>

        {/* En-tête 01 / CONFIGURATION */}
        <div className="mt-6">
          <p className="text-[11px] font-bold tracking-widest text-[#71717a] uppercase">
            01 / Configuration
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#1e1b2e]">
            Pause active
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Prépare ta séance à ton rythme.
          </p>
        </div>

        {/* Carte Durée */}
        <section className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <label
              htmlFor="duration-range"
              className="text-xs font-semibold text-[#52525b]"
            >
              Durée
            </label>
            <span className="text-xs font-bold text-[#1e1b2e]">
              {duration} min
            </span>
          </div>
          <input
            id="duration-range"
            type="range"
            min={5}
            max={30}
            step={5}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="mt-3 h-1.5 w-full cursor-pointer accent-[#8c84d8]"
          />
        </section>

        {/* Carte Objectif */}
        <section className="mt-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <h2 className="text-xs font-semibold text-[#52525b]">Objectif</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {OBJECTIVES.map((obj) => {
              const isSelected = objective === obj.label
              return (
                <button
                  key={obj.label}
                  type="button"
                  onClick={() => setObjective(obj.label)}
                  className={`rounded-xl border px-2 py-2.5 text-center text-xs font-bold transition ${obj.borderClass} ${obj.textClass} ${
                    isSelected
                      ? obj.activeClass
                      : "bg-white opacity-90 hover:opacity-100"
                  }`}
                >
                  {obj.label}
                </button>
              )
            })}
          </div>
        </section>

        {/* Carte Environnement */}
        <section className="mt-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <input
            ref={scanInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleScanCapture}
            className="hidden"
          />

          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1e1b2e]">
              Environnement
            </h2>
            <button
              type="button"
              onClick={handleScanClick}
              className="flex items-center gap-1.5 rounded-xl bg-[#ebe6f5] px-3 py-1.5 text-xs font-bold text-[#1e1b2e] transition hover:bg-[#dfd8f0]"
            >
              <ScanLine className="h-3.5 w-3.5 text-[#5a4fcf]" />
              <span>Scan</span>
            </button>
          </div>

          {scanPreviewUrl && (
            <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200">
              <img
                src={scanPreviewUrl}
                alt="Scan de l'environnement"
                className="h-32 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setScanPreviewUrl(null)}
                aria-label="Fermer l'aperçu du scan"
                className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <ul className="mt-3 divide-y divide-slate-100">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                {editingId === item.id ? (
                  <input
                    type="text"
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={() => saveEdit(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveEdit(item.id)
                      if (e.key === "Escape") setEditingId(null)
                    }}
                    autoFocus
                    className="h-8 flex-1 rounded-lg border border-[#8c84d8] px-2 text-sm font-semibold text-[#1e1b2e] focus:outline-none"
                  />
                ) : (
                  <span className="text-sm font-semibold text-[#1e1b2e]">
                    {item.label}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Modifier ${item.label}`}
                    className="rounded-lg p-1.5 text-[#52525b] transition hover:bg-slate-100 hover:text-[#1e1b2e]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(item.id)}
                    aria-label={`Supprimer ${item.label}`}
                    className="rounded-lg p-1.5 text-[#52525b] transition hover:bg-slate-100 hover:text-[#1e1b2e]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {isPickingItem ? (
            <div className="mt-3 rounded-xl border border-slate-200 bg-[#faf9ff] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1e1b2e]">
                  Choisis un ou plusieurs éléments :
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsPickingItem(false)
                    setSelectedSuggestions([])
                  }}
                  aria-label="Fermer la liste"
                  className="text-slate-500 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {SUGGESTED_ENVIRONMENT_ITEMS.map((label) => {
                  const isChecked = selectedSuggestions.includes(label)
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleSuggestion(label)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        isChecked
                          ? "border-[#5a4fcf] bg-[#5a4fcf] text-white"
                          : "border-slate-300 bg-white text-[#1e1b2e] hover:bg-slate-100"
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsPickingItem(false)
                    setSelectedSuggestions([])
                  }}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#52525b] hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSuggestions}
                  className="rounded-xl bg-[#5a4fcf] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#4a3fc0]"
                >
                  Ajouter ({selectedSuggestions.length})
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsPickingItem(true)}
              className="mt-2 flex items-center gap-2 pt-1 text-xs font-bold text-[#1e1b2e] transition hover:text-[#5a4fcf]"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un élément</span>
            </button>
          )}
        </section>

        {/* Adaptation des mouvements */}
        <section className="mt-5">
          <h2 className="text-[11px] font-bold tracking-widest text-[#71717a] uppercase">
            Adaptation des mouvements
          </h2>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPosture("Debout")}
              className={`h-11 rounded-xl text-sm font-bold transition ${
                posture === "Debout"
                  ? "bg-[#7567d8] text-white shadow-2xs"
                  : "bg-[#ebe7f5] text-[#1e1b2e] hover:bg-[#e1dbf0]"
              }`}
            >
              Debout
            </button>
            <button
              type="button"
              onClick={() => setPosture("Assis")}
              className={`h-11 rounded-xl text-sm font-bold transition ${
                posture === "Assis"
                  ? "bg-[#7567d8] text-white shadow-2xs"
                  : "bg-[#ebe7f5] text-[#1e1b2e] hover:bg-[#e1dbf0]"
              }`}
            >
              Assis
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate({ to: "/avatar" })}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-bold text-[#1e1b2e] transition hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un handicap</span>
            </button>

            <button
              type="button"
              onClick={handlePresets}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-bold text-[#1e1b2e] transition hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Préréglages</span>
            </button>
          </div>
        </section>

        {statusMessage && (
          <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-medium text-[#52525b]">
            {statusMessage}
          </p>
        )}

        {/* Bouton Lancer en bas à droite -> POST /rooms/me/start */}
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            disabled={isStarting}
            onClick={handleLaunch}
            className="flex h-11 items-center gap-2 rounded-2xl bg-[#e86238] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6542c] disabled:opacity-60"
          >
            <span>{isStarting ? "Lancement..." : "Lancer"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}