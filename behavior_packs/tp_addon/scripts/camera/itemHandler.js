import { system, world } from "@minecraft/server";
import {
  CAMERA_CONFIG,
  CAMERA_CONTROL_ITEMS,
  CAMERA_INFO_ITEMS,
} from "./config.js";
import { applyCameraRequest } from "./cameraActions.js";
import { showBroadcastChecklist } from "./services/checklist.js";
import { showCameraGuide } from "./services/cameraGuide.js";
import { requireOperator } from "./services/permissions.js";
import { CAMERA_TABLET_ITEM_ID, handleCameraTabletUse } from "./services/cameraTablet.js";
import { toggleTransmitMode, isTransmitModeItem } from "./services/ballCollisionBypass.js";
function getControlAction(itemStack) {
  if (!itemStack) {
    return undefined;
  }

  return CAMERA_CONTROL_ITEMS[itemStack.typeId];
}

function getInfoAction(typeId) {
  return CAMERA_INFO_ITEMS[typeId];
}

function handleControlItemUse(player, control) {
  if (!requireOperator(player)) {
    return;
  }

  system.run(() => {
    applyCameraRequest(player, control);
  });
}

function handleInfoItemUse(player, infoKind) {
  if (!requireOperator(player)) {
    return;
  }

  system.run(() => {
    if (infoKind === "checklist") {
      showBroadcastChecklist(player);
      return;
    }

    if (infoKind === "guide") {
      showCameraGuide(player);
    }
  });
}

function handleItemUse(player, itemStack) {
  if (isTransmitModeItem(itemStack?.typeId)) {
    if (!requireOperator(player)) {
      return;
    }

    system.run(() => {
      toggleTransmitMode(player);
    });
    return;
  }

  if (itemStack?.typeId === CAMERA_TABLET_ITEM_ID) {
    if (!requireOperator(player)) {
      return;
    }

    handleCameraTabletUse(player);
    return;
  }

  const infoKind = getInfoAction(itemStack?.typeId);

  if (infoKind) {
    handleInfoItemUse(player, infoKind);
    return;
  }

  const control = getControlAction(itemStack);

  if (!control) {
    return;
  }

  handleControlItemUse(player, control);
}

function isHandledItem(itemStack) {
  if (!itemStack) {
    return false;
  }

  return Boolean(
    isTransmitModeItem(itemStack.typeId) ||
      itemStack.typeId === CAMERA_TABLET_ITEM_ID ||
      getInfoAction(itemStack.typeId) ||
      getControlAction(itemStack)
  );
}

export function registerCameraItemHandlers() {
  if (world.beforeEvents?.itemUse) {
    world.beforeEvents.itemUse.subscribe((event) => {
      if (!isHandledItem(event.itemStack)) {
        return;
      }

      event.cancel = true;
      handleItemUse(event.source, event.itemStack);
    });
    return;
  }

  world.afterEvents.itemStartUse.subscribe((event) => {
    if (!isHandledItem(event.itemStack)) {
      return;
    }

    handleItemUse(event.source, event.itemStack);
  });
}
