# Avatar Library

A small JavaScript avatar library for loading sprite skins, decoding compact animation frames, playing frames, and drawing avatars on a canvas.

The documentation below assumes the library is already compiled to JavaScript and copied/available directly in a `lib/` folder next to your application code:

```text
lib/
  index.js       # minimal public API for apps that load + display avatars
  extras.js      # editor/interaction helpers (not needed for display-only apps)
  types.js       # (types are compile-time only; no runtime exports)
  constants.js   # default values
  avatar.js      # templateAvatar, loadAvatar, editAvatar
  frame.js       # compact frame encode/decode
  player.js      # AvatarPlayer for applying/playing frames
  render.js      # drawAvatar
  parts.js       # BodyPart-tree and transform helpers
```

Import from `./lib/index.js` for normal display/animation use, and optionally from `./lib/extras.js` for editor/interaction tooling. The library is browser-oriented (uses `Image`, `HTMLCanvasElement`, and canvas 2D).

---

# Core API (`lib/index.js`)

`index.js` is intentionally small and centered on `AvatarPlayer.play`. It exports:

| Export               | Kind     | Purpose                                                                                                         |
| -------------------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `loadAvatar(source)` | function | Create an avatar with the default T-pose and attach a skin image (URL or loaded `HTMLImageElement`).            |
| `AvatarPlayer`       | class    | Apply a frame or play frame lists, and draw the avatar with position/scale/layer options.                       |
| `frames`             | object   | `encodeFrames` and `decodeFrames` for the newline-delimited compact frame format.                               |
| `defaults`           | object   | Default constants (`PIX`, `RAD`, `FACE_SIDE_OFFSET`, `SPRITE_GRID`, `BACKGROUND`, `HIT_RADIUS`, `FRAME_DELAY`). |

Types: `Avatar`, `BodyPart`, `Sprite`, `PlayOptions`.

`drawAvatar` is an internal/low-level renderer used by the player; if you need manual canvas drawing (for example in the editor), it is available as `extras.render.drawAvatar`. `AvatarPlayer` has only `play(frames, options?)`: pass a one-element list to apply/draw a static frame and stop any animation.

## Data model

```ts
type Sprite = { image?: HTMLImageElement, x: number, y: number, w: number, h: number }

type BodyPart = {
  sprite?: Sprite           // rect on the spritesheet; image is cached per skin
  origin?: Vec2             // pivot/center of rotation in sprite pixels
  pos?: Vec2                // local position relative to parent's origin
  rot?: number              // local rotation in radians
  z_index: number
  h_flip: boolean
  anchors?: Vec2[]          // child attachment pivots, relative to this part's origin
}

type Avatar = {
  origin?: BodyPart & {        // shadow/ground root (sprite ./avatar-shadow.png, 30% opacity)
    torso?: BodyPart & { ...children... }
  }
}
```

All model geometry is in **sheet pixels**. Rendering scales it by the play/draw `scale` option (default `defaults.PIX`).

- Child parts are extra properties on a `BodyPart` (not inside `sprite`/`anchors`).
- Child order matches the parent's `anchors` order: a child's `pos` is its first pivot and equals the parent's anchor at the same index.
- `origin` is the root ground/shadow part (loaded from `./avatar-shadow.png`, drawn at 30% opacity); `torso` is its child, so torso `pos` can move independently for poses like squatting while the shadow stays put.
- The compact frame format stores the root `origin` position as `(0, 0)` so frames are relative to the avatar origin; torso `pos`/`rot` are normal frame data.
- Applying frames preserves the avatar's skin `image`; only transforms, anchors, z-indices, flips, and sprite rects are copied.

## Quick start: load and draw with the player

```ts
import { loadAvatar, AvatarPlayer, frames, defaults } from "./lib/index.js"

const canvas = document.querySelector("#avatar") as HTMLCanvasElement
const ctx = canvas.getContext("2d")!

const image = new Image()
image.src = "./avatar-sheet-2.png"
await image.decode()

const avatar = loadAvatar(image)
const player = new AvatarPlayer(avatar, ctx)

const [frame] = frames.decodeFrames(
  await (await fetch("./one-frame.txt")).text(),
)
player.play([frame], {
  scale: defaults.PIX,
  x: 0,
  y: 0,
  background: defaults.BACKGROUND, // omit for transparent/overlay drawing
})
```

