import { Check, RefreshCw, ShoppingBag } from "lucide-react"
import { type ReactNode, useState } from "react"
import type { Avatar } from "@/client"
import { DisabilityEditor } from "@/components/avatar/DisabilityEditor"
import { PaIcon } from "@/components/shared/PaIcon"
import { isValidAvatar, useAvatars } from "@/hooks/useAvatars"

const DEFAULT_AVATAR_ID = "00000000-0000-0000-0000-000000000000"
const primaryButton =
  "rounded-xl bg-[#5a4fcf] px-3 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
const secondaryButton =
  "rounded-xl border border-[#c7c4e8] bg-white px-3 py-2.5 text-xs font-bold text-[#4840a8] disabled:cursor-not-allowed disabled:opacity-50"

function imageSource(avatar: Avatar) {
  const url = avatar.texture_url.trim()
  if (/^data:image\/(svg\+xml|png|jpeg|webp|gif)[;,]/i.test(url)) return url
  // Only actual local image paths or HTTPS URLs, never the seed's example.com placeholders.
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\"))
    return url
  try {
    const parsed = new URL(url)
    if (
      parsed.protocol === "https:" &&
      !/(^|\.)example\.(com|org|net)$/i.test(parsed.hostname)
    )
      return url
  } catch {
    /* seed values are not real image URLs */
  }
  return avatar.id === DEFAULT_AVATAR_ID
    ? "/assets/images/basique.svg"
    : undefined
}

function AvatarImage({
  avatar,
  large = false,
}: {
  avatar: Avatar
  large?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const src = imageSource(avatar)
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-[#f4f4f5] ${large ? "h-36 w-36" : "h-20 w-20"}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={avatar.name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain p-2"
        />
      ) : (
        <span className="px-2 text-center text-xs text-[#71717a]">
          Visuel à venir
        </span>
      )}
    </div>
  )
}

