import { system, world } from "@minecraft/server";
import { giveCameraKit } from "./services/cameraKit.js";
import {
  isKitChatCommand,
  isOperator,
  isRestrictedGiveCommand,
  requireOperator,
  sendPermissionDenied,
} from "./services/permissions.js";

function handleKitRequest(player) {
  if (!requireOperator(player)) {
    return;
  }

  system.run(() => {
    giveCameraKit(player);
  });
}

function handleChatCommand(player, message, cancelMessage) {
  if (isKitChatCommand(message)) {
    cancelMessage?.();
    handleKitRequest(player);
    return true;
  }

  if (isRestrictedGiveCommand(message) && !isOperator(player)) {
    cancelMessage?.();
    sendPermissionDenied(player);
    return true;
  }

  return false;
}

export function registerChatHandlers() {
  if (world.beforeEvents?.chatSend) {
    world.beforeEvents.chatSend.subscribe((event) => {
      handleChatCommand(event.sender, event.message, () => {
        event.cancel = true;
      });
    });
    return;
  }

  if (world.afterEvents?.chatSend) {
    world.afterEvents.chatSend.subscribe((event) => {
      handleChatCommand(event.sender, event.message);
    });
    return;
  }

  console.warn(
    "[camera_shino] Chat API indisponível — use /scriptevent tp:camera kit para receber os itens."
  );
}
