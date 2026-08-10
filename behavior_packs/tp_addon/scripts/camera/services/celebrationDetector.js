import { world } from "@minecraft/server";
import { CAMERA_CONFIG } from "../config.js";
import { cameraDebugLog } from "./debug.js";

const ADDON_ID = "camera_shino";

/**
 * Detecta jogadores com can_celebrate e registra mudanças de estado.
 * Preparado para futura câmera de comemoração / replay / OBS.
 */
export class CelebrationDetector {
  constructor() {
    /** @type {Map<string, string>} */
    this.activeCelebrations = new Map();
  }

  tick() {
    const currentlyCelebrating = new Set();

    for (const player of world.getPlayers()) {
      if (!player.isValid || !player.hasTag(CAMERA_CONFIG.celebrateTag)) {
        continue;
      }

      currentlyCelebrating.add(player.id);
      this.registerCelebration(player);
    }

    for (const [playerId, playerName] of this.activeCelebrations.entries()) {
      if (!currentlyCelebrating.has(playerId)) {
        this.activeCelebrations.delete(playerId);
        cameraDebugLog(`Comemoração encerrada: ${playerName}`);
      }
    }
  }

  registerCelebration(player) {
    if (this.activeCelebrations.has(player.id)) {
      return;
    }

    this.activeCelebrations.set(player.id, player.name);
    console.warn(`[${ADDON_ID}] Gol/comemoração detectada: ${player.name} (tag: ${CAMERA_CONFIG.celebrateTag})`);
  }
}

export const celebrationDetector = new CelebrationDetector();
