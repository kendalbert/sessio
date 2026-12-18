import { useEffect, useRef } from "react"
import { loadAvatarImage } from "@/lib/avatarSprites"

const SIZE = 160

export function AvatarPortrait({
  textureUrl,
  className = "",
}: {
  textureUrl: string | null | undefined
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !textureUrl) return
    let cancelled = false
    void loadAvatarImage(textureUrl)
      .then((image) => {
        if (cancelled) return
        const context = canvas.getContext("2d")
        if (!context) return
        context.clearRect(0, 0, SIZE, SIZE)
        context.imageSmoothingEnabled = false
        context.drawImage(image, 0, 0, 80, 80, 0, 0, SIZE, SIZE)
        context.drawImage(image, 100, 20, 40, 40, 40, 40, 80, 80)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [textureUrl])

  return (
    <canvas ref={canvasRef} width={SIZE} height={SIZE} className={className} />
  )
}
