import { useQuery, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { useRef, useState } from "react"
import {
  type Avatar,
  AvatarsService,
  CoinsService,
  type SessioUserPublic,
  UsersService,
} from "@/client"
import { getAccessToken } from "@/lib/auth"

export type ValidAvatar = Avatar & { id: string; price: number }

export function isValidAvatar(avatar: Avatar): avatar is ValidAvatar {
  return (
    typeof avatar.id === "string" &&
    avatar.id.length > 0 &&
    typeof avatar.price === "number" &&
    Number.isInteger(avatar.price) &&
    avatar.price >= 0
  )
}

const cacheOptions = {
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  refetchOnMount: false,
} as const

function avatarError(error: unknown) {
  if (isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail
    if (!error.response)
      return "Serveur inaccessible. Vérifie ton solde et ton inventaire avant de réessayer."
    const translations: Record<string, string> = {
      "Avatar already unlocked": "Tu possèdes déjà cet avatar.",
      "Not enough action points": "Tu n'as pas assez de PA.",
      "Avatar not found": "Cet avatar n'est plus disponible.",
      "Avatar not unlocked": "Tu dois d'abord débloquer cet avatar.",
    }
    if (error.response.status === 401) return "Session expirée. Reconnecte-toi."
    if (typeof detail === "string" && translations[detail])
      return translations[detail]
    return `Action impossible (${error.response.status}). Réessaie après actualisation.`
  }
  return "Action impossible. Réessaie après actualisation."
}

export function useAvatars(userId: string | undefined) {
  const queryClient = useQueryClient()
  const inventoryKey = ["avatars", "me", userId] as const
  const coinsKey = ["coins", "me", userId] as const
  const profileKey = ["currentUser"] as const
  const catalog = useQuery({
    queryKey: ["avatars", "catalog"],
    queryFn: async ({ signal }) =>
      (await AvatarsService.readAvatars({ signal })).data,
    enabled: !!userId,
    ...cacheOptions,
  })
  const inventory = useQuery({
    queryKey: inventoryKey,
    queryFn: async ({ signal }) =>
      (await AvatarsService.readMyAvatars({ signal })).data,
    enabled: !!userId,
    ...cacheOptions,
  })
  const coins = useQuery({
    queryKey: coinsKey,
    queryFn: async ({ signal }) =>
      (await CoinsService.readCoins({ signal })).data,
    enabled: !!userId,
    ...cacheOptions,
  })
  const busyRef = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const refresh = async () => {
    await Promise.all([
      catalog.refetch(),
      inventory.refetch(),
      coins.refetch(),
      queryClient.invalidateQueries({ queryKey: profileKey }),
    ])
  }

  const run = async (action: (sameSession: () => boolean) => Promise<void>) => {
    const token = getAccessToken()
    if (!userId || !token || busyRef.current) return false
    const sameSession = () => getAccessToken() === token
    busyRef.current = true
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await action(sameSession)
      return sameSession()
    } catch (e) {
      if (sameSession()) setError(avatarError(e))
      return false
    } finally {
      // Do not retry purchases automatically. A lost response may follow a committed purchase.
      // Re-read server state even on error, so the inventory and balance can recover.
      try {
        if (sameSession()) await refresh()
      } finally {
        busyRef.current = false
        if (sameSession()) setBusy(false)
      }
    }
  }

  const purchase = (avatar: Avatar) =>
    run(async (sameSession) => {
      if (!isValidAvatar(avatar)) throw new Error("Invalid avatar data")
      const { data } = await AvatarsService.purchaseAvatar({
        path: { avatar_id: avatar.id },
      })
      if (!sameSession()) return
      await Promise.all([
        queryClient.cancelQueries({ queryKey: coinsKey }),
        queryClient.cancelQueries({ queryKey: inventoryKey }),
      ])
      if (!sameSession()) return
      queryClient.setQueryData(coinsKey, { action_points: data.action_points })
      queryClient.setQueryData<Avatar[]>(inventoryKey, (old) => [
        ...(old ?? []).filter((item) => item.id !== data.avatar.id),
        data.avatar,
      ])
      setMessage(`${data.avatar.name} ajouté à ton inventaire.`)
    })

  const equip = (avatar: Avatar) =>
    run(async (sameSession) => {
      if (!isValidAvatar(avatar)) throw new Error("Invalid avatar data")
      const { data } = await UsersService.updateUserMe({
        body: { current_avatar_id: avatar.id },
      })
      if (!sameSession()) return
      await queryClient.cancelQueries({ queryKey: profileKey })
      if (!sameSession()) return
      queryClient.setQueryData<SessioUserPublic>(profileKey, data)
      setMessage(`${avatar.name} équipé.`)
    })

  return {
    catalog,
    inventory,
    coins,
    busy,
    error,
    message,
    refresh,
    purchase,
    equip,
  }
}
