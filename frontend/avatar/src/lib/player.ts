import { editAvatar } from "./avatar.js"
import { DEFAULT_FRAME_DELAY, PIX } from "./constants.js"
import { drawAvatar } from "./render.js"
import type { Avatar } from "./types.js"

/** Options for `AvatarPlayer.play()`. */
export type PlayOptions = {
  /** Seconds between frames (default `DEFAULT_FRAME_DELAY` = 0.1). */
  delay?: number
  /** Whether to repeat from frame 0 after the last frame (default true). */
  loop?: boolean
  /** Optional callback invoked after each applied/drawn frame. */
  onFrame?: () => void
  /** Target canvas 2D context; overrides the constructor context when provided. */
  ctx?: CanvasRenderingContext2D
  /** Absolute canvas X of the avatar origin; defaults to `origin.pos.x * PIX`. */
  x?: number
  /** Absolute canvas Y of the avatar origin; defaults to `origin.pos.y * PIX`. */
  y?: number
  /** Canvas pixels per sheet pixel for character proportions (default `PIX` = 4). */
  scale?: number
  /** Absolute render layer used to order multiple players sharing a canvas. */
  z_index?: number
  /** Optional canvas-wide background fill color for scene redraws. */
  background?: string
}

/**
 * Applies a list of frames to an avatar, optionally drawing to a canvas
 * context. A one-element list applies+draws once and stops playback.
 * All playing avatars share one animation-frame clock so they stay synced.
 */
export class AvatarPlayer {
  private static scenes = new WeakMap<HTMLCanvasElement, Set<AvatarPlayer>>()
  private static active = new Set<AvatarPlayer>()
  private static raf = 0

  private avatar: Avatar
  private ctx?: CanvasRenderingContext2D
  private onFrame?: () => void
  private playingFlag = false
  private frames: Avatar[] = []
  private index = 0
  private delayMs = DEFAULT_FRAME_DELAY * 1000
  private loop = true
  private nextFrameAt?: number
  private x?: number
  private y?: number
  private scale = PIX
  private zIndex = 0
  private background?: string
  private sceneCanvas?: HTMLCanvasElement

  /** Creates a player for `avatar`; pass `ctx` to let `play()` draw automatically. */
  constructor(avatar: Avatar, ctx?: CanvasRenderingContext2D) {
    this.avatar = avatar
    this.ctx = ctx
  }

  /** True while a timed multi-frame animation is running. */
  get playing(): boolean {
    return this.playingFlag
  }

  /**
   * Stops any running animation, applies a frame list, and draws through the
   * configured canvas context. Empty input stops playback; one element applies
   * statically. Render options persist for subsequent frames/calls unless overridden.
   */
  play(frames: Avatar[], options: PlayOptions = {}): void {
    this.stop()
    if (options.ctx) this.setContext(options.ctx)
    if (options.onFrame) this.onFrame = options.onFrame
    if (options.x !== undefined) this.x = options.x
    if (options.y !== undefined) this.y = options.y
    if (options.scale !== undefined) this.scale = options.scale
    if (options.z_index !== undefined) this.zIndex = options.z_index
    if (options.background !== undefined) this.background = options.background
    const delay = options.delay ?? DEFAULT_FRAME_DELAY
    const loop = options.loop ?? true

    if (!frames.length) return
    if (frames.length === 1) {
      editAvatar(this.avatar, frames[0])
      this.render()
      return
    }
    this.frames = frames
    this.index = 0
    this.delayMs = Math.max(0, delay) * 1000
    this.loop = loop
    this.playingFlag = true
    this.nextFrameAt = undefined
    this.showCurrent()
    AvatarPlayer.active.add(this)
    AvatarPlayer.schedule()
  }

  /** Cancels playback, leaving the current pose shown. */
  stop(): void {
    this.playingFlag = false
    this.frames = []
    this.index = 0
    this.nextFrameAt = undefined
    AvatarPlayer.active.delete(this)
    if (!AvatarPlayer.active.size && AvatarPlayer.raf) {
      cancelAnimationFrame(AvatarPlayer.raf)
      AvatarPlayer.raf = 0
    }
  }

