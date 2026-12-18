import { PIX } from "./constants.js"
import {
  anchorWorld,
  avatarParts,
  isLimb,
  limbBaseLength,
  refreshAvatar,
  rotate,
  worldPos,
  worldRot,
} from "./parts.js"
import type { Avatar, BodyPart, Sprite } from "./types.js"
import { Vec2 } from "./Vec2.js"

/** Options for drawing an avatar onto a 2D canvas. */
export type DrawOptions = {
  /** Canvas pixels per sheet pixel for character proportions (default `PIX` = 4). */
  scale?: number
  /** Absolute canvas X of the avatar origin; defaults to `origin.pos.x * PIX`. */
  x?: number
  /** Absolute canvas Y of the avatar origin; defaults to `origin.pos.y * PIX`. */
  y?: number
  /** Optional canvas-wide background fill color; omit to preserve/clear yourself. */
  background?: string
}

const crops = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()
const alphaCache = new WeakMap<HTMLCanvasElement, Uint8ClampedArray>()

/**
 * Returns a cached canvas containing only the sprite's sheet rect (or null if
 * no image is attached). Crops prevent neighbouring sheet pixels from bleeding
 * into stretched limb strips.
 */
export function spriteCanvas(sp: Sprite): HTMLCanvasElement | null {
  if (!sp.image) return null
  const key = `${sp.x},${sp.y},${sp.w},${sp.h}`
  let byRect = crops.get(sp.image)
  if (!byRect) {
    byRect = new Map()
    crops.set(sp.image, byRect)
  }
  let canvas = byRect.get(key)
  if (!canvas) {
    canvas = document.createElement("canvas")
    canvas.width = sp.w
    canvas.height = sp.h
    canvas
      .getContext("2d")!
      .drawImage(sp.image, sp.x, sp.y, sp.w, sp.h, 0, 0, sp.w, sp.h)
    byRect.set(key, canvas)
  }
  return canvas
}

/**
 * Reads the alpha byte (0-255) at integer canvas pixel `(x, y)`, caching the
 * full image data per canvas.
 */
export function pixelAlpha(
  img: HTMLCanvasElement,
  x: number,
  y: number,
): number {
  let data = alphaCache.get(img)
  if (!data) {
    data = img.getContext("2d")!.getImageData(0, 0, img.width, img.height).data
    alphaCache.set(img, data)
  }
  return data[(y * img.width + x) * 4 + 3]
}

/**
 * Tests whether a model-space point `p` lands on an opaque pixel of `part`'s
 * sprite, respecting its cached world transform and horizontal flip.
 */
export function spriteAlphaAt(part: BodyPart, p: Vec2): boolean {
  const sp = part.sprite,
    origin = part.origin
  if (!sp || !origin) return false
  const img = spriteCanvas(sp)
  if (!img) return false
  const local = rotate(p.minus(worldPos(part)), -worldRot(part))
  const x = local.x * (part.h_flip ? -1 : 1) + origin.x
  const y = local.y + origin.y
  const sx = Math.floor(x),
    sy = Math.floor(y)
  if (sx < 0 || sy < 0 || sx >= sp.w || sy >= sp.h) return false
  return pixelAlpha(img, sx, sy) > 0
}

/**
 * Draws one affine-textured triangle clipped with a slightly expanded polygon
 * to avoid hairline seams between adjacent strip triangles.
 */
