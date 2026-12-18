import { Check, Lock, RefreshCw } from "lucide-react"
import { useState } from "react"
import type { Avatar } from "@/client"
import { AnimatedAvatar } from "@/components/avatar/AnimatedAvatar"
import { AvatarPortrait } from "@/components/avatar/AvatarPortrait"
import { DisabilityEditor } from "@/components/avatar/DisabilityEditor"
import { PaIcon } from "@/components/shared/PaIcon"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { isValidAvatar, useAvatars } from "@/hooks/useAvatars"
import { resolveAvatarTextureUrl } from "@/lib/avatarSprites"
import { MONTEE_DE_GENOUX_ANIMATION } from "@/lib/movementAnimations"

function priceLabel(price: number) {
  return price === 0 ? "Gratuit" : `${price.toLocaleString("fr-FR")} PA`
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
  const equippedTexture = equipped
    ? resolveAvatarTextureUrl(equipped.texture_url)
    : null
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
  const gridAvatars = [...ownedSorted, ...available]
  const selected = confirmId
    ? validCatalog.find((avatar) => avatar.id === confirmId)
    : undefined
  const selectedAffordable =
    !!selected && balance !== undefined && balance >= selected.price
  const missingPoints =
    selected && balance !== undefined && selected.price > balance
      ? selected.price - balance
      : 0

  return (
    <div
      data-testid="sessio-avatar"
      data-ready={ready}
      className="flex min-h-full w-full justify-center bg-[#f4f4f5] px-4 pt-4 pb-6 text-[#1e1b2e]"
    >
      <div className="flex w-full max-w-sm flex-col gap-4">
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label="Actualiser les avatars et le solde"
              disabled={!userId || busy || loading}
              onClick={() => void refresh()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ece7f8] text-[#5a4fcf] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
              />
            </button>
            <div className="flex items-center gap-2 rounded-full bg-[#f7b5d1] px-4 py-2 text-[#1e1b2e]">
              <PaIcon className="h-5 w-5" />
              <div className="leading-tight">
                <span className="block text-sm font-extrabold tabular-nums">
                  {balance === undefined
                    ? "— PA"
                    : `${balance.toLocaleString("fr-FR")} PA`}
                </span>
                <span className="block text-[10px] font-semibold text-[#1e1b2e]/70">
                  Monnaie
                </span>
              </div>
              <span className="sr-only">Solde de points actifs</span>
            </div>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">Mon Avatar</h1>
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
          className="relative min-h-[190px] overflow-hidden rounded-3xl bg-[#8c84d8] p-5 text-white"
        >
          <div className="relative z-10 flex max-w-[64%] flex-col items-start gap-2">
            {equipped ? (
              <>
                <h2 className="break-words text-3xl font-extrabold leading-tight tracking-tight text-white">
                  {equipped.name}
                </h2>
                <p className="flex items-center gap-1 text-sm font-semibold text-white/85">
                  <Check className="h-4 w-4" aria-hidden="true" /> Équipé
                </p>
                <div className="mt-2">
                  <DisabilityEditor userId={userId} />
                </div>
              </>
            ) : (
              <p className="py-6 text-sm text-white/85">
                {loading || !userId
                  ? "Chargement de ton avatar…"
                  : "Avatar équipé indisponible."}
              </p>
            )}
          </div>
          {equipped && equippedTexture && (
            <div className="absolute top-1/2 right-[-18px] h-44 w-44 -translate-y-1/2 overflow-hidden rounded-full border border-[#5a4fcf] bg-white">
              <AnimatedAvatar
                key={`${equipped.id}:${equippedTexture}`}
                textureUrl={equippedTexture}
                animation={MONTEE_DE_GENOUX_ANIMATION}
                className="block h-full w-full"
              />
            </div>
          )}
        </section>
        <section aria-label="Choisir un avatar" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight">
              Choisir un avatar
            </h2>
            {catalog.data && inventory.data && (
              <span className="shrink-0 rounded-full bg-[#ece7f8] px-3 py-1 text-[11px] font-bold text-[#4840a8]">
                {owned.length} sur {validCatalog.length} débloqués
              </span>
            )}
          </div>
          {!catalog.data || !inventory.data ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#52525b]">
              {failed ? "Avatars indisponibles." : "Chargement des avatars…"}
            </p>
          ) : gridAvatars.length === 0 ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#52525b]">
              Aucun avatar disponible dans le catalogue.
            </p>
          ) : (
            <ul className="grid grid-cols-3 gap-2.5">
              {gridAvatars.map(
                (avatar: Avatar & { id: string; price: number }) => {
                  const isOwned = ownedIds.has(avatar.id)
                  const isEquipped = avatar.id === currentAvatarId
                  const affordable =
                    balance !== undefined && balance >= avatar.price
                  const textureUrl = resolveAvatarTextureUrl(avatar.texture_url)
                  return (
                    <li key={avatar.id} className="min-w-0">
                      <button
                        type="button"
                        aria-label={
                          isEquipped
                            ? `${avatar.name}, équipé`
                            : isOwned
                              ? `Équiper ${avatar.name}`
                              : `Acheter ${avatar.name}, ${priceLabel(avatar.price)}`
                        }
                        aria-pressed={isOwned ? isEquipped : undefined}
                        disabled={controlsDisabled || isEquipped}
                        onClick={() => {
                          if (isOwned) {
                            if (!isEquipped) {
                              setConfirmId(null)
                              void equip(avatar)
                            }
                          } else {
                            setConfirmId(avatar.id)
                          }
                        }}
                        className={`relative flex w-full min-w-0 flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition disabled:cursor-default ${
                          isEquipped
                            ? "border-[#5a4fcf] bg-[#f0edff] ring-1 ring-[#5a4fcf]"
                            : isOwned
                              ? "border-[#c7c4e8] bg-white hover:bg-[#f7f4ff]"
                              : "border-slate-200 bg-white hover:bg-[#f7f6fb]"
                        } ${!isOwned && !affordable ? "opacity-60" : ""}`}
                      >
                        {isEquipped && (
                          <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#5a4fcf] text-white">
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </span>
                        )}
                        {!isOwned && (
                          <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#fbe4ee] text-[#b8326a]">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                          </span>
                        )}
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ece7f8]">
                          {textureUrl ? (
                            <AvatarPortrait
                              key={textureUrl}
                              textureUrl={textureUrl}
                              className="h-12 w-12"
                            />
                          ) : (
                            <span className="text-xs text-[#52525b]">?</span>
                          )}
                        </span>
                        <span className="max-w-full truncate text-sm font-bold">
                          {avatar.name}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-[#52525b]">
                          {isEquipped ? (
                            "Équipé"
                          ) : isOwned ? (
                            "Disponible"
                          ) : avatar.price === 0 ? (
                            "Gratuit"
                          ) : (
                            <>
                              <PaIcon className="h-3 w-3" />
                              {priceLabel(avatar.price)}
                            </>
                          )}
                        </span>
                      </button>
                    </li>
                  )
                },
              )}
            </ul>
          )}
        </section>
        <Dialog
          open={confirmId !== null}
          onOpenChange={(open) => {
            if (!open && !busy) setConfirmId(null)
          }}
        >
          <DialogContent
            showCloseButton={!busy}
            className="rounded-3xl bg-[#f4f4f5] text-[#1e1b2e]"
          >
            {selected && (
              <>
                <DialogTitle>
                  {selected.price === 0
                    ? `Débloquer ${selected.name}`
                    : `Acheter ${selected.name}`}
                </DialogTitle>
                <DialogDescription className="space-y-2">
                  <span className="block">
                    {selected.price === 0
                      ? "Cet avatar est gratuit. Confirme pour l'ajouter à ton inventaire."
                      : `Confirmer l'achat pour ${priceLabel(selected.price)} ?`}
                  </span>
                  {missingPoints > 0 && (
                    <span className="block font-semibold text-red-700">
                      Il te manque {priceLabel(missingPoints)}.
                    </span>
                  )}
                </DialogDescription>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={controlsDisabled || !selectedAffordable}
                    className="sessio-button sessio-button-secondary flex-1"
                    onClick={async () => {
                      if (await purchase(selected)) setConfirmId(null)
                    }}
                  >
                    Confirmer
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="sessio-button sessio-button-neutral flex-1"
                    onClick={() => setConfirmId(null)}
                  >
                    Annuler
                  </button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
