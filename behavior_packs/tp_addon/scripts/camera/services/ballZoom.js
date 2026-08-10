import { CAMERA_CONFIG } from "../config.js";
import { clamp, easeInOutSine, lerp } from "../math.js";

function clampFov(fov, minFov = 30) {
  return Math.max(minFov, Math.min(110, fov));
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
 * ≤20 blocos → FOV 70 | >20 blocos → 1.5x (FOV 47)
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

function getProximityTiers(zoomSettings) {
  const tiers = zoomSettings?.tiers ?? [
    { maxDistance: 12, multiplier: 4, fov: 30 },
    { maxDistance: 20, multiplier: 3, fov: 33 },
    { maxDistance: 30, multiplier: 2, fov: 35 },
  ];

  return [...tiers].sort((a, b) => a.maxDistance - b.maxDistance);
}

/**
 * Zoom por proximidade — quanto mais perto do alvo, maior o zoom (Câmera 1 lateral).
 */
export function resolveProximityZoomFov(
  distance,
  zoomSettings = CAMERA_CONFIG.sidelineZoomCamera?.zoom
) {
  const defaultFov = getDefaultFov();

  for (const tier of getProximityTiers(zoomSettings)) {
    if (distance <= tier.maxDistance) {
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

/**
 * Zoom gradual da Câmera 1 — interpola FOV pela distância câmera↔alvo.
 * Perto = FOV mínimo (zoom máx.) | Longe = FOV base lateral (ainda fechado).
 */
export function resolveGradualSidelineZoomFov(
  distance,
  zoomSettings = CAMERA_CONFIG.sidelineZoomCamera?.zoom
) {
  const defaultFov = getDefaultFov();
  const minFov = zoomSettings?.minFov ?? 30;
  const maxFov = zoomSettings?.maxFov ?? 52;
  const nearDistance = zoomSettings?.nearDistance ?? 6;
  const farDistance = zoomSettings?.farDistance ?? 38;

  if (farDistance <= nearDistance) {
    return { multiplier: defaultFov / minFov, fov: clampFov(minFov, minFov) };
  }

  const normalized = clamp((distance - nearDistance) / (farDistance - nearDistance), 0, 1);
  const eased = easeInOutSine(normalized);
  const fov = clampFov(lerp(minFov, maxFov, eased), minFov);

  return {
    multiplier: Number((defaultFov / fov).toFixed(2)),
    fov,
  };
}
