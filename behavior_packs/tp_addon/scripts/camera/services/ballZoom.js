import { CAMERA_CONFIG } from "../config.js";

function clampFov(fov) {
  return Math.max(30, Math.min(110, fov));
}

function getDefaultFov() {
  return CAMERA_CONFIG.defaultFov ?? 70;
}

function getTiers(zoomSettings) {
  const tiers = zoomSettings?.tiers ?? [
    { minDistance: 60, multiplier: 4, fov: 30 },
    { minDistance: 50, multiplier: 3, fov: 33 },
    { minDistance: 40, multiplier: 2, fov: 35 },
  ];

  return [...tiers].sort((a, b) => b.minDistance - a.minDistance);
}

/**
 * Resolve zoom da Câmera 2 pela distância até a bola.
 * ≥40 → 2x | ≥50 → 3x | ≥60 → 4x
 */
export function resolveBallZoomFov(distance, zoomSettings = CAMERA_CONFIG.ballCamera.zoom) {
  const defaultFov = getDefaultFov();

  for (const tier of getTiers(zoomSettings)) {
    if (distance >= tier.minDistance) {
      const fov = tier.fov ?? clampFov(defaultFov / tier.multiplier);

      return {
        multiplier: tier.multiplier,
        fov: clampFov(fov),
      };
    }
  }

  return {
    multiplier: 1,
    fov: defaultFov,
  };
}
