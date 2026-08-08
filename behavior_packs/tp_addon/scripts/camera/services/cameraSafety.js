import { CAMERA_CONFIG } from "../config.js";

function isBlockingBlock(block) {
  if (!block) {
    return false;
  }

  if (typeof block.isAir === "boolean" && block.isAir) {
    return false;
  }

  if (typeof block.isLiquid === "boolean" && block.isLiquid) {
    return false;
  }

  return true;
}

function findGroundY(dimension, blockX, blockZ, startY) {
  const minY = Math.max(-64, startY - 8);
  let y = Math.floor(startY);

  for (; y >= minY; y--) {
    const block = dimension.getBlock({ x: blockX, y, z: blockZ });

    if (isBlockingBlock(block)) {
      return y;
    }
  }

  return minY;
}

/**
 * Proteção básica para câmeras dinâmicas (ex.: seguir jogador).
 * Câmeras com marcador fixo não passam por aqui.
 */
export function sanitizeCameraLocation(dimension, location) {
  const settings = CAMERA_CONFIG.safety;
  const blockX = Math.floor(location.x);
  const blockZ = Math.floor(location.z);
  let adjustedY = location.y;

  const cameraBlock = dimension.getBlock({
    x: blockX,
    y: Math.floor(adjustedY),
    z: blockZ,
  });

  if (isBlockingBlock(cameraBlock)) {
    adjustedY = Math.floor(adjustedY) + settings.minClearanceAboveBlock;
  }

  const groundY = findGroundY(dimension, blockX, blockZ, adjustedY);
  const blockTopY = groundY + 1;
  const minAllowedY = blockTopY + settings.minHeightAboveGround;

  if (adjustedY < minAllowedY) {
    adjustedY = minAllowedY;
  }

  if (adjustedY === location.y) {
    return location;
  }

  return {
    x: location.x,
    y: adjustedY,
    z: location.z,
  };
}