`loadAvatar("./avatar-sheet-2.png")` also accepts a URL string, but drawing only works once the image has loaded. Passing an already-loaded image or awaiting `img.decode()` is recommended.

## `AvatarPlayer.play(frames, options?)`

`frames` is always an `Avatar[]`. Everything needed to display a pose/animation is passed here:

```ts
const player = new AvatarPlayer(avatar, ctx)

// Static single frame: applies + draws once, stops running animation.
player.play([frame])

// Animation: frame 0 is drawn immediately, then next frames after delay seconds.
const animation = frames.decodeFrames(
  await (await fetch("./walk.frames")).text(),
)
player.play(animation, {
  delay: 0.1, // seconds between frames (default defaults.FRAME_DELAY)
  loop: true, // default true; false stops on the last frame
  x: 0,
  y: 0,
  scale: defaults.PIX,
  z_index: 0, // absolute render layer when sharing a canvas
  background: defaults.BACKGROUND,
  onFrame: () => {}, // optional hook after each applied/drawn frame
})

player.stop() // cancel timer, leave current pose shown
console.log(player.playing) // true while a timed animation is running
```

### `PlayOptions`

| Option       | Type                       | Description                                                                                                                                     |
| ------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `delay`      | `number`                   | Seconds between animation frames; default `defaults.FRAME_DELAY` (`0.1`).                                                                       |
| `loop`       | `boolean`                  | Repeat from frame 0 after the last frame; default `true`.                                                                                       |
| `ctx`        | `CanvasRenderingContext2D` | Optional target context override; constructor context is used otherwise.                                                                        |
| `x`, `y`     | `number`                   | Absolute canvas-pixel position of the avatar origin (shadow/ground root). If omitted, it stays at `origin.pos * PIX`; scaling does not move it. |
| `scale`      | `number`                   | Canvas pixels per sheet pixel for character proportions around the avatar origin; default `defaults.PIX`.                                       |
| `z_index`    | `number`                   | Absolute layer for ordering multiple players sharing one canvas (higher draws later/on top).                                                    |
| `background` | `string`                   | Optional canvas-wide background fill color for scene redraws. Set on one player per canvas.                                                     |
| `onFrame`    | `() => void`               | Callback invoked after each applied/drawn frame.                                                                                                |

Render options (`x`, `y`, `scale`, `z_index`, `background`) persist on the player across subsequent frames and `play()` calls unless overridden. `x`/`y` are absolute canvas pixels; increasing `scale` grows the character around the avatar origin without moving the origin itself. Passing `ctx` to the constructor or to `play()` makes the player draw automatically; without a context it only applies frames and calls `onFrame`.

Behavior details:

- One-element list (`play([frame])`): applies immediately, draws once, and stops any animating player.
- Multiple frames: first frame drawn immediately, next frame after `delay` seconds; `loop: true` repeats from 0.
- Empty frame array: stops any running animation and leaves the current pose as-is.
- Calling `stop()` leaves the current pose visible.
- Face clipping, sprite caches, and canvas transform composition are handled by the internal renderer.
- All playing players share one animation clock/tick, so players started together stay frame-synchronized; no manual update calls are needed.

## Draw multiple avatars / sizes on one canvas

Create one player per avatar, all sharing the same `ctx.canvas`. Players register themselves on that canvas; any player redraw/render redraws all registered players ordered by their absolute `z_index` (higher on top). Playback timing is coordinated by a shared animation tick, so multiple players stay synced automatically:

```ts
const skinA = loadAvatar(await loadImage("./skin-a.png"))
const skinB = loadAvatar(await loadImage("./skin-b.png"))

const playerA = new AvatarPlayer(skinA, ctx)
const playerB = new AvatarPlayer(skinB, ctx)

playerA.play([frameA], {
  scale: 3,
  x: 120, // avatar origin in canvas pixels (unaffected by scale)
  y: 180,
  z_index: 1,
  background: "#223344",
})
playerB.play([frameB], {
  scale: 2,
  x: 320, // avatar origin stays here even though scale differs
  y: 180,
  z_index: 2,
})
```

Notes:

- `background` fills the whole canvas once per scene redraw; set it on one player per canvas (omitting it lets you manage clearing/compositing yourself).
- `z_index` is a player/avatar-level absolute layer. Individual body-part `z_index` values still sort parts inside each avatar.
- Sprite crops and alpha masks are cached per image/canvas, so multiple skins and avatars work independently.
- For custom/editor rendering with explicit transforms or manual clearing, use `extras.render.drawAvatar(ctx, avatar, options)`.

