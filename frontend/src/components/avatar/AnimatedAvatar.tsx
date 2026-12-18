import { useEffect, useRef } from "react"
import {
  AVATAR_SHADOW_URL,
  buildSpriteAvatar,
  loadAvatarImage,
} from "@/lib/avatarSprites"
import { poses, render } from "../../../avatar/src/lib/extras.js"
import {
  defaults,
  frames,
  type Avatar as SpriteAvatar,
} from "../../../avatar/src/lib/index.js"

export function AnimatedAvatar({
  textureUrl,
  animation,
  className = "",
  label = "Aperçu animé de l'avatar",
}: {
  textureUrl: string | null | undefined
  animation: string
  className?: string
  label?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext("2d")
    if (!context) return

    let cancelled = false
    let animationFrame = 0
    let resizeObserver: ResizeObserver | null = null
    let avatar: SpriteAvatar | null = null
    let decoded: SpriteAvatar[] = []
    let startTime = 0
    let cssWidth = 0
    let cssHeight = 0
    let pixelRatio = 1

    const draw = (time: number) => {
      if (!avatar || !cssWidth || !cssHeight) return
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, cssWidth, cssHeight)
      const elapsed = Math.max(0, time - startTime)
      const frameIndex =
        decoded.length > 1
          ? Math.floor(elapsed / (defaults.FRAME_DELAY * 1000)) % decoded.length
          : 0
      const frame = decoded[frameIndex]
      if (frame) poses.editAvatar(avatar, frame)
      const scale = Math.max(
        0.5,
        Math.min((cssWidth - 8) / 82, (cssHeight - 12) / 136),
      )
      render.drawAvatar(context, avatar, {
        scale,
        x: cssWidth / 2,
        y: cssHeight - 8,
      })
    }

    const tick = (time: number) => {
      if (cancelled) return
      draw(time)
      animationFrame = requestAnimationFrame(tick)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      cssWidth = rect.width || 160
      cssHeight = rect.height || 180
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(cssWidth * pixelRatio))
      canvas.height = Math.max(1, Math.round(cssHeight * pixelRatio))
    }

    const setup = async () => {
      if (!textureUrl) return
      const [skin, shadow] = await Promise.all([
        loadAvatarImage(textureUrl).catch(() => null),
        loadAvatarImage(AVATAR_SHADOW_URL).catch(() => null),
      ])
      if (cancelled || !skin) return
      avatar = buildSpriteAvatar(skin, shadow)
      try {
        decoded = frames.decodeFrames(animation)
      } catch {
        decoded = []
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
  }, [textureUrl, animation])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      data-testid="avatar-preview"
      className={className}
    >
      {label}
    </canvas>
  )
}
