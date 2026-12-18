import { RAD } from "./constants.js"
import {
  eachPart,
  isPart,
  PART_FIELDS,
  registerLimbBaseLengths,
} from "./parts.js"
import type { Avatar, BodyPart } from "./types.js"
import { Vec2 } from "./Vec2.js"

/**
 * Creates a fresh spriteless reference avatar in the default T-pose.
 * The root is the shadow/ground `origin` part, whose child is `torso`.
 * Geometry is in sheet pixels; each part's `origin` is relative to its sprite
 * top-left, `anchors` are child attachment pivots in child order, and limb
 * base lengths are registered for stretch clamping.
 */
export function templateAvatar(): Avatar {
  type OriginPart = NonNullable<Avatar["origin"]>
  type TorsoPart = NonNullable<OriginPart["torso"]>

  const limb = (pos: Vec2, rot = 0): BodyPart => ({
    sprite: { x: 40, y: 120, w: 20, h: 40 },
    origin: new Vec2(10, 8),
    pos,
    rot,
    z_index: 1,
    h_flip: false,
    anchors: [new Vec2(0, 18)],
  })

  const wideLimb = (pos: Vec2, rot = 0): BodyPart => ({
    sprite: { x: 60, y: 120, w: 20, h: 40 },
    origin: new Vec2(10, 9),
    pos,
    rot,
    z_index: 1,
    h_flip: false,
    anchors: [new Vec2(0, 15)],
  })

  const torso: TorsoPart = {
    sprite: { x: 0, y: 80, w: 40, h: 40 },
    origin: new Vec2(20, 20),
    pos: new Vec2(0, -52),
    rot: 0,
    z_index: 3,
    h_flip: false,
    anchors: [
      new Vec2(0, -14), // head
      new Vec2(-12, -12), // arm_l
      new Vec2(12, -12), // arm_r
      new Vec2(0, 4), // pelvis
    ],
  }

  torso.head = {
    sprite: { x: 0, y: 0, w: 80, h: 80 },
    origin: new Vec2(40, 60),
    pos: new Vec2(0, -14),
    rot: 0,
    z_index: 4,
    h_flip: false,
    anchors: [new Vec2(0, -20)], // face
    face: {
      sprite: { x: 100, y: 20, w: 40, h: 40 },
      origin: new Vec2(20, 20),
      pos: new Vec2(0, -20),
      rot: 0,
      z_index: 5,
      h_flip: false,
    },
  }

  torso.arm_l = {
    ...limb(new Vec2(-12, -12), 90 * RAD),
    hand_l: {
      sprite: { x: 80, y: 80, w: 40, h: 40 },
      origin: new Vec2(20, 13),
      pos: new Vec2(0, 18),
      rot: 0,
      z_index: 2,
      h_flip: false,
    },
  }

  torso.arm_r = {
    ...limb(new Vec2(12, -12), -90 * RAD),
    hand_r: {
      sprite: { x: 80, y: 80, w: 40, h: 40 },
      origin: new Vec2(20, 13),
      pos: new Vec2(0, 18),
      rot: 0,
      z_index: 2,
      h_flip: true,
    },
  }

  torso.pelvis = {
    sprite: { x: 0, y: 120, w: 40, h: 20 },
    origin: new Vec2(20, 2),
    pos: new Vec2(0, 4),
    rot: 0,
    z_index: 2,
    h_flip: false,
    anchors: [
      new Vec2(-6, 7), // leg_l1
      new Vec2(6, 7), // leg_r1
    ],
    leg_l1: {
      ...limb(new Vec2(-6, 7)),
      leg_l2: {
        ...wideLimb(new Vec2(0, 18)),
        foot_l: {
          sprite: { x: 120, y: 80, w: 40, h: 40 },
          origin: new Vec2(20, 24),
          pos: new Vec2(0, 15),
          rot: 0,
          z_index: 2,
          h_flip: false,
        },
      },
    },
    leg_r1: {
      ...limb(new Vec2(6, 7)),
      leg_l2: {
        ...wideLimb(new Vec2(0, 18)),
        foot_r: {
          sprite: { x: 120, y: 80, w: 40, h: 40 },
          origin: new Vec2(20, 24),
          pos: new Vec2(0, 15),
          rot: 0,
          z_index: 2,
          h_flip: true,
        },
      },
    },
  }

  const origin: OriginPart = {
    sprite: { x: 0, y: 0, w: 51, h: 9 },
    origin: new Vec2(25.5, 4.5),
    pos: new Vec2(100, 110),
    rot: 0,
    z_index: 0,
    h_flip: false,
    anchors: [new Vec2(0, -50)],
  }
  origin.torso = torso

  const avatar: Avatar = { origin }
  registerLimbBaseLengths(origin)
  return avatar
}

/**
 * Creates an avatar from the T-pose template and attaches the skin spritesheet
 * to body sprites and `./avatar-shadow.png` to the root origin sprite.
 * `source` may be a URL string or an already-loaded image.
 */
export function loadAvatar(source: string | HTMLImageElement): Avatar {
  const avatar = templateAvatar()
  const image =
    typeof source === "string"
      ? (() => {
          const img = new Image()
          img.src = source
          return img
        })()
      : source
  const shadow = new Image()
  shadow.src = "./avatar-shadow.png"
  eachPart(avatar.origin, (part) => {
    if (!part.sprite) return
    part.sprite.image = part === avatar.origin ? shadow : image
  })
  return avatar
}

/**
 * Internal recursive copy of frame data (pos, rot, z, flip, origin, sprite rect,
 * anchors and child parts) into a target part while preserving its image.
 */
function copyPose(target: BodyPart, source: BodyPart): void {
  target.pos = new Vec2(source.pos?.x ?? 0, source.pos?.y ?? 0)
  target.rot = source.rot ?? 0
  target.z_index = source.z_index
  target.h_flip = source.h_flip
  if (source.origin) target.origin = new Vec2(source.origin.x, source.origin.y)
  if (source.sprite) {
    target.sprite = {
      ...(target.sprite?.image ? { image: target.sprite.image } : {}),
      x: source.sprite.x,
      y: source.sprite.y,
      w: source.sprite.w,
      h: source.sprite.h,
    }
  }
  if (source.anchors)
    target.anchors = source.anchors.map(
      (anchor) => new Vec2(anchor.x, anchor.y),
    )

  for (const [key, child] of Object.entries(source)) {
    if (PART_FIELDS.has(key) || !isPart(child)) continue
    const targetChild = (target as Record<string, unknown>)[key]
    if (isPart(targetChild)) copyPose(targetChild, child)
  }
}

/**
 * Applies a frame to an avatar by copying relative pos/rot, anchors, z-index,
 * flip, origin and sprite rects into its existing parts. Sprite-sheet image
 * references on `avatar` are preserved.
 */
export function editAvatar(avatar: Avatar, frame: Avatar): void {
  if (!avatar.origin || !frame.origin) return
  copyPose(avatar.origin, frame.origin)
}

/**
 * Internal recursive serializer that turns a BodyPart subtree into plain JSON
 * data, zeroing the root origin position and dropping sprite `image` fields.
 */
