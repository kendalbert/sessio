// Simple util class that's simpler and more specialized than THREE.Vector2 where needed
export class Vec2 {
  x: number
  y: number

  /** Creates a vector from x and y components. */
  constructor(x: number, y: number) {
    this.x = x
    this.y = y
  }

  /** Returns a new vector equal to this + other. */
  plus(other: Vec2): Vec2 {
    return new Vec2(this.x + other.x, this.y + other.y)
  }

  /** Returns a new vector equal to this - other. */
  minus(other: Vec2): Vec2 {
    return new Vec2(this.x - other.x, this.y - other.y)
  }

  /** Returns a new vector scaled by `factor`. */
  times(factor: number): Vec2 {
    return new Vec2(this.x * factor, this.y * factor)
  }

  /** Returns a new vector divided component-wise by `factor`. */
  dividedBy(factor: number): Vec2 {
    return this.times(1.0 / factor)
  }

  /** Clamps each component to the inclusive range between `from` and `to`. */
  clamp(from: Vec2, to: Vec2): Vec2 {
    return new Vec2(
      Math.max(from.x, Math.min(to.x, this.x)),
      Math.max(from.y, Math.min(to.y, this.y)),
    )
  }

  /** Returns true when both components are exactly equal. */
  equals(other: Vec2): boolean {
    return this.x === other.x && this.y === other.y
  }

  /** Returns the Euclidean length of the vector. */
  length(): number {
    return Math.hypot(this.x, this.y)
  }

  /** Returns the Euclidean distance to `other`. */
  distance(other: Vec2): number {
    return this.minus(other).length()
  }

  /** Returns a unit vector in the same direction. */
  normal(): Vec2 {
    return this.dividedBy(this.length())
  }

  /** Returns a unit vector at angle `theta` radians. */
  static atAngle(theta: number): Vec2 {
    return new Vec2(Math.cos(theta), Math.sin(theta))
  }

  /** Returns an independent copy of this vector. */
  copy(): Vec2 {
    return new Vec2(this.x, this.y)
  }
}
