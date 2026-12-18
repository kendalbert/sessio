import { useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { useEffect, useRef, useState } from "react"
import {
  type RoomPublic,
  type RoomSettingsUpdate,
  type RoomSummary,
  RoomsService,
} from "@/client"
import { readDefaultDuration } from "@/hooks/useSettings"
import { rememberLocalBreak } from "@/lib/breakCalendar"

export function roomError(error: unknown) {
  if (isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail
    const translations: Record<string, string> = {
      "No active room": "Aucune salle active.",
      "Room code not found": "Code de salle introuvable.",
      "Leave your current room first":
        "Tu es déjà dans une salle. Termine-la ou quitte-la d'abord.",
      "Room already started": "La séance a déjà commencé.",
      "No compatible movements for the selected duration":
        "Aucun mouvement compatible. Essaie une durée différente ou retire les filtres.",
      "Only the host can perform this action":
        "Cette action est réservée à l'organisateur.",
      "No completed room summary": "Aucun bilan disponible pour cette salle.",
    }
    if (error.response?.status === 401)
      return "Session expirée. Reconnecte-toi."
    if (typeof detail === "string") return translations[detail] ?? detail
    if (!error.response) return "Serveur inaccessible. Vérifie ta connexion."
    return `Erreur du serveur (${error.response.status}).`
  }
  return error instanceof Error ? error.message : "Une erreur est survenue."
}

function isMissing(error: unknown) {
  return isAxiosError(error) && error.response?.status === 404
}

export function useActiveRoom(userId: string | undefined) {
  const [initializing, setInitializing] = useState(true)
  const [room, setRoom] = useState<RoomPublic | null>(null)
  const [summary, setSummary] = useState<RoomSummary | null>(null)
  const [mode, setMode] = useState<"solo" | "group">("group")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [syncError, setSyncError] = useState("")
  const busyRef = useRef(false)
  const generation = useRef(0)
  const queryClient = useQueryClient()
  const roomId = room?.id

  // Local calendar only: observe the existing confirmed summary.
  const calendarRoom = useRef<RoomPublic | null>(null)
  useEffect(() => {
    if (room) calendarRoom.current = room
    if (!userId || !summary) return
    const previousRoom = calendarRoom.current
    rememberLocalBreak(
      userId,
      summary.room_id,
      previousRoom && previousRoom.id === summary.room_id
        ? previousRoom.goal
        : null,
      summary.completed_movements,
    )
  }, [room, summary, userId])

  // Restore an in-progress room when /app is opened or refreshed.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setInitializing(true)
    setRoom(null)
    setSummary(null)
    setError("")
    setSyncError("")
    setMode("group")
    const restore = async () => {
      try {
        const { data } = await RoomsService.readMyRoom()
        if (!cancelled) setRoom(data)
      } catch (e) {
        if (!cancelled && !isMissing(e)) setError(roomError(e))
      } finally {
        if (!cancelled) setInitializing(false)
      }
    }
    void restore()
    return () => {
      cancelled = true
    }
  }, [userId])

  // Poll the active room while the user is inside a session or waiting room.
  useEffect(() => {
    if (!roomId || busy) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const version = generation.current
    const valid = () =>
      !cancelled && version === generation.current && !busyRef.current
    const poll = async () => {
      try {
        const { data } = await RoomsService.readMyRoom()
        if (!valid()) return
        if (data.id !== roomId) {
          setRoom(null)
          setError("La salle a changé. Recharge la page pour la retrouver.")
          return
        }
        setRoom(data)
        setSyncError("")
      } catch (e) {
        if (!valid()) return
        if (isMissing(e)) {
          // A finished room disappears from /me; always request its exact summary.
          try {
            const { data } = await RoomsService.readRoomSummary({
              query: { room_id: roomId },
            })
            if (!valid()) return
            setSummary(data)
            void queryClient.invalidateQueries({ queryKey: ["currentUser"] })
            void queryClient.invalidateQueries({ queryKey: ["statistics"] })
            void queryClient.invalidateQueries({ queryKey: ["coins"] })
            void queryClient.invalidateQueries({ queryKey: ["badges"] })
          } catch (summaryError) {
            if (!valid()) return
            if (!isMissing(summaryError)) {
              setSyncError(roomError(summaryError))
              return
            }
            setError("La salle a été fermée. Aucun bilan disponible.")
          }
          void queryClient.invalidateQueries({
            queryKey: ["notifications", "me", userId],
          })
          setRoom(null)
          setSyncError("")
        } else {
          setSyncError(roomError(e))
        }
      } finally {
        if (valid()) timer = setTimeout(poll, 2000)
      }
    }
    timer = setTimeout(poll, 2000)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [roomId, busy, queryClient, userId])

  const run = async (action: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true
    generation.current += 1
    setBusy(true)
    setError("")
    setSyncError("")
    try {
      await action()
    } catch (e) {
      setError(roomError(e))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const create = (nextMode: "solo" | "group") =>
    run(async () => {
      const { data } = await RoomsService.createRoom({
        body: {
          session_duration_min: readDefaultDuration(userId),
          environment_ids: [],
        },
      })
      void queryClient.invalidateQueries({ queryKey: ["statistics"] })
      void queryClient.invalidateQueries({ queryKey: ["badges"] })
      setMode(nextMode)
      setRoom(data)
      setSummary(null)
    })
  const join = (code: string) =>
    run(async () => {
      const { data } = await RoomsService.joinRoom({ body: { code } })
      setMode("group")
      setRoom(data)
      setSummary(null)
    })
  const save = (body: RoomSettingsUpdate) =>
    run(async () => {
      setRoom((await RoomsService.updateRoomSettings({ body })).data)
    })
  const start = () =>
    run(async () => {
      setRoom((await RoomsService.startRoom()).data)
      void queryClient.invalidateQueries({
        queryKey: ["notifications", "me", userId],
      })
    })
  const skip = () =>
    run(async () => {
      setRoom((await RoomsService.skipMovement()).data)
      void queryClient.invalidateQueries({
        queryKey: ["notifications", "me", userId],
      })
    })
  const leave = () =>
    run(async () => {
      if (!room) return
      const id = room.id
      try {
        await RoomsService.leaveRoom()
      } catch (e) {
        if (!isMissing(e)) throw e
      }
      setRoom(null)
      if (room.started_at) {
        try {
          setSummary(
            (await RoomsService.readRoomSummary({ query: { room_id: id } }))
              .data,
          )
        } finally {
          void queryClient.invalidateQueries({ queryKey: ["currentUser"] })
          void queryClient.invalidateQueries({ queryKey: ["statistics"] })
          void queryClient.invalidateQueries({ queryKey: ["coins"] })
          void queryClient.invalidateQueries({ queryKey: ["badges"] })
        }
      }
    })

  return {
    initializing,
    room,
    summary,
    mode,
    busy,
    error,
    syncError,
    create,
    join,
    save,
    start,
    skip,
    leave,
    dismissSummary: () => setSummary(null),
  }
}

export type ActiveRoomSession = ReturnType<typeof useActiveRoom>
