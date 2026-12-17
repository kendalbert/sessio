import type { Avatar, BodyPart } from "./types.js"
import { Vec2 } from "./Vec2.js"

/** Reserved BodyPart field names; any other BodyPart-valued property is a child part. */
export const PART_FIELDS = new Set([
  "sprite",
  "origin",
  "pos",
  "rot",
  "z_index",
  "h_flip",
  "anchors",
])

/** Returns true when `value` looks like a BodyPart (has `pos` and `rot` properties). */
export function isPart(value: unknown): value is BodyPart {
  return (
    !!value && typeof value === "object" && "pos" in value && "rot" in value
  )
}

/** Returns the part's local position, defaulting to `(0, 0)`. */
export const posOf = (part: BodyPart): Vec2 => part.pos ?? new Vec2(0, 0)

/** Returns the part's local rotation, defaulting to `0`. */
export const rotOf = (part: BodyPart): number => part.rot ?? 0

/** Rotates vector `v` around the origin by `angle` radians. */
export function rotate(v: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return new Vec2(v.x * c - v.y * s, v.x * s + v.y * c)
}

/** Returns direct child body parts in insertion order (matching the parent's anchor order). */
export function childrenOf(part: BodyPart): BodyPart[] {
  const children: BodyPart[] = []
  for (const [key, child] of Object.entries(part)) {
    if (!PART_FIELDS.has(key) && isPart(child)) children.push(child)
  }
  return children
}

/** Finds the parent of `target` in the avatar tree, or `null` for the root/missing part. */
export function parentOf(avatar: Avatar, target: BodyPart): BodyPart | null {
  if (!avatar.origin) return null
  /** Recursively searches for the direct parent of `target`. */
  function find(part: BodyPart): BodyPart | null {
    for (const child of childrenOf(part)) {
      if (child === target) return part
      const found = find(child)
      if (found) return found
    }
    return null
  }
  return find(avatar.origin)
}

/** Returns the property name/key of `target` in the avatar tree ("origin", "torso", "head", prop key, ...). */
export function partName(avatar: Avatar, target: BodyPart): string {
  if (avatar.origin === target) return "origin"
  /** Recursively searches for the property key containing `target`. */
  function findName(part: BodyPart): string | null {
    for (const [key, child] of Object.entries(part)) {
      if (PART_FIELDS.has(key) || !isPart(child)) continue
      if (child === target) return key
      const found = findName(child)
      if (found) return found
    }
    return null
  }
  return avatar.origin ? (findName(avatar.origin) ?? "?") : "?"
}

/** Returns a pre-order array of every body part in the avatar tree. */
export function avatarParts(avatar: Avatar): BodyPart[] {
  const parts: BodyPart[] = []
  /** Recursively appends `part` and its descendants in pre-order. */
  function add(part: BodyPart): void {
    parts.push(part)
    for (const child of childrenOf(part)) add(child)
  }
  if (avatar.origin) add(avatar.origin)
  return parts
}

/** Calls `fn` for `part` and every descendant, depth-first. */
export function eachPart(
  part: BodyPart | undefined,
  fn: (part: BodyPart) => void,
): void {
  if (!part) return
  fn(part)
  for (const child of childrenOf(part)) eachPart(child, fn)
}

/**
 * Returns true for stretchable limb strip sprites: exactly one anchor and a
 * 20x40 sprite rect (narrow or wide limb artwork).
 */
export function isLimb(part: BodyPart): boolean {
  return (
    part.anchors?.length === 1 && part.sprite?.w === 20 && part.sprite?.h === 40
  )
}

const baseLengths = new WeakMap<BodyPart, number>()

/** Records each limb's template origin-to-anchor length once (used to clamp stretch). */
export function registerLimbBaseLengths(part: BodyPart | undefined): void {
  eachPart(part, (p) => {
    if (isLimb(p) && !baseLengths.has(p))
      baseLengths.set(p, p.anchors![0].length())
  })
}

/** Returns the registered template length of a limb, or its current anchor length if unknown. */
export function limbBaseLength(part: BodyPart): number {
  return baseLengths.get(part) ?? part.anchors?.[0]?.length() ?? 0
}

/** Copies each parent anchor (by index) into the matching child's `pos`, recursively. */
export function syncAnchors(part: BodyPart): void {
  const children = childrenOf(part)
  if (part.anchors) {
    const count = Math.min(part.anchors.length, children.length)
    for (let i = 0; i < count; i++) children[i].pos = part.anchors[i].copy()
  }
  for (const child of children) syncAnchors(child)
}

const worldPositions = new WeakMap<BodyPart, Vec2>()
const worldRotations = new WeakMap<BodyPart, number>()

/** Recomputes cached world position/rotation for a part subtree from local transforms. */
export function updateWorlds(
  part: BodyPart,
  parentPos?: Vec2,
  parentRot = 0,
): void {
  const pos = parentPos
    ? parentPos.plus(rotate(posOf(part), parentRot))
    : posOf(part).copy()
  const rot = parentPos ? parentRot + rotOf(part) : rotOf(part)
  worldPositions.set(part, pos)
  worldRotations.set(part, rot)
  for (const child of childrenOf(part)) updateWorlds(child, pos, rot)
}

/** Synchronizes parent anchors to children and refreshes cached world transforms for an avatar. */
export function refreshAvatar(avatar: Avatar): void {
  if (!avatar.origin) return
  syncAnchors(avatar.origin)
  updateWorlds(avatar.origin)
}

/** Returns the cached world position of a part (falls back to local position before refresh). */
export function worldPos(part: BodyPart): Vec2 {
  return worldPositions.get(part) ?? posOf(part)
}

/** Returns the cached world rotation of a part (falls back to local rotation before refresh). */
export function worldRot(part: BodyPart): number {
  return worldRotations.get(part) ?? rotOf(part)
}

/** Returns the world position of `part.anchors[index]` using cached world transforms. */
export function anchorWorld(part: BodyPart, index: number): Vec2 {
  return worldPos(part).plus(rotate(part.anchors![index], worldRot(part)))
}
