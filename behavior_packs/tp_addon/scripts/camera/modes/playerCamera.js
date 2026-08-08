import { BaseCameraMode } from "./baseMode.js";
import { computeBroadcastCameraTarget, getViewDirection, updateMovementDirection } from "../math.js";
import { ballTracker } from "../services/ballTracker.js";
import {
  createStablePlayerSelector,
  findCelebratingPlayer,
  findRefereePlayer,
  setStablePlayerTarget,
  updateStableNearBallTarget,
  resetStablePlayerSelector,
} from "../services/playerSelector.js";
import { CAMERA_CONFIG } from "../config.js";

export class PlayerCameraMode extends BaseCameraMode {
  constructor(settings = CAMERA_CONFIG.playerCamera) {
    super(settings);
    this.targetPlayer = undefined;
    this.stableSelector = createStablePlayerSelector(settings.targetHoldSeconds ?? 1.5);
  }

  onExit() {
    this.targetPlayer = undefined;
    resetStablePlayerSelector(this.stableSelector);
    this.debugContext = {};
  }

  assignTarget(player) {
    if (!player?.isValid) {
      return;
    }

    setStablePlayerTarget(this.stableSelector, player);
    this.targetPlayer = player;
  }

  resolveTargetPlayer(manager) {
    const celebrating = findCelebratingPlayer(manager.player.dimension);

    if (celebrating?.isValid) {
      setStablePlayerTarget(this.stableSelector, celebrating);
      this.targetPlayer = celebrating;
      return;
    }

    const snapshot = ballTracker.getSnapshot(
      manager.player.dimension,
      manager.currentTick,
      CAMERA_CONFIG.ballCamera.gracePeriodTicks
    );

    if (!snapshot.available || !snapshot.location) {
      const referee = findRefereePlayer(manager.player.dimension);

      if (referee?.isValid) {
        this.assignTarget(referee);
      }

      return;
    }

    const candidate = updateStableNearBallTarget(
      this.stableSelector,
      snapshot.location,
      manager.player.dimension
    );

    if (candidate?.isValid) {
      this.targetPlayer = candidate;
    }
  }

  computeTarget(manager) {
    this.resolveTargetPlayer(manager);

    if (!this.targetPlayer?.isValid) {
      this.debugContext.targetName = "none";
      this.debugContext.ballState = "no-target";
      return manager.getLastTarget();
    }

    const celebrating = findCelebratingPlayer(manager.player.dimension);

    this.debugContext.targetName = this.targetPlayer.name;
    this.debugContext.ballState = celebrating?.isValid
      ? "celebration-follow"
      : "player-follow";
    this.debugContext.presetId = undefined;

    const playerLocation = this.targetPlayer.location;
    const viewDir = getViewDirection(this.targetPlayer);
    const direction = updateMovementDirection(playerLocation, this.state, {
      minDeltaSquared: this.settings.minMovementDeltaSquared ?? 0.008,
      directionSmoothFactor: this.settings.directionSmoothFactor ?? 0.08,
      viewDirection: { x: viewDir.x, z: viewDir.z },
      viewBlend: this.settings.viewDirectionBlend ?? 0.6,
    });

    return computeBroadcastCameraTarget(playerLocation, direction, this.settings);
  }
}
