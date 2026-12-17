/** Canvas pixels per sheet pixel used for default rendering scale. */
export const PIX = 4

/** Degrees-to-radians multiplier. */
export const RAD = Math.PI / 180

/** Horizontal face offset (in sheet pixels) used when switching to side view. */
export const FACE_SIDE_OFFSET = 8

/** Sprite-sheet rect grid step in sheet pixels. */
export const SPRITE_GRID = 20

/** Default canvas background color for the demo/editor. */
export const DEFAULT_BACKGROUND = "#33465a"

/** Default hit radius (in sheet pixels) for editor interactions. */
export const DEFAULT_HIT_RADIUS = 6

/** Default seconds between animation frames. */
export const DEFAULT_FRAME_DELAY = 0.4

/**
 * Frozen collection of all default values exported by the library.
 * Access as `defaults.PIX`, `defaults.BACKGROUND`, etc.
 */
export const DEFAULTS: Readonly<{
  PIX: number,
  RAD: number,
  FACE_SIDE_OFFSET: number,
  SPRITE_GRID: number,
  BACKGROUND: string,
  HIT_RADIUS: number,
  FRAME_DELAY: number
}> = Object.freeze({
  PIX,
  RAD,
  FACE_SIDE_OFFSET,
  SPRITE_GRID,
  BACKGROUND: DEFAULT_BACKGROUND,
  HIT_RADIUS: DEFAULT_HIT_RADIUS,
  FRAME_DELAY: DEFAULT_FRAME_DELAY
})
