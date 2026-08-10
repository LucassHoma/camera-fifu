import { EquipmentSlot, ItemStack, world } from "@minecraft/server";
import { CAMERA_CONFIG } from "../config.js";
import { ballTracker } from "./ballTracker.js";
import { isOperator } from "./permissions.js";

/** @type {Set<string>} operadores com modo transmitir ligado */
const toggledTransmitPlayers = new Set();

/** @type {Set<string>} operadores com efeitos aplicados (HUD/invisível) */
const activeTransmitPlayers = new Set();

/** @type {Map<string, number>} último tick de teleporte por jogador */
const lastBallTeleportTick = new Map();

let transmitSystemTick = 0;

export const TRANSMIT_MODE_ITEM_ID =
  CAMERA_CONFIG.transmitModeItemId ?? CAMERA_CONFIG.ballBypassItemId;

export const TRANSMIT_MODE_ITEM_ON_ID =
  CAMERA_CONFIG.transmitModeItemIdOn ?? "tp:cam_passagem_on";

export function isTransmitModeItem(typeId) {
  return typeId === TRANSMIT_MODE_ITEM_ID || typeId === TRANSMIT_MODE_ITEM_ON_ID;
}

function getTransmitSettings() {
  return CAMERA_CONFIG.transmitMode ?? CAMERA_CONFIG.ballBypass ?? {};
}

function hasTransmitItemInMainhand(player) {
  try {
    const equippable = player.getComponent("minecraft:equippable");
    const mainhand = equippable?.getEquipment(EquipmentSlot.Mainhand);

    return isTransmitModeItem(mainhand?.typeId);
  } catch {
    return false;
  }
}

function setTransmitItemVisual(player, active) {
  try {
    const equippable = player.getComponent("minecraft:equippable");
    const mainhand = equippable?.getEquipment(EquipmentSlot.Mainhand);

    if (!isTransmitModeItem(mainhand?.typeId)) {
      return;
    }

    const targetId = active ? TRANSMIT_MODE_ITEM_ON_ID : TRANSMIT_MODE_ITEM_ID;
    equippable.setEquipment(EquipmentSlot.Mainhand, new ItemStack(targetId, 1));
  } catch {
    // ignore
  }
}

export function isTransmitModeActive(player) {
  return isOperator(player) && toggledTransmitPlayers.has(player.id);
}

export function toggleTransmitMode(player) {
  if (!isOperator(player)) {
    return false;
  }

  if (!hasTransmitItemInMainhand(player)) {
    player.sendMessage(
      "§c[Camera-shino] Segure o §fModo Transmitir§c na mão principal para alternar."
    );
    return false;
  }

  if (isTransmitModeActive(player)) {
    toggledTransmitPlayers.delete(player.id);
    lastBallTeleportTick.delete(player.id);
    clearTransmitEffects(player);
    setTransmitItemVisual(player, false);
    player.sendMessage("§7[Camera-shino] Modo Transmitir §c— inativo.");
    return true;
  }

  toggledTransmitPlayers.add(player.id);
  applyTransmitEffects(player);
  setTransmitItemVisual(player, true);
  teleportAboveBall(player, true);
  player.sendMessage("§7[Camera-shino] Modo Transmitir §a— ativo.");
  return true;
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

  const slowFallingSeconds = settings.slowFallingSeconds ?? durationSeconds;
  const slowFallingAmplifier = settings.slowFallingAmplifier ?? 255;

  try {
    player.addEffect("slow_falling", slowFallingSeconds, {
      amplifier: slowFallingAmplifier,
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
    player.removeEffect("slow_falling");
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

function teleportAboveBall(player, force = false) {
  const settings = getTransmitSettings();
  const intervalTicks = settings.ballFollowIntervalTicks ?? 20;
  const heightOffset = settings.ballFollowHeight ?? 20;
  const lastTick = lastBallTeleportTick.get(player.id) ?? 0;

  if (!force && transmitSystemTick - lastTick < intervalTicks) {
    return false;
  }

  const snapshot = ballTracker.getSnapshot(
    player.dimension,
    transmitSystemTick,
    settings.ballGracePeriodTicks ?? 40
  );

  if (!snapshot.available || !snapshot.location) {
    return false;
  }

  try {
    player.teleport(
      {
        x: snapshot.location.x,
        y: snapshot.location.y + heightOffset,
        z: snapshot.location.z,
      },
      {
        dimension: player.dimension,
      }
    );
    lastBallTeleportTick.set(player.id, transmitSystemTick);
    return true;
  } catch {
    return false;
  }
}

function tickBallFollowTeleport(player) {
  teleportAboveBall(player);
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
  transmitSystemTick += CAMERA_CONFIG.updateIntervalTicks;
  const seen = new Set();

  for (const player of world.getPlayers()) {
    if (!player?.isValid) {
      continue;
    }

    seen.add(player.id);

    if (isTransmitModeActive(player)) {
      applyTransmitEffects(player);
      tickBallFollowTeleport(player);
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
    toggledTransmitPlayers.delete(event.playerId);
    activeTransmitPlayers.delete(event.playerId);
    lastBallTeleportTick.delete(event.playerId);
  });
}

/** @deprecated Use tickTransmitMode */
export const tickBallCollisionBypass = tickTransmitMode;

/** @deprecated Use registerTransmitModeHandlers */
export const registerBallCollisionBypassHandlers = registerTransmitModeHandlers;
