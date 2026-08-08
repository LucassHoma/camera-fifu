import { copyVector3 } from "../math.js";
import { CAMERA_CONFIG } from "../config.js";

/**
 * Mantém referência cacheada da bola para evitar buscas pesadas a cada frame.
 */
export class BallTracker {
  constructor() {
    this.ball = undefined;
    this.lastSearchTick = -CAMERA_CONFIG.ballSearchIntervalTicks;
    this.lastKnownLocation = undefined;
    this.lostForTicks = 0;
  }

  invalidate() {
    this.ball = undefined;
  }

  getSnapshot(dimension, currentTick, gracePeriodTicks) {
    if (this.ball?.isValid) {
      this.lostForTicks = 0;
      this.lastKnownLocation = copyVector3(this.ball.location, this.lastKnownLocation);

      return {
        available: true,
        location: this.lastKnownLocation,
        entity: this.ball,
        state: "tracked",
      };
    }

    this.ball = undefined;
    this.lostForTicks += CAMERA_CONFIG.updateIntervalTicks;

    const found = this.tryFindBall(dimension, currentTick);

    if (found) {
      this.lostForTicks = 0;
      this.lastKnownLocation = copyVector3(this.ball.location, this.lastKnownLocation);

      return {
        available: true,
        location: this.lastKnownLocation,
        entity: this.ball,
        state: "found",
      };
    }

    if (this.lastKnownLocation && this.lostForTicks <= gracePeriodTicks) {
      return {
        available: true,
        location: this.lastKnownLocation,
        entity: undefined,
        state: "grace",
      };
    }

    return {
      available: false,
      location: this.lastKnownLocation,
      entity: undefined,
      state: this.lastKnownLocation ? "lost" : "missing",
    };
  }

  tryFindBall(dimension, currentTick) {
    if (currentTick - this.lastSearchTick < CAMERA_CONFIG.ballSearchIntervalTicks) {
      return false;
    }

    this.lastSearchTick = currentTick;

    for (const entity of dimension.getEntities({ type: CAMERA_CONFIG.ballEntityType })) {
      this.ball = entity;
      return this.ball?.isValid ?? false;
    }

    return false;
  }

  watchEntityRemove(removedEntityId) {
    if (this.ball?.isValid && this.ball.id === removedEntityId) {
      this.invalidate();
    }
  }
}

export const ballTracker = new BallTracker();
