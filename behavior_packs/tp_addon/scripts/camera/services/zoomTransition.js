import { lerp } from "../math.js";

/** Transição suave apenas do FOV (zoom). */
export class ZoomTransition {
  constructor(initialFov) {
    this.displayFov = initialFov;
    this.snapNext = false;
  }

  reset(initialFov, snapNext = false) {
    this.displayFov = initialFov;
    this.snapNext = snapNext;
  }

  update(targetFov, easeSeconds, tickSeconds) {
    if (this.snapNext) {
      this.displayFov = targetFov;
      this.snapNext = false;
      return this.displayFov;
    }

    const step = Math.min(1, tickSeconds / easeSeconds);
    this.displayFov = lerp(this.displayFov, targetFov, step);

    if (Math.abs(this.displayFov - targetFov) < 0.05) {
      this.displayFov = targetFov;
    }

    return this.displayFov;
  }
}
