import { ArrowLeft, Camera, ChevronRight } from "lucide-react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import type { SessioUserPublic } from "@/client"
import { CalendarExport } from "@/components/settings/CalendarExport"
import { NotificationPreferences } from "@/components/settings/NotificationPreferences"
import { PoliciesPanel } from "@/components/settings/ServerInformation"
import {
  readDefaultDuration,
  saveDefaultDuration,
  useSettings,
} from "@/hooks/useSettings"

const card = "overflow-hidden rounded-2xl border border-slate-200/80 bg-white"
const field =
  "mt-2 block w-full min-w-0 rounded-xl border border-slate-300 bg-white p-3 text-sm text-[#1e1b2e]"
const primary =
  "w-full rounded-xl bg-[#5a4fcf] p-3 text-sm font-bold text-white disabled:opacity-50"
const secondary =
  "w-full rounded-xl border border-[#8c84d8] bg-white p-3 text-sm font-bold text-[#4840a8] disabled:opacity-50"

type Panel =
  | "main"
  | "account"
  | "security"
  | "delete"
  | "preferences"
  | "notifications"
  | "calendar"
  | "feedback"
  | "policies"
const titles: Record<Panel, string> = {
  main: "Paramètres",
  account: "Modifier mon compte",
  security: "Mot de passe et sécurité",
  delete: "Supprimer mon compte",
  preferences: "Mes préférences",
  notifications: "Notifications",
  calendar: "Mon calendrier",
  feedback: "Feedback",
  policies: "Termes et politiques",
}

type SettingsActions = ReturnType<typeof useSettings>

function MenuRow({
  children,
  onClick,
  disabled = false,
  hint,
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  hint?: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#1e1b2e] transition hover:bg-[#faf9ff] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span>
        {children}
        {hint && (
          <span className="mt-1 block text-xs font-normal text-[#52525b]">
            {hint}
          </span>
        )}
      </span>
      <ChevronRight
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-[#71717a]"
      />
    </button>
  )
}
const Divider = () => <div className="mx-4 h-px bg-slate-100" />

function ProfileForm({
  user,
  actions,
}: {
  user: SessioUserPublic
  actions: SettingsActions
}) {
  const [name, setName] = useState(user.full_name ?? "")
  const [email, setEmail] = useState(user.email)
  const dirty =
    name.trim() !== (user.full_name ?? "") || email.trim() !== user.email
  return (
    <form
      className={`${card} space-y-4 p-4`}
      onSubmit={(e) => {
        e.preventDefault()
        if (dirty) void actions.updateProfile(name, email)
      }}
    >
      <fieldset disabled={actions.busy} className="space-y-4">
        <label className="block text-sm font-semibold">
          Nom affiché
          <input
            autoComplete="name"
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={field}
          />
        </label>
        <p className="text-xs text-[#52525b]">
          30 caractères maximum. Ce nom peut être visible par les autres
          participants.
        </p>
        <label className="block text-sm font-semibold">
          Adresse e-mail
          <input
            required
            type="email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />
        </label>
        <p className="text-xs text-[#52525b]">
          Cette adresse sera utilisée pour tes prochaines connexions.
        </p>
        <button
          type="submit"
          disabled={!dirty || actions.busy}
          className={primary}
        >
          {actions.busy ? "Enregistrement…" : "Enregistrer"}
        </button>
      </fieldset>
    </form>
  )
}

function PasswordForm({ actions }: { actions: SettingsActions }) {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [show, setShow] = useState(false)
  const mismatch = confirm.length > 0 && confirm !== next
  const valid =
    current.length >= 8 &&
    next.length >= 8 &&
    next !== current &&
    next === confirm
  const type = show ? "text" : "password"
  return (
    <form
      className={`${card} space-y-4 p-4`}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!valid) return
        if (await actions.updatePassword(current, next)) {
          setCurrent("")
          setNext("")
          setConfirm("")
          setShow(false)
        }
      }}
    >
      <fieldset disabled={actions.busy} className="space-y-4">
        <label className="block text-sm font-semibold">
          Mot de passe actuel
          <input
            type={type}
            required
            autoComplete="current-password"
            minLength={8}
            maxLength={128}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className={field}
          />
        </label>
        <label className="block text-sm font-semibold">
          Nouveau mot de passe
          <input
            type={type}
            required
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className={field}
          />
        </label>
        <label className="block text-sm font-semibold">
          Confirmer le nouveau mot de passe
          <input
            type={type}
            required
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={field}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
            className="accent-[#5a4fcf]"
          />{" "}
          Afficher les mots de passe
        </label>
        {mismatch && (
          <p role="alert" className="text-xs text-red-700">
            Les mots de passe ne correspondent pas.
          </p>
        )}
        {next.length > 0 && next === current && (
          <p className="text-xs text-red-700">
            Choisis un mot de passe différent.
          </p>
        )}
        <p className="text-xs text-[#52525b]">
          Entre 8 et 128 caractères. Le changement de mot de passe ne révoque
          pas encore les jetons de session déjà délivrés.
        </p>
        <button
          type="submit"
          disabled={!valid || actions.busy}
          className={primary}
        >
          {actions.busy ? "Modification…" : "Modifier le mot de passe"}
        </button>
      </fieldset>
    </form>
  )
}

