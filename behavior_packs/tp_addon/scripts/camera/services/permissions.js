import { world } from "@minecraft/server";
import { CAMERA_CONFIG } from "../config.js";

export const PERMISSION_DENIED_MESSAGE = "§c[Camera-shino] Você não tem permissão para usar isso.";

export function isOperator(player) {
  return player?.isValid && player.hasTag(CAMERA_CONFIG.operatorTag);
}

export function sendPermissionDenied(player) {
  if (player?.isValid) {
    player.sendMessage(PERMISSION_DENIED_MESSAGE);
  }
}

export function requireOperator(player) {
  if (isOperator(player)) {
    return true;
  }

  sendPermissionDenied(player);
  return false;
}

export function isKitChatCommand(message) {
  const normalized = message.trim().toLowerCase();
  const kitCommand = (CAMERA_CONFIG.chatKitCommand ?? ".camkit").toLowerCase();

  return normalized === kitCommand || normalized === "camkit";
}

export function isRestrictedGiveCommand(message) {
  const normalized = message.trim().toLowerCase();

  if (!normalized.startsWith("/give")) {
    return false;
  }

  return normalized.includes("tp:");
}

export function isProtectedTypeId(typeId) {
  return typeof typeId === "string" && typeId.startsWith("tp:");
}

export function registerPermissionHandlers() {
  if (!world.beforeEvents?.playerPlaceBlock) {
    return;
  }

  world.beforeEvents.playerPlaceBlock.subscribe((event) => {
    const typeId =
      event.permutationToPlace?.type?.id ??
      event.blockPermutationToPlace?.type?.id;

    if (!isProtectedTypeId(typeId)) {
      return;
    }

    if (!isOperator(event.player)) {
      event.cancel = true;
      sendPermissionDenied(event.player);
    }
  });
}
