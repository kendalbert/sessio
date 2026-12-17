import { Vec2 } from "./Vec2.js"

/** Rectangular crop on the avatar spritesheet, in sheet pixels, with optional texture image. */
export type Sprite = {
  image?: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
}

/**
 * One avatar body part / prop. Child body parts are stored as additional
 * object properties (keys not listed in `PART_FIELDS`), in the same order as
 * `anchors`. `pos`/`rot` are local to the parent, `origin` is relative to the
 * sprite top-left, and `anchors` are child attachment pivots relative to this
 * part's origin.
 */
export type BodyPart = {
  sprite?: Sprite,
  origin?: Vec2,
  pos?: Vec2,
  rot?: number,
  z_index: number,
  h_flip: boolean,
  anchors?: Vec2[],
}

/**
 * Avatar tree rooted at `origin` (the shadow/ground body part), which contains
 * `torso` and the default limbs, face, pelvis and feet.
 */
export type Avatar = {
  origin?: BodyPart & {
    torso?: BodyPart & {
      head?: BodyPart & {
        face?: BodyPart,
      },

      arm_l?: BodyPart & {
        hand_l?: BodyPart,
      },
      arm_r?: BodyPart & {
        hand_r?: BodyPart,
      },

      pelvis?: BodyPart & {
        leg_l1?: BodyPart & {
          leg_l2?: BodyPart & {
            foot_l?: BodyPart,
          },
        },
        leg_r1?: BodyPart & {
          leg_l2?: BodyPart & {
            foot_r?: BodyPart,
          },
        },
      }
    }
  }
}
