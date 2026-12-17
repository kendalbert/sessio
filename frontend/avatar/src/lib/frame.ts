import { templateAvatar } from "./avatar.js"
import { isPart, PART_FIELDS, posOf, rotOf } from "./parts.js"
import type { Avatar, BodyPart } from "./types.js"
import { Vec2 } from "./Vec2.js"

/** Formats a number rounded to 4 decimals, stripping a leading zero before the decimal point. */
function formatNumber(value: number): string {
  let rounded = Math.round(value * 10000) / 10000
  if (Object.is(rounded, -0)) rounded = 0
  let text = String(rounded)
  if (text.startsWith("0.")) text = text.slice(1)
  else if (text.startsWith("-0.")) text = `-${text.slice(2)}`
  return text
}

/**
 * Recursively appends one compact part token for `part` (key, parent index,
 * fixed fields, anchors) and then tokens for its child parts.
 */
function encodePart(
  part: BodyPart,
  key: string,
  parentIndex: number | null,
  isRoot: boolean,
  out: string[],
): void {
  const index = out.length
  const sp = part.sprite ?? { x: 0, y: 0, w: 0, h: 0 }
  const origin = part.origin ?? new Vec2(0, 0)
  const pos = isRoot ? new Vec2(0, 0) : posOf(part)
  const anchors = part.anchors ?? []
  const values = [
    key,
    parentIndex === null ? "" : String(parentIndex),
    formatNumber(sp.x),
    formatNumber(sp.y),
    formatNumber(sp.w),
    formatNumber(sp.h),
    formatNumber(origin.x),
    formatNumber(origin.y),
    formatNumber(pos.x),
    formatNumber(pos.y),
    formatNumber(rotOf(part)),
    formatNumber(part.z_index),
    part.h_flip ? "1" : "0",
    String(anchors.length),
  ]
  for (const anchor of anchors) {
    values.push(formatNumber(anchor.x), formatNumber(anchor.y))
  }
  out.push(values.join(","))

  for (const [childKey, child] of Object.entries(part)) {
    if (!PART_FIELDS.has(childKey) && isPart(child)) {
      encodePart(child, childKey, index, false, out)
    }
  }
}

/** Parses one compact part token into its key, parent index and BodyPart data. */
function decodePart(text: string): {
  key: string
  parentIndex: number | null
  part: BodyPart
} {
  const fields = text.split(",")
  if (fields.length < 14) throw new Error("Invalid avatar part")
  const key = fields[0]
  const parentIndex = fields[1] === "" ? null : Number(fields[1])
  let i = 2
  const sprite = {
    x: Number(fields[i++]),
    y: Number(fields[i++]),
    w: Number(fields[i++]),
    h: Number(fields[i++]),
  }
  const origin = new Vec2(Number(fields[i++]), Number(fields[i++]))
  const pos = new Vec2(Number(fields[i++]), Number(fields[i++]))
  const rot = Number(fields[i++])
  const z_index = Number(fields[i++])
  const h_flip = Number(fields[i++]) !== 0
  const anchorCount = Math.max(0, Math.floor(Number(fields[i++])))
  const anchors: Vec2[] = []
  for (let n = 0; n < anchorCount; n++) {
    anchors.push(new Vec2(Number(fields[i++]), Number(fields[i++])))
  }
  return {
    key,
    parentIndex,
    part: { sprite, origin, pos, rot, z_index, h_flip, anchors },
  }
}

/**
 * Encodes one avatar tree as a compact line (internal helper used by encodeFrames).
 */
function encodeFrame(avatar: Avatar): string {
  if (!avatar.origin) throw new Error("Avatar has no origin")
  const out: string[] = []
  encodePart(avatar.origin, "origin", null, true, out)
  return out.join(";")
}

/** Decodes one compact frame line back into an Avatar tree (internal helper used by decodeFrames). */
function decodeFrame(text: string): Avatar {
  const trimmed = text.trim()
  if (!trimmed) throw new Error("Empty avatar frame")
  const tokens = trimmed.split(";")
  const parts: BodyPart[] = []
  let root: BodyPart | null = null
  let rootKey = "torso"

  for (const token of tokens) {
    const { key, parentIndex, part } = decodePart(token)
    if (parentIndex === null) {
      if (root) throw new Error("Multiple root parts in avatar frame")
      root = part
      rootKey = key
    } else {
      const parent = parts[parentIndex]
      if (!parent) throw new Error(`Invalid parent index ${parentIndex}`)
      ;(parent as unknown as Record<string, unknown>)[key] = part
    }
    parts.push(part)
  }

  if (!root) throw new Error("Avatar frame has no root part")
  if (rootKey === "origin") return { origin: root } as Avatar

  // Legacy frames rooted at torso: attach the decoded torso under the default
  // shadow/ground origin so old files keep working with the new tree shape.
  const avatar = templateAvatar()
  const origin = avatar.origin!
  const torsoPos = origin.torso?.pos?.copy() ?? new Vec2(0, 0)
  root.pos = torsoPos.copy()
  origin.anchors = [torsoPos.copy()]
  origin.torso = root as NonNullable<typeof origin.torso>
  return avatar
}

/**
 * Decodes newline-delimited compact frames into an array of avatars, ignoring
 * blank lines. Use `decodeFrames(text)[0]` for a single-frame string.
 */
export function decodeFrames(text: string): Avatar[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(decodeFrame)
}

/**
 * Encodes avatars as newline-delimited compact frame lines. Use
 * `encodeFrames([avatar])` to produce one frame line.
 */
export function encodeFrames(frames: Avatar[]): string {
  return frames.map(encodeFrame).join("\n")
}
