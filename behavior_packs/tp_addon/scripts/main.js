import { world, system } from "@minecraft/server";
import { CAMERA_CONFIG } from "./camera/config.js";
import { tickCameraManagers, logCameraSystemReady } from "./camera/cameraManager.js";
import { registerCameraInputHandlers } from "./camera/inputHandler.js";
import { registerCameraMarkerHandlers } from "./camera/markerHandler.js";
import { registerCameraItemHandlers } from "./camera/itemHandler.js";
import { registerChatHandlers } from "./camera/chatHandler.js";
import { registerPermissionHandlers } from "./camera/services/permissions.js";
import { registerInventoryGuard } from "./camera/services/inventoryGuard.js";
import {
  registerTransmitModeHandlers,
  tickTransmitMode,
} from "./camera/services/ballCollisionBypass.js";
import { ballTracker } from "./camera/services/ballTracker.js";
import { celebrationDetector } from "./camera/services/celebrationDetector.js";

const ADDON_ID = "tp_addon";
const ADDON_VERSION = "1.0.0";

let celebrateTickCounter = 0;

world.afterEvents.worldInitialize.subscribe(() => {
  console.warn(`[${ADDON_ID}] Addon carregado (v${ADDON_VERSION}).`);
  logCameraSystemReady();
});

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) {
    return;
  }

  if (!event.player.hasTag(CAMERA_CONFIG.operatorTag)) {
    event.player.sendMessage("§aTransmissão Profissional §7- addon ativo!");
  }
});

world.afterEvents.entityRemove.subscribe((event) => {
  ballTracker.watchEntityRemove(event.removedEntityId);
});

registerCameraInputHandlers();
registerCameraMarkerHandlers();
registerCameraItemHandlers();
registerChatHandlers();
registerPermissionHandlers();
registerInventoryGuard();
registerTransmitModeHandlers();

system.runInterval(() => {
  tickCameraManagers();
  tickTransmitMode();

  celebrateTickCounter += CAMERA_CONFIG.updateIntervalTicks;

  if (celebrateTickCounter >= CAMERA_CONFIG.celebrateCheckIntervalTicks) {
    celebrationDetector.tick();
    celebrateTickCounter = 0;
  }
}, CAMERA_CONFIG.updateIntervalTicks);