  /** Switches drawing target canvas and updates scene registration. */
  private setContext(ctx: CanvasRenderingContext2D): void {
    if (this.sceneCanvas) {
      AvatarPlayer.scenes.get(this.sceneCanvas)?.delete(this)
    }
    this.ctx = ctx
    this.registerScene()
  }

  /** Registers this player in the shared draw order for its target canvas. */
  private registerScene(): void {
    if (!this.ctx) return
    const canvas = this.ctx.canvas
    let scene = AvatarPlayer.scenes.get(canvas)
    if (!scene) {
      scene = new Set()
      AvatarPlayer.scenes.set(canvas, scene)
    }
    scene.add(this)
    this.sceneCanvas = canvas
  }

  /** Redraws all registered players on a canvas ordered by absolute z_index. */
  private static renderScene(canvas: HTMLCanvasElement): void {
    const scene = AvatarPlayer.scenes.get(canvas)
    if (!scene) return
    const players = [...scene].filter((player) => player.ctx?.canvas === canvas)
    if (!players.length) return
    players.sort((a, b) => a.zIndex - b.zIndex)
    const background = players.find(
      (player) => player.background !== undefined,
    )?.background
    for (let i = 0; i < players.length; i++) {
      const player = players[i]
      drawAvatar(player.ctx!, player.avatar, {
        scale: player.scale,
        x: player.x,
        y: player.y,
        background: i === 0 ? background : undefined,
      })
    }
  }

  /** Requests one shared animation frame when any player is playing. */
  private static schedule(): void {
    if (!AvatarPlayer.raf && AvatarPlayer.active.size) {
      AvatarPlayer.raf = requestAnimationFrame(AvatarPlayer.tick)
    }
  }

  /** Advances every due player on one shared clock, then redraws each affected canvas once. */
  private static tick(time: number): void {
    AvatarPlayer.raf = 0
    const canvases = new Set<HTMLCanvasElement>()
    const callbacks = new Set<AvatarPlayer>()

    for (const player of [...AvatarPlayer.active]) {
      if (!player.playingFlag) {
        AvatarPlayer.active.delete(player)
        continue
      }
      if (player.nextFrameAt === undefined) {
        // Align all players started between animation frames to the same clock.
        player.nextFrameAt = time + player.delayMs
        continue
      }
      if (time < player.nextFrameAt) continue

      // Skip missed frames after tab suspension instead of catching up rapidly.
      const steps =
        player.delayMs > 0
          ? 1 + Math.floor((time - player.nextFrameAt) / player.delayMs)
          : 1
      let finished = false
      if (player.loop) {
        player.index = (player.index + steps) % player.frames.length
      } else {
        const next = player.index + steps
        if (next >= player.frames.length) {
          player.index = player.frames.length - 1
          finished = true
        } else {
          player.index = next
        }
      }
      editAvatar(player.avatar, player.frames[player.index])
      if (finished) {
        player.playingFlag = false
        player.frames = []
        player.index = 0
        player.nextFrameAt = undefined
        AvatarPlayer.active.delete(player)
      } else if (player.delayMs > 0) {
        player.nextFrameAt += steps * player.delayMs
      } else {
        player.nextFrameAt = time
      }
      if (player.ctx) canvases.add(player.ctx.canvas)
      callbacks.add(player)
    }

    for (const canvas of canvases) AvatarPlayer.renderScene(canvas)
    for (const player of callbacks) player.onFrame?.()
    if (AvatarPlayer.active.size) AvatarPlayer.schedule()
  }

  /** Applies the current frame index and redraws the canvas scene. */
  private showCurrent(): void {
    editAvatar(this.avatar, this.frames[this.index])
    this.render()
  }

  /** Draws the scene (when a context exists) and invokes the frame callback. */
  private render(): void {
    if (this.ctx) {
      this.registerScene()
      AvatarPlayer.renderScene(this.ctx.canvas)
    }
    this.onFrame?.()
  }
}
