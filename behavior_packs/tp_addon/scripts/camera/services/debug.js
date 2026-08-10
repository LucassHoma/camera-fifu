import { CAMERA_CONFIG } from "../config.js";

const ADDON_ID = "camera_shino";

/**
 * Debug opcional do sistema de câmeras.
 * Desativado por padrão para evitar spam.
 */
export class CameraDebug {
  constructor() {
    this.lastLogTick = -CAMERA_CONFIG.debugIntervalTicks;
  }

  reset() {
    this.lastLogTick = -CAMERA_CONFIG.debugIntervalTicks;
  }

  tick(manager, context = {}) {
    if (!CAMERA_CONFIG.debug) {
      return;
    }

    if (manager.currentTick - this.lastLogTick < CAMERA_CONFIG.debugIntervalTicks) {
      return;
    }

    this.lastLogTick = manager.currentTick;

    const parts = [
      `modo=${manager.modeId ?? "none"}`,
      `ativa=${manager.active}`,
      `bola=${context.ballState ?? "?"}`,
      `alvo=${context.targetName ?? "none"}`,
    ];

    if (context.presetId) {
      parts.push(`preset=${context.presetId}`);
    }

    const message = `[${ADDON_ID}] ${parts.join(" | ")}`;
    console.warn(message);

    if (CAMERA_CONFIG.debugToChat && manager.player?.isValid) {
      manager.player.sendMessage(`§8${message}`);
    }
  }
}

export function cameraDebugLog(message) {
  if (!CAMERA_CONFIG.debug) {
    return;
  }

  console.warn(`[${ADDON_ID}] ${message}`);
}
