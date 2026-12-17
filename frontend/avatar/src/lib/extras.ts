/**
 * Editor/interaction helpers for direct Avatar/BodyPart tree manipulation.
 * Not part of the minimal rendering API; import from this module when editing
 * poses, hit-testing parts, or inspecting rig internals.
 */

import { editAvatar, templateAvatar } from "./avatar.js"
import {
  anchorWorld,
  avatarParts,
  childrenOf,
  isLimb,
  limbBaseLength,
  parentOf,
  partName,
  refreshAvatar,
  rotate,
  worldPos,
  worldRot,
} from "./parts.js"
import { drawAvatar, spriteAlphaAt } from "./render.js"
import { Vec2 } from "./Vec2.js"

export type { DrawOptions } from "./render.js"

/** 2D vector class used by the avatar model and transform helpers. */
export { Vec2 }

/** BodyPart tree traversal and anchor/limb helpers. */
export const parts = {
  /** Direct child parts in insertion order (matching parent anchor indices). */
  childrenOf,
  /** Finds the parent BodyPart of a target part, or null for root/missing parts. */
  parentOf,
  /** Returns a part's property key/name in the avatar tree ("origin", "torso", "head", ...). */
  partName,
  /** Pre-order array of all BodyParts in an avatar tree. */
  avatarParts,
  /** True for stretchable 20x40 sprite limbs with exactly one anchor. */
  isLimb,
  /** Registered template length of a limb (origin to anchor) for stretch clamping. */
  limbBaseLength,
  /** Runs syncAnchors + updateWorlds on the avatar root; call before world/alpha queries. */
  refreshAvatar,
}

/** Cached world-space transform and anchor helpers. */
export const world = {
  /** Rotates a Vec2 by an angle in radians. */
  rotate,
  /** Cached world position of a part (valid after refreshAvatar). */
  worldPos,
  /** Cached world rotation of a part (valid after refreshAvatar). */
  worldRot,
  /** World-space position of a part anchor by index (valid after refreshAvatar). */
  anchorWorld,
}

/** Pose/template utilities. */
export const poses = {
  /** Creates a fresh spriteless T-pose avatar with default geometry and anchors. */
  templateAvatar,
  /** Copies a frame's relative transforms/anchors/sprite rects into an existing avatar, preserving its image. */
  editAvatar,
}

/** Low-level rendering and sprite-hit helpers for custom/editor views. */
export const render = {
  /** Draws an avatar directly to a 2D canvas context with explicit draw options. */
  drawAvatar,
  /** True when a model-space point hits an opaque pixel of a part's sprite (call refreshAvatar first). */
  spriteAlphaAt,
}