function DeleteForm({
  actions,
  isAdmin,
}: {
  actions: SettingsActions
  isAdmin: boolean
}) {
  const [confirmation, setConfirmation] = useState("")
  return (
    <form
      className="space-y-4 rounded-2xl border border-red-200 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!isAdmin && confirmation === "SUPPRIMER")
          void actions.deleteAccount()
      }}
    >
      <p className="text-sm font-bold text-red-800">
        Cette action est irréversible.
      </p>
      <p className="text-sm">
        Ton compte, tes PA, tes avatars, tes badges et tes données personnelles
        associées seront supprimés de la base active, conformément aux règles du
        serveur.
      </p>
      {isAdmin ? (
        <p className="text-sm text-red-800">
          Les comptes administrateurs ne peuvent pas se supprimer eux-mêmes.
        </p>
      ) : (
        <>
          <label className="block text-sm font-semibold">
            Écris SUPPRIMER pour confirmer
            <input
              required
              autoComplete="off"
              value={confirmation}
              disabled={actions.busy}
              onChange={(e) => setConfirmation(e.target.value)}
              className={field}
            />
          </label>
          <button
            type="submit"
            disabled={actions.busy || confirmation !== "SUPPRIMER"}
            className="w-full rounded-xl bg-red-700 p-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {actions.busy ? "Suppression…" : "Supprimer définitivement"}
          </button>
        </>
      )}
    </form>
  )
}

function FeedbackForm({ actions }: { actions: SettingsActions }) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  return (
    <form
      className={`${card} space-y-4 p-4`}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!name.trim()) return
        if (await actions.sendFeedback(name, description)) {
          setName("")
          setDescription("")
        }
      }}
    >
      <fieldset disabled={actions.busy} className="space-y-4">
        <p className="text-sm text-[#52525b]">
          Une idée ou un problème ? Transmets ton retour à l'équipe. N'inclus
          pas d'information médicale, personnelle ou confidentielle.
        </p>
        <label className="block text-sm font-semibold">
          Sujet ({name.length}/30)
          <input
            required
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={field}
          />
        </label>
        <label className="block text-sm font-semibold">
          Description ({description.length}/200)
          <textarea
            rows={5}
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`${field} resize-y`}
          />
        </label>
        <button
          type="submit"
          disabled={actions.busy || !name.trim()}
          className={primary}
        >
          {actions.busy ? "Envoi…" : "Envoyer mon retour"}
        </button>
      </fieldset>
    </form>
  )
}

