/**
 * Core public API for loading, decoding, playing, and rendering avatars.
 * For display-only apps, import from this module.
 */
export type { Avatar, BodyPart, Sprite } from "./types.js"
export type { PlayOptions } from "./player.js"

/** Default library constants (PIX, RAD, FACE_SIDE_OFFSET, SPRITE_GRID, BACKGROUND, HIT_RADIUS, FRAME_DELAY). */
export { DEFAULTS as defaults } from "./constants.js"

/** Compact frame codec: encodeFrames, decodeFrames. */
export * as frames from "./frame.js"

/** Loads the template T-pose avatar and attaches a spritesheet image (URL or loaded HTMLImageElement). */
export { loadAvatar } from "./avatar.js"

/** Applies single frames, plays animations, and draws avatars with position/scale/layer options. */
export { AvatarPlayer } from "./player.js"
