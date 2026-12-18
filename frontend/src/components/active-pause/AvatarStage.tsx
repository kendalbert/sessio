import { useQuery } from "@tanstack/react-query"
import { useEffect, useMemo, useRef } from "react"
import { AvatarsService, type ParticipantPublic } from "@/client"
import { parts, poses, render } from "../../../avatar/src/lib/extras.js"
import {
  defaults,
  frames,
  type Avatar as SpriteAvatar,
} from "../../../avatar/src/lib/index.js"

const DEFAULT_AVATAR_ID = "00000000-0000-0000-0000-000000000000"
const STAGE_HEIGHT = 220
const SHADOW_URL = "/avatar/avatar-shadow.png"
const IMAGE_CACHE = new Map<string, Promise<HTMLImageElement>>()

function loadImage(source: string): Promise<HTMLImageElement> {
  const cached = IMAGE_CACHE.get(source)
  if (cached) return cached
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Unable to load ${source}`))
    image.src = source
  })
  IMAGE_CACHE.set(source, promise)
  promise.catch(() => IMAGE_CACHE.delete(source))
  return promise
}

function resolveTextureUrl(textureUrl: string): string | null {
  const url = textureUrl.trim()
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
    // Invalid catalogue entries are ignored.
  }
  return null
}

function buildSpriteAvatar(
  skin: HTMLImageElement,
  shadow: HTMLImageElement | null,
) {
  const avatar = poses.templateAvatar()
  for (const part of parts.avatarParts(avatar)) {
    if (!part.sprite) continue
    if (part === avatar.origin) {
      if (shadow) part.sprite.image = shadow
    } else {
      part.sprite.image = skin
    }
  }
  return avatar
}

type StageEntry = {
  userId: string
  avatar: SpriteAvatar | null
}

export function AvatarStage({
  participants,
  animation,
  showNames,
}: {
  participants: ParticipantPublic[]
  animation: string | undefined
  showNames: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelRefs = useRef(new Map<string, HTMLSpanElement>())
  const orderedParticipants = [...participants].sort((a, b) =>
    a.user_id.localeCompare(b.user_id),
  )
  const participantSignature = orderedParticipants
    .map((participant) => `${participant.user_id}:${participant.avatar_id}`)
    .join("|")
  const participantsRef = useRef(orderedParticipants)
  participantsRef.current = orderedParticipants

  const { data: catalog } = useQuery({
    queryKey: ["avatars", "catalog"],
    queryFn: async ({ signal }) =>
      (await AvatarsService.readAvatars({ signal })).data,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const catalogById = useMemo(() => {
    const result = new Map<string, string>()
    for (const avatar of catalog ?? []) {
      if (!avatar.id) continue
      const url = resolveTextureUrl(avatar.texture_url)
      if (url) result.set(avatar.id, url)
    }
    return result
  }, [catalog])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let cancelled = false
    let animationFrame = 0
    let resizeObserver: ResizeObserver | null = null
    let entries: StageEntry[] = []
    let decodedFrames: SpriteAvatar[] = []
    let startTime = 0
    let cssWidth = 0
    let cssHeight = 0
    let pixelRatio = 1
    let lastStaticFrame = -1
    let resizePending = true

    const drawScene = (time: number) => {
      if (!entries.length || !cssWidth || !cssHeight) return
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      ctx.clearRect(0, 0, cssWidth, cssHeight)

      const elapsed = Math.max(0, time - startTime)
      const frameIndex =
        decodedFrames.length > 1
          ? Math.floor(elapsed / (defaults.FRAME_DELAY * 1000)) %
            decodedFrames.length
          : 0
      const frame = decodedFrames[frameIndex]
      if (frame) {
        for (const entry of entries) {
          if (entry.avatar) poses.editAvatar(entry.avatar, frame)
        }
      }

      const count = entries.length
      const baseY = cssHeight - (showNames ? 30 : 16)
      const positionLabel = (index: number, x: number) => {
        if (!showNames) return
        const label = labelRefs.current.get(entries[index].userId)
        if (!label) return
        label.style.left = `${x}px`
        label.style.top = `${baseY + 13}px`
        label.style.opacity = "1"
      }
      if (count <= 3) {
        let spacing = 0
        if (count === 2) spacing = Math.min(cssWidth * 0.4, 150)
        if (count === 3) spacing = Math.min(cssWidth * 0.32, 120)
        const verticalScale = (baseY - 12) / 126
        const horizontalScale =
          count === 1 ? (cssWidth - 48) / 82 : spacing / 82
        const scale = Math.max(
          0.5,
          Math.min(1.6, verticalScale, horizontalScale),
        )
        entries.forEach((entry, index) => {
          const x =
            count === 1
              ? cssWidth / 2
              : cssWidth / 2 + (index - (count - 1) / 2) * spacing
          positionLabel(index, x)
          if (entry.avatar) {
            render.drawAvatar(ctx, entry.avatar, { scale, x, y: baseY })
          }
        })
      } else {
        const scale = Math.max(0.6, Math.min(1.25, (cssHeight - 28) / 150))
        const distance = (elapsed / 10000) * cssWidth
        entries.forEach((entry, index) => {
          const offset = (index / count) * cssWidth
          const x = cssWidth - ((distance + offset) % cssWidth)
          positionLabel(index, x)
          if (entry.avatar) {
            render.drawAvatar(ctx, entry.avatar, { scale, x, y: baseY })
          }
        })
      }
    }

    const tick = (time: number) => {
      if (cancelled) return
      if (entries.length <= 3) {
        const frameIndex =
          decodedFrames.length > 1
            ? Math.floor(
                Math.max(0, time - startTime) / (defaults.FRAME_DELAY * 1000),
              ) % decodedFrames.length
            : 0
        if (frameIndex !== lastStaticFrame || resizePending) {
          lastStaticFrame = frameIndex
          resizePending = false
          drawScene(time)
        }
      } else {
        drawScene(time)
      }
      animationFrame = requestAnimationFrame(tick)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const width = rect.width || 320
      const height = rect.height || STAGE_HEIGHT
      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      const nextWidth = Math.max(1, Math.round(width * nextPixelRatio))
      const nextHeight = Math.max(1, Math.round(height * nextPixelRatio))
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth
        canvas.height = nextHeight
      }
      cssWidth = width
      cssHeight = height
      pixelRatio = nextPixelRatio
      resizePending = true
    }

    const setup = async () => {
      const currentParticipants = participantsRef.current
      const currentSignature = currentParticipants
        .map((participant) => `${participant.user_id}:${participant.avatar_id}`)
        .join("|")
      if (
        !currentParticipants.length ||
        currentSignature !== participantSignature
      )
        return
      const fallbackUrl = catalogById.get(DEFAULT_AVATAR_ID)
      const urls = currentParticipants.map(
        (participant) =>
          catalogById.get(participant.avatar_id) ?? fallbackUrl ?? null,
      )
      const [shadow, skins] = await Promise.all([
        loadImage(SHADOW_URL).catch(() => null),
        Promise.all(
          urls.map((url) => (url ? loadImage(url).catch(() => null) : null)),
        ),
      ])
      if (cancelled) return

      entries = currentParticipants.map((participant, index) => {
        const skin = skins[index]
        return {
          userId: participant.user_id,
          avatar: skin ? buildSpriteAvatar(skin, shadow) : null,
        }
      })

      if (animation?.trim()) {
        try {
          decodedFrames = frames.decodeFrames(animation)
        } catch {
          decodedFrames = []
        }
      }

      startTime = performance.now()
      resize()
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(canvas)
      animationFrame = requestAnimationFrame(tick)
    }
    void setup()

    return () => {
      cancelled = true
      cancelAnimationFrame(animationFrame)
      resizeObserver?.disconnect()
    }
  }, [participantSignature, catalogById, animation, showNames])

  return (
    <div className="relative w-full" style={{ height: STAGE_HEIGHT }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Avatars des participants"
        data-testid="participant-avatars"
        className="block h-full w-full"
      >
        Avatars des participants
      </canvas>
      {showNames && (
        <div className="pointer-events-none absolute inset-0">
          {orderedParticipants.map((participant) => (
            <span
              key={participant.user_id}
              data-testid="avatar-name"
              ref={(node) => {
                if (node) labelRefs.current.set(participant.user_id, node)
                else labelRefs.current.delete(participant.user_id)
              }}
              className="absolute top-0 left-0 -translate-x-1/2 whitespace-nowrap text-xs font-semibold leading-none text-sessio-ink opacity-0"
            >
              {participant.full_name || "Participant"}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