function PreferencesForm({ userId }: { userId: string }) {
  const [duration, setDuration] = useState(readDefaultDuration(userId))
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  return (
    <form
      className={`${card} space-y-4 p-4`}
      onSubmit={(e) => {
        e.preventDefault()
        setNotice("")
        setError("")
        try {
          saveDefaultDuration(userId, duration)
          setNotice("Préférence enregistrée.")
        } catch {
          setError("Impossible d'enregistrer la préférence sur cet appareil.")
        }
      }}
    >
      <label className="block text-sm font-semibold">
        Durée par défaut : {duration} min
        <input
          type="range"
          min={1}
          max={30}
          step={1}
          value={duration}
          onChange={(e) => {
            setDuration(Number(e.target.value))
            setNotice("")
          }}
          className="mt-3 block w-full accent-[#5a4fcf]"
        />
      </label>
      <p className="text-xs text-[#52525b]">
        Utilisée à la création des prochaines séances solo ou collectives. Tu
        pourras toujours modifier la durée avant de commencer. Ce réglage est
        conservé sur cet appareil uniquement.
      </p>
      <button type="submit" className={primary}>
        Enregistrer
      </button>
      {notice && (
        <p role="status" className="text-sm text-[#4840a8]">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  )
}

export function SettingsPage({
  user,
  active,
  onHome,
  onLogout,
}: {
  user: SessioUserPublic | null | undefined
  active: boolean
  onHome: () => void
  onLogout: () => void
}) {
  const [panel, setPanel] = useState<Panel>("main")
  const actions = useSettings(user?.id, onLogout)
  const titleRef = useRef<HTMLHeadingElement>(null)
  // Closing a secondary panel on tab exit clears passwords/forms and avoids fetches when switching back.
  useEffect(() => {
    if (!active) setPanel("main")
  }, [active])
  const open = (next: Panel) => {
    if (!actions.busy) {
      actions.clear()
      setPanel(next)
      requestAnimationFrame(() => {
        titleRef.current?.focus({ preventScroll: true })
        titleRef.current?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        })
      })
    }
  }
  const shown = active ? panel : "main"
  const back = () => {
    if (shown === "main") onHome()
    else open(shown === "delete" ? "security" : "main")
  }
  return (
    <div className="flex min-h-full w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-6 text-[#1e1b2e]">
      <div className="flex w-full max-w-sm flex-col">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            disabled={actions.busy}
            aria-label="Retour"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ebe6f5] text-[#1e1b2e] transition hover:bg-[#ded7ee] disabled:opacity-50"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="rounded-full bg-[#ebe6f5] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5a4fcf]">
            Profil
          </span>
        </div>
        <div className="mt-6">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="text-3xl font-extrabold tracking-tight outline-none"
          >
            {titles[shown]}
          </h1>
          {shown === "main" && (
            <p className="mt-1 text-sm text-[#52525b]">
              Gère ton compte et tes préférences.
            </p>
          )}
        </div>
        <div className="mt-5 space-y-4">
          {actions.error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
            >
              {actions.error}
            </p>
          )}
          {actions.message && (
            <p
              role="status"
              className="rounded-xl bg-[#ece7f8] p-3 text-sm text-[#4840a8]"
            >
              {actions.message}
            </p>
          )}
          {shown === "main" ? (
            <>
              <div className={`${card} flex items-center gap-3.5 p-3.5`}>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ebe6f5] text-[#5a4fcf]">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold">
                    {user?.full_name || user?.email || "Mon profil"}
                  </p>
                  <p className="break-all text-xs text-[#52525b]">
                    {user?.full_name ? user.email : "Compte Sessio"}
                  </p>
                  <p className="mt-1 text-xs text-[#71717a]">
                    Photo de profil : à venir
                  </p>
                </div>
              </div>
              <section aria-label="Compte" className={card}>
                <MenuRow
                  disabled={!user || actions.busy}
                  onClick={() => open("account")}
                >
                  Modifier mon compte
                </MenuRow>
                <Divider />
                <MenuRow
                  disabled={!user || actions.busy}
                  onClick={() => open("security")}
                >
                  Mot de passe et sécurité
                </MenuRow>
                <Divider />
                <MenuRow
                  disabled
                  hint="Connexion à des comptes externes non disponible"
                >
                  Comptes synchronisés
                </MenuRow>
              </section>
              <section aria-label="Préférences et calendrier" className={card}>
                <MenuRow
                  disabled={!user || actions.busy}
                  onClick={() => open("preferences")}
                >
                  Mes préférences
                </MenuRow>
                <Divider />
                <MenuRow
                  disabled={!user || actions.busy}
                  onClick={() => open("notifications")}
                  hint="Push, rappels et e-mails"
                >
                  Notifications
                </MenuRow>
                <Divider />
                <MenuRow
                  disabled={!user || actions.busy}
                  onClick={() => open("calendar")}
                  hint="Importer un calendrier au format .ics"
                >
                  Lier mon calendrier
                </MenuRow>
              </section>
              <section aria-label="Support" className={card}>
                <MenuRow
                  disabled={!user || actions.busy}
                  onClick={() => open("feedback")}
                >
                  Feedback
                </MenuRow>
                <Divider />
                <MenuRow
                  disabled={actions.busy}
                  onClick={() => open("policies")}
                >
                  Termes et politiques
                </MenuRow>
              </section>
              <button
                type="button"
                disabled={actions.busy}
                onClick={onLogout}
                className="mt-2 flex h-12 w-full items-center justify-center rounded-2xl border border-[#8c84d8] bg-transparent text-sm font-bold text-[#4840a8] transition hover:bg-[#eceaf8] disabled:opacity-50"
              >
                Se déconnecter
              </button>
            </>
          ) : shown === "policies" ? (
            <PoliciesPanel />
          ) : !user ? (
            <p role="status" className="text-sm">
              Profil indisponible. Reviens en arrière et réessaie.
            </p>
          ) : (
            <>
              {shown === "account" && (
                <ProfileForm user={user} actions={actions} />
              )}
              {shown === "security" && (
                <>
                  <PasswordForm actions={actions} />
                  <button
                    type="button"
                    disabled={actions.busy}
                    onClick={() => open("delete")}
                    className="w-full rounded-xl border border-red-200 bg-white p-3 text-sm font-bold text-red-800 disabled:opacity-50"
                  >
                    Supprimer mon compte
                  </button>
                </>
              )}
              {shown === "delete" && (
                <DeleteForm
                  actions={actions}
                  isAdmin={user.is_superuser === true}
                />
              )}
              {shown === "preferences" && <PreferencesForm userId={user.id} />}
              {shown === "notifications" && (
                <NotificationPreferences userId={user.id} />
              )}
              {shown === "calendar" && <CalendarExport userId={user.id} />}
              {shown === "feedback" && <FeedbackForm actions={actions} />}
            </>
          )}
          {shown !== "main" && (
            <button
              type="button"
              disabled={actions.busy}
              onClick={back}
              className={secondary}
            >
              Retour
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