function AvatarRow({
  avatar,
  children,
}: {
  avatar: Avatar
  children: ReactNode
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white p-3">
      <AvatarImage key={avatar.texture_url} avatar={avatar} />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-bold">{avatar.name}</p>
        {avatar.description && (
          <p className="mt-1 break-words text-xs text-[#52525b]">
            {avatar.description}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </li>
  )
}

export function AvatarPage({
  userId,
  currentAvatarId,
}: {
  userId: string | undefined
  currentAvatarId: string | undefined
}) {
  const {
    catalog,
    inventory,
    coins,
    busy,
    error,
    message,
    refresh,
    purchase,
    equip,
  } = useAvatars(userId)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const owned = (inventory.data ?? []).filter(isValidAvatar)
  const validCatalog = (catalog.data ?? []).filter(isValidAvatar)
  const invalidData =
    owned.length !== (inventory.data?.length ?? 0) ||
    validCatalog.length !== (catalog.data?.length ?? 0)
  const ownedIds = new Set(owned.map((avatar) => avatar.id))
  const available = validCatalog
    .filter((avatar) => !ownedIds.has(avatar.id))
    .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, "fr"))
  const equipped =
    owned.find((avatar) => avatar.id === currentAvatarId) ??
    validCatalog.find((avatar) => avatar.id === currentAvatarId)
  const balance = coins.data?.action_points
  const loading = catalog.isFetching || inventory.isFetching || coins.isFetching
  const failed = catalog.isError || inventory.isError || coins.isError
  const ready =
    !!currentAvatarId &&
    catalog.isSuccess &&
    inventory.isSuccess &&
    coins.isSuccess &&
    !loading
  const controlsDisabled = busy || loading || failed || invalidData || !ready
  const ownedSorted = [...owned].sort(
    (a, b) =>
      Number(b.id === currentAvatarId) - Number(a.id === currentAvatarId) ||
      a.name.localeCompare(b.name, "fr"),
  )

  return (
    <div
      data-testid="sessio-avatar"
      data-ready={ready}
      className="flex min-h-full w-full justify-center bg-[#f4f4f5] px-4 pt-6 pb-6 text-[#1e1b2e]"
    >
      <div className="flex w-full max-w-sm flex-col gap-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Avatar</h1>
            <p className="mt-1 text-sm text-[#52525b]">
              Personnalise ton compagnon avec tes points actifs.
            </p>
          </div>
          <button
            type="button"
            aria-label="Actualiser les avatars et le solde"
            disabled={!userId || busy || loading}
            onClick={() => void refresh()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ece7f8] text-[#5a4fcf] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-5 w-5 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
            />
          </button>
        </header>
        {failed && (
          <p
            role="status"
            className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900"
          >
            Certaines données sont indisponibles. Tes dernières données restent
            affichées. Actualise avant d'acheter ou d'équiper un avatar.
          </p>
        )}
        {invalidData && (
          <p
            role="alert"
            className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900"
          >
            Des avatars ont des données incomplètes ou invalides. Les achats et
            changements d'avatar sont temporairement désactivés. Actualise les
            données.
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="rounded-2xl bg-[#ece7f8] p-3 text-sm font-semibold text-[#4840a8]"
          >
            {message}
          </p>
        )}
        <section
          aria-label="Mon avatar"
          className="rounded-3xl bg-[#ece7f8] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#4840a8]">Mon avatar</h2>

            <div className="flex items-center gap-1.5 rounded-full bg-[#f7b5d1] px-3 py-2 text-sm font-extrabold tabular-nums text-[#1e1b2e]">
              <span className="sr-only">Solde de points actifs :</span>
              <PaIcon />
              {balance === undefined ? "— PA" : `${balance} PA`}
            </div>
          </div>
          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            {equipped ? (
              <>
                <AvatarImage
                  key={`${equipped.id}:${equipped.texture_url}`}
                  avatar={equipped}
                  large
                />
                <p className="text-lg font-extrabold">{equipped.name}</p>
                <span className="flex items-center gap-1 text-xs font-bold text-[#4840a8]">
                  <Check className="h-4 w-4" /> Équipé
                </span>
              </>
            ) : (
              <p className="py-8 text-sm text-[#52525b]">
                {loading || !userId
                  ? "Chargement de ton avatar…"
                  : "Avatar équipé indisponible."}
              </p>
            )}
          </div>
          <DisabilityEditor userId={userId} />
        </section>
        <section aria-label="Mon inventaire">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#52525b]">
            Mon inventaire {inventory.data && `· ${owned.length}`}
          </h2>
          {!inventory.data ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#52525b]">
              {inventory.isError
                ? "Inventaire indisponible."
                : "Chargement de l'inventaire…"}
            </p>
          ) : owned.length === 0 ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#52525b]">
              Aucun avatar dans ton inventaire.
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {ownedSorted.map((avatar) => (
                <AvatarRow key={avatar.id} avatar={avatar}>
                  {avatar.id === currentAvatarId ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#4840a8]">
                      <Check className="h-4 w-4" /> Équipé
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={controlsDisabled}
                      onClick={() => {
                        setConfirmId(null)
                        void equip(avatar)
                      }}
                      className={primaryButton}
                    >
                      Équiper
                    </button>
                  )}
                </AvatarRow>
              ))}
            </ul>
          )}
        </section>
        <section aria-label="Boutique">
          <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#52525b]">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" /> Boutique
          </h2>
          {!catalog.data || !inventory.data ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#52525b]">
              {failed ? "Boutique indisponible." : "Chargement de la boutique…"}
            </p>
          ) : available.length === 0 ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#52525b]">
              Tu possèdes tous les avatars du catalogue.
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {available.map((avatar) => {
                const affordable =
                  balance !== undefined &&
                  avatar.price >= 0 &&
                  balance >= avatar.price
                return (
                  <AvatarRow key={avatar.id} avatar={avatar}>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ece7f8] px-2 py-1 text-xs font-bold tabular-nums text-[#4840a8]">
                      {avatar.price === 0 ? (
                        "Gratuit"
                      ) : (
                        <>
                          <PaIcon className="h-3.5 w-3.5" />
                          {avatar.price} PA
                        </>
                      )}
                    </span>
                    {confirmId === avatar.id ? (
                      <div className="w-full rounded-xl bg-[#f4f4f5] p-2.5">
                        <p className="text-xs font-medium">
                          {avatar.price === 0
                            ? "Débloquer cet avatar ?"
                            : `Confirmer l'achat pour ${avatar.price} PA ?`}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={controlsDisabled || !affordable}
                            className={primaryButton}
                            onClick={async () => {
                              if (await purchase(avatar)) setConfirmId(null)
                            }}
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            className={secondaryButton}
                            onClick={() => setConfirmId(null)}
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={controlsDisabled || !affordable}
                        className={primaryButton}
                        onClick={() => setConfirmId(avatar.id)}
                      >
                        {avatar.price === 0 ? "Débloquer" : "Acheter"}
                      </button>
                    )}
                    {balance !== undefined && avatar.price > balance && (
                      <span className="w-full text-xs text-[#52525b]">
                        Il te manque {avatar.price - balance} PA.
                      </span>
                    )}
                  </AvatarRow>
                )
              })}
            </ul>
          )}
        </section>
        <p className="text-xs leading-relaxed text-[#52525b]">
          Les avatars du catalogue sont achetés avec les PA gagnés pendant tes
          pauses. Un avatar débloqué reste dans ton inventaire.
        </p>
      </div>
    </div>
  )
}
