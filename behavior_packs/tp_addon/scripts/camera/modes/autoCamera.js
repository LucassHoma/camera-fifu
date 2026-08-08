import { BaseCameraMode } from "./baseMode.js";
import { BallCameraMode } from "./ballCamera.js";
import { PlayerCameraMode } from "./playerCamera.js";
import { ballTracker } from "../services/ballTracker.js";
import { findCelebratingPlayer, findNearestPlayerToBall, findRefereePlayer } from "../services/playerSelector.js";
import { distanceSquared } from "../math.js";
import { CAMERA_CONFIG } from "../config.js";

/**
 * Câmera 1 — diretor automático.
 * - Gol/comemoração → segue artilheiro (Câmera 3)
 * - Jogador perto da bola → segue jogador (Câmera 3)
 * - Demais casos → visão fixa na bola (Câmera 2)
 */
export class AutoCameraMode extends BaseCameraMode {
  constructor(settings = CAMERA_CONFIG.autoCamera) {
    super(settings);
    this.ballMode = new BallCameraMode(CAMERA_CONFIG.ballCamera);
    this.playerMode = new PlayerCameraMode(CAMERA_CONFIG.playerCamera);
    this.activeSubMode = "ball";
    this.celebrateCutUntilTick = 0;
    this.lastDirectorCheckTick = -9999;
    this.nearBallPlayerId = undefined;
    this.nearBallSinceTick = 0;
    this.playerNearBallReady = false;
  }

  onExit(manager) {
    this.playerMode.onExit();
    this.debugContext = {};
  }

  getActiveSubMode() {
    return this.activeSubMode;
  }

  getDirectorSettings() {
    return this.settings.director ?? CAMERA_CONFIG.autoCamera.director ?? {};
  }

  updatePlayerNearBallHold(manager) {
    const director = this.getDirectorSettings();
    const holdTicks = Math.round((director.playerNearBallHoldSeconds ?? 2) * 20);
    const nearDistance = director.playerNearBallDistance ?? 14;
    const nearDistanceSquared = nearDistance * nearDistance;

    const snapshot = ballTracker.getSnapshot(
      manager.player.dimension,
      manager.currentTick,
      this.settings.gracePeriodTicks ?? CAMERA_CONFIG.ballCamera.gracePeriodTicks
    );

    if (!snapshot.available || !snapshot.location) {
      this.nearBallPlayerId = undefined;
      this.nearBallSinceTick = 0;
      this.playerNearBallReady = false;
      return;
    }

    const nearest = findNearestPlayerToBall(snapshot.location, manager.player.dimension);

    if (!nearest?.isValid) {
      this.nearBallPlayerId = undefined;
      this.nearBallSinceTick = 0;
      this.playerNearBallReady = false;
      return;
    }

    const distSquared = distanceSquared(nearest.location, snapshot.location);

    if (distSquared > nearDistanceSquared) {
      this.nearBallPlayerId = undefined;
      this.nearBallSinceTick = 0;
      this.playerNearBallReady = false;
      return;
    }

    if (this.nearBallPlayerId !== nearest.id) {
      this.nearBallPlayerId = nearest.id;
      this.nearBallSinceTick = manager.currentTick;
      this.playerNearBallReady = false;
      return;
    }

    this.playerNearBallReady = manager.currentTick - this.nearBallSinceTick >= holdTicks;
  }

  pickSubMode(manager) {
    const director = this.getDirectorSettings();
    const celebrating = findCelebratingPlayer(manager.player.dimension);

    if (celebrating?.isValid) {
      const cutSeconds = director.celebrateCutSeconds ?? 5;
      this.celebrateCutUntilTick = manager.currentTick + cutSeconds * 20;
      this.activeSubMode = "player";
      return "player";
    }

    if (manager.currentTick < this.celebrateCutUntilTick) {
      this.activeSubMode = "player";
      return "player";
    }

    const snapshot = ballTracker.getSnapshot(
      manager.player.dimension,
      manager.currentTick,
      this.settings.gracePeriodTicks ?? CAMERA_CONFIG.ballCamera.gracePeriodTicks
    );

    if (!snapshot.available || !snapshot.location) {
      const referee = findRefereePlayer(manager.player.dimension);

      if (referee?.isValid) {
        this.playerMode.assignTarget(referee);
        this.activeSubMode = "player";
        return "player";
      }

      this.activeSubMode = "ball";
      return "ball";
    }

    if (this.playerNearBallReady) {
      this.activeSubMode = "player";
      return "player";
    }

    this.activeSubMode = "ball";
    return "ball";
  }

  maybeUpdateSubMode(manager) {
    const director = this.getDirectorSettings();
    const interval = director.checkIntervalTicks ?? 10;

    if (manager.currentTick - this.lastDirectorCheckTick < interval) {
      return;
    }

    this.lastDirectorCheckTick = manager.currentTick;
    this.pickSubMode(manager);
  }

  getActiveModeInstance() {
    return this.activeSubMode === "player" ? this.playerMode : this.ballMode;
  }

  computeTarget(manager) {
    this.updatePlayerNearBallHold(manager);

    const celebrating = findCelebratingPlayer(manager.player.dimension);

    if (celebrating?.isValid) {
      this.pickSubMode(manager);
    } else {
      this.maybeUpdateSubMode(manager);
    }

    const subMode = this.getActiveModeInstance();
    const target = subMode.computeTarget(manager);

    this.debugContext.autoSubMode = this.activeSubMode;
    this.debugContext.ballState = subMode.getDebugContext?.().ballState;
    this.debugContext.targetName = subMode.getDebugContext?.().targetName;
    this.debugContext.presetId = subMode.getDebugContext?.().presetId;
    this.debugContext.zoom = subMode.getDebugContext?.().zoom;

    return target;
  }

  getFov(manager, target) {
    this.maybeUpdateSubMode(manager);

    if (this.activeSubMode === "player") {
      return this.playerMode.getFov?.(manager, target) ?? CAMERA_CONFIG.defaultFov ?? 70;
    }

    return this.ballMode.resolveBallZoomFov(manager, true);
  }

  usesFixedLocation() {
    return this.activeSubMode === "ball";
  }
}