## Save/encode frames

```ts
import { frames } from "./lib/index.js"

const oneLine = frames.encodeFrames([avatar]) // single avatar -> one compact line
const manyLines = frames.encodeFrames([frameA, frameB]) // newline-delimited frames

const [frame] = frames.decodeFrames(oneLine) // single-frame array -> first frame
const list = frames.decodeFrames(manyLines) // ignores blank lines
```

The compact format:

- has keys/quotes omitted and uses `;`/`,` delimiters,
- rounds numbers to 4 decimal places,
- stores one part per token with its key and parent index, so extra body parts/props in the tree work without a fixed schema,
- stores root `origin` position as `0,0` and omits sprite texture images; torso position is preserved so torso motion (e.g. squatting) animates relative to the shadow.

Malformed input throws an `Error`. There is no legacy JSON fallback.

## Defaults

```ts
defaults.PIX // 4   canvas pixels per sheet pixel
defaults.RAD // π/180 (degrees -> radians)
defaults.FACE_SIDE_OFFSET // 8   face horizontal offset in sheet pixels for side view
defaults.SPRITE_GRID // 20  sheet-rect grid step
defaults.BACKGROUND // "#33465a"
defaults.HIT_RADIUS // 6   editor hit radius in sheet pixels
defaults.FRAME_DELAY // 0.1 seconds between animation frames
```

---

# Extras API (`lib/extras.js`)

`extras.js` is for editor tools and direct rig/tree manipulation. It is **not** required for a display-only app. It is grouped into a few objects to keep the API scalable.

```ts
import * as extras from "./lib/extras.js"
```

## Exports at a glance

- `extras.Vec2` — the small vector class used by the model.
- `extras.parts` — tree traversal and anchor/limb helpers.
- `extras.world` — rotation, cached world transforms, and world anchor positions.
- `extras.poses` — template creation and frame application.
- `extras.render` — low-level `drawAvatar(ctx, avatar, options)` and `spriteAlphaAt(part, p)` for custom canvas rendering/hit testing.

## `extras.parts`

| Member                     | Signature          | Description                                                                                                                      |
| -------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `childrenOf(part)`         | `BodyPart[]`       | Direct child body parts in insertion order (matching `part.anchors` order).                                                      |
| `parentOf(avatar, target)` | `BodyPart \| null` | Finds the parent of `target` in the avatar tree, or `null` for root.                                                             |
| `partName(avatar, target)` | `string`           | Returns the property key of `target` (`"origin"`, `"torso"`, `"head"`, `"arm_l"`, or a custom prop key).                         |
| `avatarParts(avatar)`      | `BodyPart[]`       | Pre-order list of all parts in the avatar tree.                                                                                  |
| `isLimb(part)`             | `boolean`          | True for stretchable limb sprites: `anchors.length === 1` and sprite `w === 20 && h === 40`.                                     |
| `limbBaseLength(part)`     | `number`           | Template pivot length (origin to single anchor) captured for limbs; stretch is clamped to `[0, 1]` of this.                      |
| `refreshAvatar(avatar)`    | `void`             | Syncs parent anchors into child positions and recomputes cached world transforms. Call before world/alpha queries after editing. |

## `extras.world`

| Member                     | Signature | Description                                                                        |
| -------------------------- | --------- | ---------------------------------------------------------------------------------- |
| `rotate(v, angle)`         | `Vec2`    | Rotates a vector by `angle` radians.                                               |
| `worldPos(part)`           | `Vec2`    | Cached world position; valid only after `refreshAvatar` (falls back to local pos). |
| `worldRot(part)`           | `number`  | Cached world rotation; valid only after `refreshAvatar` (falls back to local rot). |
| `anchorWorld(part, index)` | `Vec2`    | World space position of `part.anchors[index]` using cached transforms.             |

**Important:** edit `pos`/`rot`/`anchors`, then call `extras.parts.refreshAvatar(avatar)` before calling `worldPos`, `worldRot`, `anchorWorld`, or `spriteAlphaAt`.

## `extras.poses`

| Member                      | Signature | Description                                                                                                                                                 |
| --------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `templateAvatar()`          | `Avatar`  | Fresh spriteless T-pose avatar rooted at the shadow `origin` part, with all default sprite rects, pivots, anchors, z-indices, flips, and limb base lengths. |
| `editAvatar(avatar, frame)` | `void`    | Copies a frame's relative pos/rot/anchors/z-index/flip/sprite-rect/origin into `avatar`, preserving its skin image references.                              |

