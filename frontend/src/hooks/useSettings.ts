import { useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { useRef, useState } from "react"
import { FeedbackService, type SessioUserPublic, UsersService } from "@/client"
import { getAccessToken } from "@/lib/auth"
import { clearNotificationPreferences } from "@/lib/notificationPreferences"

export function settingsError(error: unknown) {
  if (isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail
    const messages: Record<string, string> = {
      "Incorrect password": "Le mot de passe actuel est incorrect.",
      "New password cannot be the same as the current one":
        "Le nouveau mot de passe doit être différent.",
      "User with this email already exists":
        "Cette adresse e-mail est déjà utilisée.",
      "Profile update conflicts with existing data":
        "Les informations sont déjà utilisées par un autre compte.",
      "Super users are not allowed to delete themselves":
        "Un compte administrateur ne peut pas se supprimer lui-même.",
    }
    if (!error.response)
      return "Serveur inaccessible. Vérifie ta connexion et l'état de ton compte avant de réessayer."
    if (error.response.status === 401) return "Session expirée. Reconnecte-toi."
    if (typeof detail === "string" && messages[detail]) return messages[detail]
    if (error.response.status === 422)
      return "Vérifie les informations saisies."
    return `Action impossible (${error.response.status}).`
  }
  return "Action impossible. Réessaie après vérification."
}

// A local preference, scoped to the current account, not synchronized to the server.
const durationKey = (userId: string) => `sessio:default-duration:${userId}`
export function readDefaultDuration(userId: string | undefined) {
  if (!userId) return 3
  try {
    const value = Number(localStorage.getItem(durationKey(userId)))
    return Number.isInteger(value) && value >= 1 && value <= 30 ? value : 3
  } catch {
    return 3
  }
}
export function saveDefaultDuration(userId: string, value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 30)
    throw new Error("Durée invalide")
  localStorage.setItem(durationKey(userId), String(value))
}

export function useSettings(userId: string | undefined, logout: () => void) {
  const queryClient = useQueryClient()
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const clear = () => {
    setError("")
    setMessage("")
  }

  const run = async (action: (sameSession: () => boolean) => Promise<void>) => {
    const token = getAccessToken()
    if (lock.current || !token || !userId) return false
    const sameSession = () => getAccessToken() === token
    lock.current = true
    setBusy(true)
    clear()
    try {
      await action(sameSession)
      return sameSession()
    } catch (e) {
      if (sameSession()) setError(settingsError(e))
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const updateProfile = (name: string, email: string) =>
    run(async (sameSession) => {
      const { data } = await UsersService.updateUserMe({
        body: { full_name: name.trim() || null, email: email.trim() },
      })
      if (!sameSession()) return
      await queryClient.cancelQueries({ queryKey: ["currentUser"] })
      if (!sameSession()) return
      // Only overwrite profile fields, not concurrent PA or avatar changes.
      queryClient.setQueryData<SessioUserPublic | null>(
        ["currentUser"],
        (old) =>
          old ? { ...old, full_name: data.full_name, email: data.email } : data,
      )
      setMessage("Compte mis à jour.")
      void queryClient.invalidateQueries({ queryKey: ["currentUser"] })
    })
  const updatePassword = (current: string, next: string) =>
    run(async (sameSession) => {
      await UsersService.updatePasswordMe({
        body: { current_password: current, new_password: next },
      })
      if (sameSession()) setMessage("Mot de passe modifié.")
    })
  const sendFeedback = (name: string, description: string) =>
    run(async (sameSession) => {
      await FeedbackService.createFeedback({
        body: { name: name.trim(), description: description.trim() || null },
      })
      if (sameSession()) setMessage("Merci, ton retour a été enregistré.")
    })
  const deleteAccount = () =>
    run(async (sameSession) => {
      await UsersService.deleteUserMe()
      if (!sameSession()) return
      try {
        if (userId) {
          localStorage.removeItem(durationKey(userId))
          clearNotificationPreferences(userId)
        }
      } catch {
        /* account is already deleted */
      }
      logout()
    })
  return {
    busy,
    error,
    message,
    clear,
    updateProfile,
    updatePassword,
    sendFeedback,
    deleteAccount,
  }
}
