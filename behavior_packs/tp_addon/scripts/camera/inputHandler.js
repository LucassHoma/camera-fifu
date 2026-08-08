import { system, world } from "@minecraft/server";
import { CAMERA_CONFIG, CHAT_KIT_COMMAND, resolveCameraRequest } from "./config.js";
import { getCameraManager, removeCameraManager } from "./cameraManager.js";
import { cameraDebugLog } from "./services/debug.js";
import { giveCameraKit } from "./services/cameraKit.js";
import { applyCameraRequest } from "./cameraActions.js";
import { isOperator, requireOperator } from "./services/permissions.js";

function trySetCameraMode(player, rawMessage) {
  const request = resolveCameraRequest(rawMessage);

  if (!request) {
    return false;
  }

  if (!requireOperator(player)) {
    return true;
  }

  if (request.kind === "kit") {
    giveCameraKit(player);
    return true;
  }

  return applyCameraRequest(player, request);
}

function getPlayerFromScriptEvent(event) {
  const entity = event.sourceEntity ?? event.initiator;

  if (entity?.typeId === "minecraft:player") {
    return entity;
  }

  const operators = world.getPlayers({ tags: [CAMERA_CONFIG.operatorTag] });

  if (operators.length === 1) {
    return operators[0];
  }

  return undefined;
}

export function registerCameraInputHandlers() {
  system.afterEvents.scriptEventReceive.subscribe((event) => {
    if (event.id !== CAMERA_CONFIG.scriptEventId) {
      return;
    }

    const player = getPlayerFromScriptEvent(event);

    if (!player) {
      cameraDebugLog(`ScriptEvent ${CAMERA_CONFIG.scriptEventId} sem jogador de origem.`);
      return;
    }

    trySetCameraMode(player, event.message ?? "");
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    removeCameraManager(event.playerId);
  });

  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn || !isOperator(event.player)) {
      return;
    }

    event.player.sendMessage("§aTransmissão Profissional §7— operador de câmera.");
    event.player.sendMessage(`§7Digite §f${CHAT_KIT_COMMAND}§7 ou §f/scriptevent tp:camera kit§7 para receber os itens.`);
    event.player.sendMessage("§7Posicione os marcadores no campo, depois use §fCâmera 1–8§7 (clique direito).");
  });
}