## `extras.render`

| Member                              | Signature | Description                                                                                                                                                                                                                        |
| ----------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drawAvatar(ctx, avatar, options?)` | `void`    | Low-level canvas renderer. Options: `scale` (relative geometry only), `x`/`y` (absolute canvas-pixel avatar origin; default `origin.pos * PIX`), `background`. Composes with the active canvas transform and updates caches first. |
| `spriteAlphaAt(part, p)`            | `boolean` | True if model-space point `p` lands on an opaque pixel of `part`'s sprite (respects flip/transform). Requires `refreshAvatar`.                                                                                                     |

Use this only when you need manual rendering (e.g. editor UI, custom transforms, or drawing alongside non-player canvas content). For normal display/animation, use `AvatarPlayer.play`. For multiple players sharing a canvas through `play`, use each player's `z_index` option.

## Editor examples

### Find/select a part and tweak its sprite rect

```ts
import * as extras from "./lib/extras.js"
import * as lib from "./lib/index.js"

const parts = extras.parts.avatarParts(avatar)
const hand = parts.find(
  (part) => extras.parts.partName(avatar, part) === "hand_l",
)
if (hand?.sprite) {
  hand.sprite.x = 100 // actual sheet pixels; inspector grid value = x / lib.defaults.SPRITE_GRID
  hand.z_index = 4
}
```

### Refresh, hit-test in model coordinates, and inspect anchors

```ts
extras.parts.refreshAvatar(avatar)
const p = new extras.Vec2(
  ((clientX - rect.left) * (canvas.width / rect.width)) / lib.defaults.PIX,
  ((clientY - rect.top) * (canvas.height / rect.height)) / lib.defaults.PIX,
)

const hitPart = extras.parts
  .avatarParts(avatar)
  .find((part) => extras.render.spriteAlphaAt(part, p))

const limb = avatar.origin!.torso!.arm_l!
const limbOrigin = extras.world.worldPos(limb)
const elbowPivot = extras.world.anchorWorld(limb, 0)
```

### Stretch/rotate a limb and move its child

```ts
const limb = avatar.origin!.torso!.arm_l!
const child = extras.parts.childrenOf(limb)[0] // hand_l
extras.parts.refreshAvatar(avatar)

const base = extras.parts.limbBaseLength(limb)
const origin = extras.world.worldPos(limb)
const dir = target.minus(origin)
const len = Math.max(0, Math.min(base, dir.length()))

limb.rot = Math.atan2(dir.y, dir.x) - Math.PI / 2
limb.anchors![0] = new extras.Vec2(0, len)
if (child) child.pos = new extras.Vec2(0, len)

extras.parts.refreshAvatar(avatar) // syncs children and updates world cache
```

### Reset to T-pose / encode

```ts
import * as lib from "./lib/index.js"

extras.poses.editAvatar(avatar, extras.poses.templateAvatar())
const encoded = lib.frames.encodeFrames([avatar])
```

## Agent-oriented invariants

1. `part.pos` is relative to the parent's origin; `part.origin` is relative to the sprite's top-left; `part.anchors` are relative to `part.pos`. The avatar tree root is `origin` (shadow/ground), whose child is `torso`.
2. A parent's `anchors[i]` is the attachment pivot for `childrenOf(parent)[i]`; `refreshAvatar` syncs parent anchors into child `pos`.
3. `worldPos`/`worldRot` are caches. After any mutation to `pos`, `rot`, or `anchors`, call `refreshAvatar(avatar)` before querying transforms or alpha hit tests.
4. Limbs are identified by `isLimb(part)`; their single anchor is their second pivot (and the next child's first pivot). Stretch is `actualLength / limbBaseLength(part)` clamped to `0..1`; thickness/caps do not scale.
5. The face is only visible where the head sprite is opaque; `AvatarPlayer.play` / `extras.render.drawAvatar` handle this clipping automatically using the head mask.
6. `templateAvatar()`/`loadAvatar()` register limb base lengths in a `WeakMap` keyed by `BodyPart`; use `editAvatar` on an existing loaded avatar rather than replacing parts if you want base lengths preserved.
7. `h_flip` mirrors rigid sprites around their origin; when mirroring a part, mirror its anchor handles too if any (e.g. right foot toe handle).