function triangle(
  g: CanvasRenderingContext2D,
  img: CanvasImageSource,
  s0: number[],
  s1: number[],
  s2: number[],
  d0: { x: number; y: number },
  d1: { x: number; y: number },
  d2: { x: number; y: number },
): void {
  const x1 = s1[0] - s0[0],
    y1 = s1[1] - s0[1]
  const x2 = s2[0] - s0[0],
    y2 = s2[1] - s0[1]
  const u1 = d1.x - d0.x,
    v1 = d1.y - d0.y
  const u2 = d2.x - d0.x,
    v2 = d2.y - d0.y
  const det = x1 * y2 - x2 * y1
  if (Math.abs(det) < 1e-9) return

  const a = (u1 * y2 - u2 * y1) / det
  const c = (u2 * x1 - u1 * x2) / det
  const b = (v1 * y2 - v2 * y1) / det
  const d = (v2 * x1 - v1 * x2) / det
  const e = d0.x - a * s0[0] - c * s0[1]
  const f = d0.y - b * s0[0] - d * s0[1]

  const pts = [d0, d1, d2]
  const dir =
    (d1.x - d0.x) * (d2.y - d0.y) - (d1.y - d0.y) * (d2.x - d0.x) > 0 ? 1 : -1
  const normals = pts.map((p, i) => {
    const q = pts[(i + 1) % 3]
    const dx = q.x - p.x,
      dy = q.y - p.y
    const len = Math.hypot(dx, dy) || 1
    return { x: (dir * dy) / len, y: (-dir * dx) / len }
  })
  const clip = pts.map((p, i) => {
    const n1 = normals[(i + 2) % 3],
      n2 = normals[i]
    const k =
      0.8 / (1 + Math.max(-0.95, Math.min(1, n1.x * n2.x + n1.y * n2.y)))
    return { x: p.x + (n1.x + n2.x) * k, y: p.y + (n1.y + n2.y) * k }
  })

  g.save()
  g.beginPath()
  g.moveTo(clip[0].x, clip[0].y)
  g.lineTo(clip[1].x, clip[1].y)
  g.lineTo(clip[2].x, clip[2].y)
  g.closePath()
  g.clip()
  g.transform(a, b, c, d, e, f)
  g.drawImage(img, 0, 0)
  g.restore()
}

/** Draws a rigid part sprite at its cached world transform, applying `h_flip` and origin. */
function drawRigidTo(
  g: CanvasRenderingContext2D,
  part: BodyPart,
  alpha = 1,
): void {
  const sp = part.sprite,
    origin = part.origin
  const img = sp ? spriteCanvas(sp) : null
  if (!sp || !img || !origin) return
  const pos = worldPos(part),
    rot = worldRot(part)
  g.save()
  if (alpha !== 1) g.globalAlpha *= alpha
  g.translate(pos.x, pos.y)
  g.rotate(rot)
  if (part.h_flip) g.scale(-1, 1)
  g.drawImage(img, 0, 0, sp.w, sp.h, -origin.x, -origin.y, sp.w, sp.h)
  g.restore()
}

const faceBuffers = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()

/**
 * Draws the face masked to the head sprite's opaque silhouette. Uses a
 * per-target-canvas offscreen buffer and the caller's active transform so it
 * works with scaled/translated/multiple avatars.
 */
function drawFace(
  ctx: CanvasRenderingContext2D,
  face: BodyPart,
  head: BodyPart,
): void {
  const target = ctx.canvas
  let buffer = faceBuffers.get(target)
  if (!buffer) {
    buffer = document.createElement("canvas")
    faceBuffers.set(target, buffer)
  }
  if (buffer.width !== target.width) buffer.width = target.width
  if (buffer.height !== target.height) buffer.height = target.height

  // Use the current canvas transform so faces work with caller translations,
  // scaling, and multiple avatars on the same canvas.
  const m = ctx.getTransform()
  const g = buffer.getContext("2d")!
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = "source-over"
  g.clearRect(0, 0, buffer.width, buffer.height)
  g.setTransform(m.a, m.b, m.c, m.d, m.e, m.f)
  g.imageSmoothingEnabled = false
  drawRigidTo(g, face)

  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = "destination-in"
  g.setTransform(m.a, m.b, m.c, m.d, m.e, m.f)
  drawRigidTo(g, head)
  g.globalCompositeOperation = "source-over"

  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(buffer, 0, 0)
  ctx.restore()
}

