/**
 * Funções matemáticas leves reutilizadas pelos modos de câmera.
 */

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpVector3(current, target, factor) {
  return {
    x: lerp(current.x, target.x, factor),
    y: lerp(current.y, target.y, factor),
    z: lerp(current.z, target.z, factor),
  };
}

export function lerpVector3Into(out, current, target, factor) {
  out.x = lerp(current.x, target.x, factor);
  out.y = lerp(current.y, target.y, factor);
  out.z = lerp(current.z, target.z, factor);
  return out;
}

export function copyVector3(source, target) {
  if (target) {
    target.x = source.x;
    target.y = source.y;
    target.z = source.z;
    return target;
  }

  return { x: source.x, y: source.y, z: source.z };
}

export function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
}

/**
 * Calcula posição de câmera estilo transmissão: atrás da direção de movimento,
 * elevada, com bola/jogador enquadrado à frente.
 */
export function computeBroadcastCameraTarget(targetLocation, direction, settings) {
  const distance = Math.max(settings.distance ?? 12, settings.minDistance ?? 0);
  const lookAhead = settings.lookAhead ?? 0;
  const focusHeight = settings.focusHeightOffset ?? 0.8;

  const focusX = targetLocation.x + direction.x * lookAhead;
  const focusY = targetLocation.y + focusHeight;
  const focusZ = targetLocation.z + direction.z * lookAhead;

  return {
    location: {
      x: focusX - direction.x * distance,
      y: focusY + settings.height,
      z: focusZ - direction.z * distance,
    },
    facingLocation: {
      x: focusX,
      y: focusY,
      z: focusZ,
    },
  };
}

export function computeAutoTarget(cameraLocation, viewDir, distance = 25) {
  return {
    x: cameraLocation.x + viewDir.x * distance,
    y: cameraLocation.y + viewDir.y * distance,
    z: cameraLocation.z + viewDir.z * distance,
  };
}

/**
 * Direção da visão do jogador (vetor normalizado).
 */
export function getViewDirection(player) {
  const rotation = player.getRotation();
  const pitch = rotation.x * (Math.PI / 180);
  const yaw = rotation.y * (Math.PI / 180);

  return {
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: -Math.sin(pitch),
    z: Math.cos(yaw) * Math.cos(pitch),
  };
}

/**
 * Atualiza direção horizontal com suavização estilo transmissão.
 * Evita saltos bruscos em W+A / mudanças diagonais.
 */
export function updateMovementDirection(entityLocation, state, options = {}) {
  const minDeltaSquared = options.minDeltaSquared ?? 0.004;
  const smoothFactor = options.directionSmoothFactor ?? 0.1;
  const viewDir = options.viewDirection;
  const viewBlend = clamp(options.viewBlend ?? 0.55, 0, 1);

  let desiredX = state.directionX ?? 0;
  let desiredZ = state.directionZ ?? 1;

  if (state.lastLocation) {
    const dx = entityLocation.x - state.lastLocation.x;
    const dz = entityLocation.z - state.lastLocation.z;
    const speedSquared = dx * dx + dz * dz;

    if (speedSquared > minDeltaSquared) {
      const length = Math.sqrt(speedSquared);
      const moveX = dx / length;
      const moveZ = dz / length;

      if (viewDir) {
        const viewLength = Math.sqrt(viewDir.x * viewDir.x + viewDir.z * viewDir.z) || 1;
        const viewX = viewDir.x / viewLength;
        const viewZ = viewDir.z / viewLength;

        desiredX = lerp(moveX, viewX, viewBlend);
        desiredZ = lerp(moveZ, viewZ, viewBlend);

        const blendLength = Math.sqrt(desiredX * desiredX + desiredZ * desiredZ) || 1;
        desiredX /= blendLength;
        desiredZ /= blendLength;
      } else {
        desiredX = moveX;
        desiredZ = moveZ;
      }
    } else if (viewDir) {
      const viewLength = Math.sqrt(viewDir.x * viewDir.x + viewDir.z * viewDir.z) || 1;
      desiredX = viewDir.x / viewLength;
      desiredZ = viewDir.z / viewLength;
    }
  }

  if (state.directionX === undefined) {
    state.directionX = desiredX;
    state.directionZ = desiredZ;
  } else {
    state.directionX = lerp(state.directionX, desiredX, smoothFactor);
    state.directionZ = lerp(state.directionZ, desiredZ, smoothFactor);

    const length = Math.sqrt(state.directionX * state.directionX + state.directionZ * state.directionZ) || 1;
    state.directionX /= length;
    state.directionZ /= length;
  }

  copyVector3(entityLocation, state.lastLocation ?? (state.lastLocation = { x: 0, y: 0, z: 0 }));

  return {
    x: state.directionX,
    z: state.directionZ,
  };
}
