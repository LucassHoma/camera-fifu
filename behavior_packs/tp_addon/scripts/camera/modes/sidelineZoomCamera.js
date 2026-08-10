import { BaseCameraMode } from "./baseMode.js";
import { ballTracker } from "../services/ballTracker.js";
import { cameraPlacementStore } from "../services/cameraPlacementStore.js";
import {
  createStablePlayerSelector,
  findCelebratingPlayer,
  findRefereePlayer,
  resetStablePlayerSelector,
  setStablePlayerTarget,
  updateStableNearBallTarget,
} from "../services/playerSelector.js";
import { distanceSquared, lerp } from "../math.js";
import { resolveGradualSidelineZoomFov } from "../services/ballZoom.js";
import { CAMERA_CONFIG } from "../config.js";

const SIDELINE_PRESET = "camera_lateral";

export class SidelineZoomCameraMode extends BaseCameraMode {
  constructor(settings = CAMERA_CONFIG.sidelineZoomCamera) {
    super(settings);
    this.targetPlayer = undefined;
    this.stableSelector = createStablePlayerSelector(settings.targetHoldSeconds ?? 1.5);
    this.smoothedDistance = undefined;
  }

  onEnter(manager, isSwitch) {
    const preset = cameraPlacementStore.getPreset(SIDELINE_PRESET, manager.player.dimension.id);

    if (!preset.hasLocation && isSwitch) {
      manager.player.sendMessage(
        "§c[Camera-shino] Coloque o bloco §fPosição Câmera 6§c (lateral) antes de usar a Câmera 1."
      );
    }
  }

  onExit() {
    this.targetPlayer = undefined;
    this.smoothedDistance = undefined;
    resetStablePlayerSelector(this.stableSelector);
    this.debugContext = {};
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
      this.settings.gracePeriodTicks ?? CAMERA_CONFIG.sidelineZoomCamera.gracePeriodTicks
    );

    const preset = cameraPlacementStore.getPreset(SIDELINE_PRESET, manager.player.dimension.id);
    const searchPoint = snapshot.location ?? preset.target ?? preset.location;
    const maxDistance =
      this.settings.maxTargetDistance ?? CAMERA_CONFIG.sidelineZoomCamera.maxTargetDistance;

    if (searchPoint) {
      const candidate = updateStableNearBallTarget(
        this.stableSelector,
        searchPoint,
        manager.player.dimension,
        CAMERA_CONFIG.updateIntervalTicks,
        {
          maxDistance,
          horizontal: true,
          anchorLocation: searchPoint,
        }
      );

      if (candidate?.isValid) {
        this.targetPlayer = candidate;
        return;
      }
    }

    const referee = findRefereePlayer(manager.player.dimension);

    if (referee?.isValid) {
      setStablePlayerTarget(this.stableSelector, referee);
      this.targetPlayer = referee;
    }
  }

  computeTarget(manager) {
    const preset = cameraPlacementStore.getPreset(SIDELINE_PRESET, manager.player.dimension.id);

    if (!preset.location) {
      this.debugContext.presetId = SIDELINE_PRESET;
      this.debugContext.ballState = "missing-preset";
      return undefined;
    }

    this.resolveTargetPlayer(manager);

    let facingLocation;

    if (this.targetPlayer?.isValid) {
      const celebrating = findCelebratingPlayer(manager.player.dimension);

      this.debugContext.targetName = this.targetPlayer.name;
      this.debugContext.ballState = celebrating?.isValid ? "celebration-look" : "player-look";
      this.debugContext.presetId = SIDELINE_PRESET;

      facingLocation = {
        x: this.targetPlayer.location.x,
        y:
          this.targetPlayer.location.y +
          (celebrating?.isValid
            ? (this.settings.celebrationFocusHeightOffset ?? 1.2)
            : (this.settings.focusHeightOffset ?? 1.0)),
        z: this.targetPlayer.location.z,
      };
    } else {
      const snapshot = ballTracker.getSnapshot(
        manager.player.dimension,
        manager.currentTick,
        this.settings.gracePeriodTicks ?? CAMERA_CONFIG.sidelineZoomCamera.gracePeriodTicks
      );

      this.debugContext.presetId = SIDELINE_PRESET;
      this.debugContext.ballState = snapshot.state;
      this.debugContext.targetName = snapshot.entity?.id ?? "fc:ball";

      if (snapshot.available && snapshot.location) {
        facingLocation = {
          x: snapshot.location.x,
          y: snapshot.location.y + (this.settings.focusHeightOffset ?? 1.0),
          z: snapshot.location.z,
        };
      } else {
        const last = manager.getLastTarget();

        if (last?.facingLocation) {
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
    }

    return {
      location: preset.location,
      facingLocation,
    };
  }

  usesFixedLocation() {
    return true;
  }

  getFov(manager) {
    return this.resolveSidelineZoomFov(manager);
  }

  resolveSidelineZoomFov(manager) {
    const zoomSettings = this.settings.zoom ?? CAMERA_CONFIG.sidelineZoomCamera.zoom;
    const minFov = zoomSettings?.minFov ?? 30;
    const maxFov = zoomSettings?.maxFov ?? 52;

    if (!zoomSettings) {
      this.debugContext.zoom = `${((CAMERA_CONFIG.defaultFov ?? 70) / maxFov).toFixed(1)}x`;
      return maxFov;
    }

    const preset = cameraPlacementStore.getPreset(SIDELINE_PRESET, manager.player.dimension.id);

    if (!preset.location) {
      this.debugContext.zoom = `${((CAMERA_CONFIG.defaultFov ?? 70) / maxFov).toFixed(1)}x`;
      return maxFov;
    }

    let targetLocation;

    if (this.targetPlayer?.isValid) {
      targetLocation = this.targetPlayer.location;
    } else {
      const snapshot = ballTracker.getSnapshot(
        manager.player.dimension,
        manager.currentTick,
        this.settings.gracePeriodTicks ?? CAMERA_CONFIG.sidelineZoomCamera.gracePeriodTicks
      );

      if (!snapshot.available || !snapshot.location) {
        this.debugContext.zoom = `${((CAMERA_CONFIG.defaultFov ?? 70) / maxFov).toFixed(1)}x`;
        return maxFov;
      }

      targetLocation = snapshot.location;
    }

    const rawDistance = Math.sqrt(distanceSquared(preset.location, targetLocation));
    const smoothFactor = zoomSettings.distanceSmoothFactor ?? 0.1;

    if (this.smoothedDistance === undefined) {
      this.smoothedDistance = rawDistance;
    } else {
      this.smoothedDistance = lerp(this.smoothedDistance, rawDistance, smoothFactor);
    }

    const zoomResult = resolveGradualSidelineZoomFov(this.smoothedDistance, zoomSettings);

    this.debugContext.zoom = `${zoomResult.multiplier}x`;
    this.debugContext.fov = zoomResult.fov.toFixed(1);
    return zoomResult.fov;
  }
}
