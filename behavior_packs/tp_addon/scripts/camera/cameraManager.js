import { system } from "@minecraft/server";
import { copyVector3 } from "./math.js";
import { CAMERA_CONFIG } from "./config.js";
import { createCameraMode, createFixedCameraMode } from "./modes/index.js";
import { sanitizeCameraLocation } from "./services/cameraSafety.js";
import { applyCameraFov, resetCameraFov } from "./services/cameraFov.js";
import { ZoomTransition } from "./services/zoomTransition.js";
import { CameraDebug, cameraDebugLog } from "./services/debug.js";

const ADDON_ID = "camera_shino";

/** @type {Map<string, CameraManager>} */
const managers = new Map();

export class CameraManager {
  constructor(player) {
    this.player = player;
    this.mode = undefined;
    this.modeId = undefined;
    this.currentTick = 0;
    this.active = false;
    this.debug = new CameraDebug();

    this.smoothLocation = copyVector3(player.location);
    this.smoothFacing = {
      x: player.location.x,
      y: player.location.y,
      z: player.location.z + 5,
    };

    this.lastTarget = {
      location: copyVector3(this.smoothLocation),
      facingLocation: copyVector3(this.smoothFacing),
    };

    this._bufferLocation = { x: 0, y: 0, z: 0 };
    this._bufferFacing = { x: 0, y: 0, z: 0 };
    this.zoomTransition = new ZoomTransition(CAMERA_CONFIG.defaultFov ?? 70);
  }

  setMode(modeId, options = {}) {
    const displayName = options.label ?? modeId;

    if (modeId === "normal") {
      this.clearMode(displayName);
      return true;
    }

    const nextMode = options.presetId
      ? createFixedCameraMode(options.presetId)
      : createCameraMode(modeId, options);

    if (!nextMode) {
      return false;
    }

    this.mode?.onExit?.(this);
    this.mode = nextMode;
    this.modeId = modeId;
    this.fixedPresetId = options.presetId;
    this.active = true;

    if (modeId === "ball" || modeId === "auto" || modeId === "sidelineZoom") {
      const initialFov =
        modeId === "sidelineZoom"
          ? (CAMERA_CONFIG.sidelineZoomCamera.zoom?.maxFov ?? 52)
          : (CAMERA_CONFIG.defaultFov ?? 70);

      this.zoomTransition.reset(initialFov, true);
    }

    this.mode.onEnter(this, true);
    this.player.sendMessage(`§7[Camera-shino] ${displayName} §7— ativa.`);

    this.applyModeTarget();

    system.run(() => {
      if (this.active) {
        this.tick();
      }
    });

    return true;
  }

  clearMode(displayName = "Câmera 7") {
    this.mode?.onExit?.(this);
    this.mode = undefined;
    this.modeId = undefined;
    this.fixedPresetId = undefined;
    this.active = false;
    this.debug.reset();

    if (this.player.isValid) {
      resetCameraFov(this.player);
    }

    if (this.player.isValid && this.player.camera) {
      try {
        this.player.camera.clear();
      } catch (error) {
        cameraDebugLog(`Erro ao limpar câmera: ${error}`);
      }
    }

    this.player.sendMessage(`§7[Camera-shino] ${displayName} §7— visão normal restaurada.`);
  }

  getLastTarget() {
    return this.lastTarget;
  }

  storeTarget(target) {
    copyVector3(target.location, this.lastTarget.location);
    copyVector3(target.facingLocation, this.lastTarget.facingLocation);
  }

  applyModeTarget() {
    if (!this.active || !this.mode || !this.player.isValid || !this.player.camera) {
      return;
    }

    const target = this.mode.computeTarget(this);

    if (!target) {
      return;
    }

    this.storeTarget(target);
    this.applyCamera(target);
  }

  tick() {
    if (!this.active || !this.mode) {
      return;
    }

    if (!this.player.isValid || !this.player.camera) {
      return;
    }

    this.currentTick += CAMERA_CONFIG.updateIntervalTicks;

    const target = this.mode.computeTarget(this);

    if (!target) {
      this.debug.tick(this, this.mode.getDebugContext());
      return;
    }

    this.storeTarget(target);
    this.applyCamera(target);
    this.debug.tick(this, this.mode.getDebugContext());
  }

  applyCamera(target) {
    const location = this.mode.usesFixedLocation?.()
      ? target.location
      : sanitizeCameraLocation(this.player.dimension, target.location);

    copyVector3(location, this.smoothLocation);
    copyVector3(target.facingLocation, this.smoothFacing);

    try {
      this.player.camera.setCamera("minecraft:free", {
        location: this.smoothLocation,
        facingLocation: this.smoothFacing,
        easeOptions: {
          easeTime: 0,
        },
      });
    } catch (error) {
      cameraDebugLog(`Erro ao aplicar câmera (${this.modeId}): ${error}`);
      this.player.sendMessage("§c[Câmera] Falha ao aplicar câmera. Verifique Beta APIs e content log.");
    }

    this.applyFov(this.mode.getFov?.(this, target) ?? CAMERA_CONFIG.defaultFov ?? 70);
  }

  applyFov(targetFov) {
    const useBallZoom =
      this.modeId === "ball" ||
      this.modeId === "sidelineZoom" ||
      (this.modeId === "auto" && this.mode.getActiveSubMode?.() === "ball");

    if (!useBallZoom) {
      applyCameraFov(this.player, targetFov);
      return;
    }

    const zoomConfig =
      this.modeId === "sidelineZoom"
        ? CAMERA_CONFIG.sidelineZoomCamera.zoom
        : CAMERA_CONFIG.ballCamera.zoom;
    const easeSeconds = zoomConfig?.easeSeconds ?? 0.3;
    const tickSeconds = CAMERA_CONFIG.updateIntervalTicks / 20;
    const displayFov = this.zoomTransition.update(targetFov, easeSeconds, tickSeconds, {
      easeInOut: this.modeId === "sidelineZoom",
    });

    applyCameraFov(this.player, displayFov);
  }
}

export function getCameraManager(player) {
  let manager = managers.get(player.id);

  if (!manager) {
    manager = new CameraManager(player);
    managers.set(player.id, manager);
  }

  return manager;
}

export function removeCameraManager(playerId) {
  managers.delete(playerId);
}

export function tickCameraManagers() {
  for (const manager of managers.values()) {
    if (manager.active) {
      manager.tick();
    }
  }
}

export function logCameraSystemReady() {
  console.warn(`[${ADDON_ID}] Sistema de câmeras carregado.`);
}
