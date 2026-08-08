import { distanceSquared } from "../math.js";
import { CAMERA_CONFIG } from "../config.js";

/**
 * Jogador em comemoração (gol) — prioridade absoluta sobre qualquer outro alvo.
 */
export function findCelebratingPlayer(dimension) {
  for (const player of dimension.getPlayers()) {
    if (player.isValid && player.hasTag(CAMERA_CONFIG.celebrateTag)) {
      return player;
    }
  }

  return undefined;
}

/**
 * Árbitro — usado quando não há bola no campo.
 */
export function findRefereePlayer(dimension) {
  for (const player of dimension.getPlayers()) {
    if (player.isValid && player.hasTag(CAMERA_CONFIG.refereeTag)) {
      return player;
    }
  }

  return undefined;
}

/**
 * Busca jogador pelo nome exato (case-insensitive).
 */
export function findPlayerByName(dimension, playerName) {
  if (!playerName) {
    return undefined;
  }

  const normalizedName = playerName.trim().toLowerCase();

  for (const player of dimension.getPlayers()) {
    if (player.isValid && player.name.toLowerCase() === normalizedName) {
      return player;
    }
  }

  return undefined;
}

/**
 * Jogador mais próximo da bola (sem prioridade de comemoração).
 */
export function findNearestPlayerToBall(ballLocation, dimension) {
  let nearestPlayer = undefined;
  let nearestDistanceSquared = CAMERA_CONFIG.playerCamera.maxTargetDistance ** 2;

  for (const player of dimension.getPlayers()) {
    if (!player.isValid) {
      continue;
    }

    const distSquared = distanceSquared(player.location, ballLocation);

    if (distSquared < nearestDistanceSquared) {
      nearestDistanceSquared = distSquared;
      nearestPlayer = player;
    }
  }

  return nearestPlayer;
}

/**
 * Seleciona jogador-alvo com prioridade de comemoração.
 */
export function selectPlayerNearBall(ballLocation, dimension) {
  const celebrating = findCelebratingPlayer(dimension);

  if (celebrating?.isValid) {
    return celebrating;
  }

  return findNearestPlayerToBall(ballLocation, dimension);
}

export function createStablePlayerSelector(holdSeconds = 1.5) {
  const holdTicks = Math.max(1, Math.round(holdSeconds * 20));

  return {
    currentTarget: undefined,
    pendingTarget: undefined,
    pendingTicks: 0,
    holdTicks,
  };
}

/**
 * Mantém o alvo atual até outro jogador ficar mais perto da bola por holdTicks.
 */
export function updateStableNearBallTarget(
  selector,
  ballLocation,
  dimension,
  tickDelta = CAMERA_CONFIG.updateIntervalTicks
) {
  const nearest = findNearestPlayerToBall(ballLocation, dimension);

  if (!nearest?.isValid) {
    return selector.currentTarget;
  }

  if (!selector.currentTarget?.isValid) {
    selector.currentTarget = nearest;
    selector.pendingTarget = undefined;
    selector.pendingTicks = 0;
    return selector.currentTarget;
  }

  if (nearest.id === selector.currentTarget.id) {
    selector.pendingTarget = undefined;
    selector.pendingTicks = 0;
    return selector.currentTarget;
  }

  if (selector.pendingTarget?.id === nearest.id) {
    selector.pendingTicks += tickDelta;

    if (selector.pendingTicks >= selector.holdTicks) {
      selector.currentTarget = nearest;
      selector.pendingTarget = undefined;
      selector.pendingTicks = 0;
    }
  } else {
    selector.pendingTarget = nearest;
    selector.pendingTicks = tickDelta;
  }

  return selector.currentTarget;
}

export function setStablePlayerTarget(selector, player) {
  selector.currentTarget = player;
  selector.pendingTarget = undefined;
  selector.pendingTicks = 0;
}

export function resetStablePlayerSelector(selector) {
  selector.currentTarget = undefined;
  selector.pendingTarget = undefined;
  selector.pendingTicks = 0;
}
