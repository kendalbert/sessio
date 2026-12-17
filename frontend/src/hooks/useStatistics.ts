import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { BadgesService, StatisticsService } from "@/client"

// The five panels stay mounted. Loading is independent of the selected tab.
const cacheOptions = {
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  refetchOnMount: false,
} as const

export function useStatistics(userId: string | undefined) {
  const statistics = useQuery({
    queryKey: ["statistics", "me", userId],
    queryFn: async ({ signal }) =>
      (await StatisticsService.readMyStatistics({ signal })).data,
    enabled: !!userId,
    ...cacheOptions,
  })
  const catalog = useQuery({
    queryKey: ["badges", "catalog"],
    queryFn: async ({ signal }) =>
      (await BadgesService.readBadges({ signal })).data,
    enabled: !!userId,
    ...cacheOptions,
  })
  const unlocked = useQuery({
    queryKey: ["badges", "me", userId],
    queryFn: async ({ signal }) =>
      (await BadgesService.readMyBadges({ signal })).data,
    enabled: !!userId,
    ...cacheOptions,
  })
  return { statistics, catalog, unlocked }
}

function sessionId() {
  // crypto.getRandomValues also works on ordinary HTTP during LAN development.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

// One usage session per mounted /app instance, not per tab. Only visible time is counted.
// The server accepts cumulative seconds for a UUID, so retries cannot double count a report.
export function useUsageReporting(userId: string | undefined) {
  const queryClient = useQueryClient()
  useEffect(() => {
    const token = localStorage.getItem("access_token")
    if (!userId || !token) return
    let id = sessionId()
    let elapsedMs = 0
    let acknowledged = 0
    let startedAt: number | null =
      document.visibilityState === "visible" ? performance.now() : null
    let busy = false
    let disposed = false
    const controller = new AbortController()
    const sameSession = () =>
      !disposed && localStorage.getItem("access_token") === token

    const sample = () => {
      const now = performance.now()
      if (startedAt !== null) elapsedMs += Math.max(0, now - startedAt)
      startedAt = document.visibilityState === "visible" ? now : null
    }

    const report = async () => {
      if (!sameSession() || busy) return
      const seconds = Math.min(86400, Math.floor(elapsedMs / 1000))
      if (seconds <= acknowledged) return
      busy = true
      try {
        await StatisticsService.updateMyStatistics({
          body: { usage_session_id: id, usage_seconds: seconds },
          signal: controller.signal,
          timeout: 10000,
        })
        if (!sameSession()) return
        acknowledged = seconds
        // The API caps each cumulative usage session at 24 hours.
        if (seconds === 86400) {
          elapsedMs -= seconds * 1000
          id = sessionId()
          acknowledged = 0
        }
        void queryClient.invalidateQueries({
          queryKey: ["statistics", "me", userId],
        })
      } catch {
        // Retry the same cumulative amount at the next checkpoint. No fake local total.
      } finally {
        busy = false
      }
    }

    const tick = () => {
      sample()
      if (document.visibilityState === "visible") void report()
    }
    const onVisibilityChange = () => {
      sample()
      if (document.visibilityState === "hidden") void report()
    }
    const timer = window.setInterval(tick, 60_000)
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      disposed = true
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [userId, queryClient])
}