/**
 * Draws a stretchable limb as textured strips between its origin and single
 * anchor. Length is clamped to `[0, 1]` of the limb template span; thickness
 * and end caps keep constant size.
 */
function drawLimb(g: CanvasRenderingContext2D, part: BodyPart): void {
  const sp = part.sprite
  const img = sp ? spriteCanvas(sp) : null
  if (!sp || !img) return

  const pos = worldPos(part),
    rot = worldRot(part)
  const A = pos
  const B = anchorWorld(part, 0)
  const dx = B.x - A.x,
    dy = B.y - A.y
  const actual = Math.hypot(dx, dy)
  const templateBase = limbBaseLength(part)
  const base = templateBase > 0 ? templateBase : actual
  const stretch = Math.max(0, Math.min(1, base > 0 ? actual / base : 0))
  const span = base * stretch
  const ex = actual > 1e-9 ? dx / actual : -Math.sin(rot)
  const ey = actual > 1e-9 ? dy / actual : Math.cos(rot)
  const nx = ey,
    ny = -ex

  const sw = sp.w,
    sh = sp.h
  const ox = part.origin?.x ?? sw / 2
  const oy = part.origin?.y ?? 3
  const v0 = oy,
    v1 = oy + base
  const along = (v: number) =>
    v <= v0 ? v - v0 : v >= v1 ? span + (v - v1) : (span * (v - v0)) / (v1 - v0)

  for (let j = 0; j < sh; j++) {
    const a0 = along(j),
      a1 = along(j + 1)
    const c0x = A.x + ex * a0,
      c0y = A.y + ey * a0
    const c1x = A.x + ex * a1,
      c1y = A.y + ey * a1
    const l = -ox,
      r = sw - ox
    const tl = { x: c0x + nx * l, y: c0y + ny * l }
    const tr = { x: c0x + nx * r, y: c0y + ny * r }
    const bl = { x: c1x + nx * l, y: c1y + ny * l }
    const br = { x: c1x + nx * r, y: c1y + ny * r }

    triangle(g, img, [0, j], [sw, j], [sw, j + 1], tl, tr, br)
    triangle(g, img, [0, j], [sw, j + 1], [0, j + 1], tl, br, bl)
  }
}

/**
 * Renders an avatar to `ctx` sorted by `z_index`. The avatar origin (shadow
 * root) is placed at absolute canvas pixels `(x, y)` (or `origin.pos * PIX` by default); `scale`
 * grows/shrinks only the character's proportions around that origin.
 * Composes with the caller's existing canvas transform; refreshes caches;
 * `background` fills the full canvas.
 */
export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  avatar: Avatar,
  options: DrawOptions = {},
): void {
  const scale = options.scale ?? PIX
  ctx.save()
  if (options.background !== undefined) {
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = options.background
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.restore()
  }

  refreshAvatar(avatar)
  const rootPos = avatar.origin ? worldPos(avatar.origin) : new Vec2(0, 0)
  const originX = options.x ?? rootPos.x * PIX
  const originY = options.y ?? rootPos.y * PIX

  // Map model coordinates so the avatar origin stays at (originX, originY)
  // and only relative geometry is multiplied by `scale`.
  ctx.translate(originX, originY)
  ctx.transform(scale, 0, 0, scale, 0, 0)
  ctx.translate(-rootPos.x, -rootPos.y)

  const torso = avatar.origin?.torso ?? null
  const headPart = torso?.head ?? null
  const facePart = headPart?.face ?? null
  const parts = avatarParts(avatar).sort((a, b) => a.z_index - b.z_index)

  ctx.imageSmoothingEnabled = false
  for (const part of parts) {
    if (isLimb(part)) drawLimb(ctx, part)
    else if (part === facePart && headPart) drawFace(ctx, part, headPart)
    else if (part === avatar.origin) drawRigidTo(ctx, part, 0.3)
    else drawRigidTo(ctx, part)
  }
  ctx.restore()
}
