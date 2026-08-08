import { world } from "@minecraft/server";
import { FIXED_CAMERA_PRESETS } from "../config.js";

const PROP_PREFIX = "tp:cam:";

function propertyKey(presetId, dimensionId) {
  return `${PROP_PREFIX}${presetId}:${dimensionId}`;
}

function readStored(presetId, dimensionId) {
  const raw = world.getDynamicProperty(propertyKey(presetId, dimensionId));

  if (typeof raw !== "string" || !raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function writeStored(presetId, dimensionId, data) {
  world.setDynamicProperty(propertyKey(presetId, dimensionId), JSON.stringify(data));
}

/**
 * Posições de câmera definidas no mundo via blocos marcadores.
 */
export const cameraPlacementStore = {
  getPreset(presetId, dimensionId) {
    const defaults = FIXED_CAMERA_PRESETS[presetId];
    const stored = readStored(presetId, dimensionId) ?? {};

    return {
      id: presetId,
      label: defaults?.label ?? presetId,
      location: stored.location ?? defaults?.location,
      target: stored.target ?? defaults?.target,
      hasLocation: !!stored.location,
      hasTarget: !!stored.target,
    };
  },

  setLocation(presetId, dimensionId, location) {
    const stored = readStored(presetId, dimensionId) ?? {};
    stored.location = {
      x: location.x,
      y: location.y,
      z: location.z,
    };
    writeStored(presetId, dimensionId, stored);
  },

  setTarget(presetId, dimensionId, target) {
    const stored = readStored(presetId, dimensionId) ?? {};
    stored.target = {
      x: target.x,
      y: target.y,
      z: target.z,
    };
    writeStored(presetId, dimensionId, stored);
  },
};
