import { BaseCameraMode } from "./baseMode.js";
import { ballTracker } from "../services/ballTracker.js";
import { cameraPlacementStore } from "../services/cameraPlacementStore.js";
import { findCelebratingPlayer, findRefereePlayer } from "../services/playerSelector.js";
import { distanceSquared } from "../math.js";
import { resolveBallZoomFov } from "../services/ballZoom.js";
import { CAMERA_CONFIG } from "../config.js";

const BALL_CAMERA_PRESET = "camera_bola";

export class BallCameraMode extends BaseCameraMode {
  constructor(settings = CAMERA_CONFIG.ballCamera) {
    super(settings);
  }

  onEnter(manager, isSwitch) {
    const preset = cameraPlacementStore.getPreset(BALL_CAMERA_PRESET, manager.player.dimension.id);

    if (!preset.hasLocation && isSwitch) {
      manager.player.sendMessage(
        "§c[Camera-shino] Coloque o bloco §fPosição Câmera 2§c no campo antes de usar a Câmera 2."
      );
    }
  }

  computeTarget(manager) {
    const preset = cameraPlacementStore.getPreset(BALL_CAMERA_PRESET, manager.player.dimension.id);

    if (!preset.location) {
      this.debugContext.presetId = BALL_CAMERA_PRESET;
      this.debugContext.ballState = "missing-preset";
      return undefined;
    }

    const celebrating = findCelebratingPlayer(manager.player.dimension);

    if (celebrating?.isValid) {
      this.debugContext.presetId = BALL_CAMERA_PRESET;
      this.debugContext.ballState = "celebration-look";
      this.debugContext.targetName = celebrating.name;

      return {
        location: preset.location,
        facingLocation: {
          x: celebrating.location.x,
          y: celebrating.location.y + (this.settings.celebrationFocusHeightOffset ?? 1.2),
          z: celebrating.location.z,
        },
      };
    }

    const snapshot = ballTracker.getSnapshot(
      manager.player.dimension,
      manager.currentTick,
      this.settings.gracePeriodTicks ?? CAMERA_CONFIG.ballCamera.gracePeriodTicks
    );

    this.debugContext.presetId = BALL_CAMERA_PRESET;
    this.debugContext.ballState = snapshot.state;
    this.debugContext.targetName = snapshot.entity?.id ?? "fc:ball";

    let facingLocation;

    if (snapshot.available && snapshot.location) {
      facingLocation = {
        x: snapshot.location.x,
        y: snapshot.location.y + (this.settings.focusHeightOffset ?? 0.6),
        z: snapshot.location.z,
      };
    } else {
      const last = manager.getLastTarget();
      const referee = findRefereePlayer(manager.player.dimension);

      if (referee?.isValid) {
        facingLocation = {
          x: referee.location.x,
          y: referee.location.y + (this.settings.celebrationFocusHeightOffset ?? 1.2),
          z: referee.location.z,
        };
        this.debugContext.ballState = "referee-look";
        this.debugContext.targetName = referee.name;
      } else if (last?.facingLocation) {
        facingLocation = last.facingLocation;
      } else if (preset.target) {
        facingLocation = preset.target;
      } else {
        facingLocation = {
          x: preset.location.x,
          y: preset.location.y,
          z: preset.location.z + 5,
        };
      }
    }

    return {
      location: preset.location,
      facingLocation,
    };
  }

  usesFixedLocation() {
    return true;
  }

  getFov(manager, _target) {
    const allowsZoom =
      manager.modeId === "ball" ||
      (manager.modeId === "auto" && manager.mode?.getActiveSubMode?.() === "ball");

    return this.resolveBallZoomFov(manager, allowsZoom);
  }

  resolveBallZoomFov(manager, allowsZoom = true) {
    const defaultFov = CAMERA_CONFIG.defaultFov ?? 70;
    const zoomSettings = this.settings.zoom ?? CAMERA_CONFIG.ballCamera.zoom;

    if (!allowsZoom || !zoomSettings) {
      return defaultFov;
    }

    const preset = cameraPlacementStore.getPreset(BALL_CAMERA_PRESET, manager.player.dimension.id);

    if (!preset.location) {
      return defaultFov;
    }

    const snapshot = ballTracker.getSnapshot(
      manager.player.dimension,
      manager.currentTick,
      this.settings.gracePeriodTicks ?? CAMERA_CONFIG.ballCamera.gracePeriodTicks
    );

    if (!snapshot.available || !snapshot.location) {
      this.debugContext.zoom = "1x";
      return defaultFov;
    }

    const distance = Math.sqrt(distanceSquared(preset.location, snapshot.location));
    const zoomResult = resolveBallZoomFov(distance, zoomSettings);

    this.debugContext.zoom = `${zoomResult.multiplier}x`;
    return zoomResult.fov;
  }
}
