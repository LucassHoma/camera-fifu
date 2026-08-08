import { EquipmentSlot, world } from "@minecraft/server";
import { CAMERA_CONFIG } from "../config.js";
import { isOperator } from "./permissions.js";

/** @type {Set<string>} */
const activeTransmitPlayers = new Set();

function getTransmitSettings() {
  return CAMERA_CONFIG.transmitMode ?? CAMERA_CONFIG.ballBypass ?? {};
}

function getTransmitItemId() {
  return CAMERA_CONFIG.transmitModeItemId ?? CAMERA_CONFIG.ballBypassItemId;
}

function hasTransmitItemInOffhand(player) {
  const itemId = getTransmitItemId();

  if (!itemId) {
    return false;
  }

  try {
    const equippable = player.getComponent("minecraft:equippable");
    const offhand = equippable?.getEquipment(EquipmentSlot.Offhand);

    return offhand?.typeId === itemId;
  } catch {
    return false;
  }
}

function isTransmitModeActive(player) {
  return isOperator(player) && hasTransmitItemInOffhand(player);
}

function applyTransmitEffects(player) {
  const settings = getTransmitSettings();
  const durationSeconds = settings.invisibilitySeconds ?? 30;

  try {
    player.addEffect("invisibility", durationSeconds, {
      amplifier: 0,
      showParticles: false,
    });
  } catch {
    // Efeito indisponível nesta versão.
  }

  if (settings.hideHud !== false) {
    tryHideHud(player);
  }
}

function clearTransmitEffects(player) {
  try {
    player.removeEffect("invisibility");
  } catch {
    // ignore
  }

  tryShowHud(player);
}

function tryHideHud(player) {
  if (typeof player.runCommand !== "function") {
    return;
  }

  const settings = getTransmitSettings();
  const elements = settings.hideHudElements ?? [
    "paper_doll",
    "armor",
    "tooltips",
    "touch_controls",
  ];

  for (const element of elements) {
    try {
      player.runCommand(`hud @s hide ${element}`);
    } catch {
      // Comando /hud pode não existir nesta versão.
    }
  }
}

function tryShowHud(player) {
  if (typeof player.runCommand !== "function") {
    return;
  }

  try {
    player.runCommand("hud @s reset all");
  } catch {
    // ignore
  }
}

function repelBallFromPlayer(ball, player, minDistance, pushStrength) {
  const offsetX = ball.location.x - player.location.x;
  const offsetY = ball.location.y - player.location.y;
  const offsetZ = ball.location.z - player.location.z;
  const distanceSquared = offsetX * offsetX + offsetY * offsetY + offsetZ * offsetZ;
  const minDistanceSquared = minDistance * minDistance;

  if (distanceSquared >= minDistanceSquared) {
    return;
  }

  const distance = Math.sqrt(distanceSquared) || 0.001;
  const scale = minDistance / distance;

  try {
    ball.teleport({
      x: player.location.x + offsetX * scale,
      y: player.location.y + offsetY * scale,
      z: player.location.z + offsetZ * scale,
    });
    return;
  } catch {
    // Teleport indisponível nesta versão.
  }

  try {
    ball.applyKnockback(offsetX / distance, offsetZ / distance, pushStrength, 0.08);
  } catch {
    // Sem API de repulsão disponível.
  }
}

function tickBallRepel(player) {
  const settings = getTransmitSettings();
  const ballType = CAMERA_CONFIG.ballEntityType;
  const radius = settings.checkRadius ?? 2.75;
  const minDistance = settings.minDistance ?? 1.05;
  const pushStrength = settings.pushStrength ?? 0.5;

  const balls = player.dimension.getEntities({
    type: ballType,
    location: player.location,
    maxDistance: radius,
  });

  for (const ball of balls) {
    if (!ball?.isValid) {
      continue;
    }

    repelBallFromPlayer(ball, player, minDistance, pushStrength);
  }
}

export function tickTransmitMode() {
  const seen = new Set();

  for (const player of world.getPlayers()) {
    if (!player?.isValid) {
      continue;
    }

    seen.add(player.id);

    if (isTransmitModeActive(player)) {
      applyTransmitEffects(player);
      tickBallRepel(player);
      activeTransmitPlayers.add(player.id);
      continue;
    }

    if (activeTransmitPlayers.has(player.id)) {
      clearTransmitEffects(player);
      activeTransmitPlayers.delete(player.id);
    }
  }

  for (const playerId of [...activeTransmitPlayers]) {
    if (!seen.has(playerId)) {
      activeTransmitPlayers.delete(playerId);
    }
  }
}

function getPlayerFromEntityHit(event) {
  const hitType = event.hitEntity?.typeId;
  const hittingType = event.hittingEntity?.typeId;
  const ballType = CAMERA_CONFIG.ballEntityType;

  if (hitType === ballType && hittingType === "minecraft:player") {
    return event.hittingEntity;
  }

  if (hittingType === ballType && hitType === "minecraft:player") {
    return event.hitEntity;
  }

  return undefined;
}

export function registerTransmitModeHandlers() {
  if (!world.beforeEvents?.entityHitEntity) {
    return;
  }

  world.beforeEvents.entityHitEntity.subscribe((event) => {
    const player = getPlayerFromEntityHit(event);

    if (!player?.isValid || !isTransmitModeActive(player)) {
      return;
    }

    event.cancel = true;
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    activeTransmitPlayers.delete(event.playerId);
  });
}

/** @deprecated Use tickTransmitMode */
export const tickBallCollisionBypass = tickTransmitMode;

/** @deprecated Use registerTransmitModeHandlers */
export const registerBallCollisionBypassHandlers = registerTransmitModeHandlers;
