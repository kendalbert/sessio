import { parts, poses } from "../../avatar/src/lib/extras.js"

export const DEFAULT_AVATAR_ID = "00000000-0000-0000-0000-000000000000"
export const AVATAR_SHADOW_URL = "/avatar/avatar-shadow.png"

const imageCache = new Map<string, Promise<HTMLImageElement>>()

export function resolveAvatarTextureUrl(textureUrl: string | null | undefined) {
  if (!textureUrl) return null
  const url = textureUrl.trim()
  if (/^data:image\/(svg\+xml|png|jpeg|webp|gif)[;,]/i.test(url)) return url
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

export function loadAvatarImage(source: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(source)
  if (cached) return cached
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Unable to load ${source}`))
    image.src = source
  })
  imageCache.set(source, promise)
  promise.catch(() => imageCache.delete(source))
  return promise
}

export function buildSpriteAvatar(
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
