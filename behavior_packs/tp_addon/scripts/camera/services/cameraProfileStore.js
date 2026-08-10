import { world } from "@minecraft/server";
import { FIXED_CAMERA_PRESETS } from "../config.js";
import { cameraPlacementStore } from "./cameraPlacementStore.js";

const PROFILE_LIST_KEY = "tp:cam:profile_names";

export const CAMERA_PRESET_IDS = Object.keys(FIXED_CAMERA_PRESETS);

function profileKey(name) {
  return `tp:cam:profile:${normalizeProfileName(name)}`;
}

export function normalizeProfileName(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "");
}

function readProfileNames() {
  const raw = world.getDynamicProperty(PROFILE_LIST_KEY);

  if (typeof raw !== "string" || !raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeProfileNames(names) {
  world.setDynamicProperty(PROFILE_LIST_KEY, JSON.stringify([...new Set(names)]));
}

function readProfile(name) {
  const raw = world.getDynamicProperty(profileKey(name));

  if (typeof raw !== "string" || !raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function listProfileNames() {
  return readProfileNames().filter((name) => readProfile(name));
}

export function getProfileSummary(name) {
  const profile = readProfile(name);

  if (!profile) {
    return undefined;
  }

  const presets = profile.presets ?? {};
  const presetCount = Object.keys(presets).length;
  const locationCount = Object.values(presets).filter((entry) => entry?.location).length;

  return {
    id: profile.name ?? normalizeProfileName(name),
    displayName: profile.displayName ?? name,
    presetCount,
    locationCount,
    savedAt: profile.savedAt,
  };
}

export function saveProfile(name, dimensionId) {
  const normalized = normalizeProfileName(name);

  if (!normalized) {
    return { ok: false, reason: "invalid_name" };
  }

  const presets = {};
  let locationCount = 0;

  for (const presetId of CAMERA_PRESET_IDS) {
    const preset = cameraPlacementStore.getPreset(presetId, dimensionId);

    if (!preset.hasLocation && !preset.hasTarget) {
      continue;
    }

    presets[presetId] = {};

    if (preset.hasLocation && preset.location) {
      presets[presetId].location = { ...preset.location };
      locationCount += 1;
    }

    if (preset.hasTarget && preset.target) {
      presets[presetId].target = { ...preset.target };
    }
  }

  if (locationCount === 0) {
    return { ok: false, reason: "empty" };
  }

  const payload = {
    name: normalized,
    displayName: name.trim(),
    dimensionId,
    savedAt: Date.now(),
    presets,
  };

  world.setDynamicProperty(profileKey(normalized), JSON.stringify(payload));

  const names = readProfileNames();

  if (!names.includes(normalized)) {
    names.push(normalized);
    writeProfileNames(names);
  }

  return {
    ok: true,
    name: normalized,
    displayName: payload.displayName,
    locationCount,
    presetCount: Object.keys(presets).length,
  };
}

export function loadProfile(name, dimensionId) {
  const normalized = normalizeProfileName(name);
  const profile = readProfile(normalized);

  if (!profile?.presets) {
    return { ok: false, reason: "not_found" };
  }

  let locationCount = 0;
  let targetCount = 0;

  for (const [presetId, stored] of Object.entries(profile.presets)) {
    if (stored.location) {
      cameraPlacementStore.setLocation(presetId, dimensionId, stored.location);
      locationCount += 1;
    }

    if (stored.target) {
      cameraPlacementStore.setTarget(presetId, dimensionId, stored.target);
      targetCount += 1;
    }
  }

  return {
    ok: true,
    name: normalized,
    displayName: profile.displayName ?? normalized,
    locationCount,
    targetCount,
  };
}

export function deleteProfile(name) {
  const normalized = normalizeProfileName(name);

  if (!readProfile(normalized)) {
    return { ok: false, reason: "not_found" };
  }

  world.setDynamicProperty(profileKey(normalized), undefined);
  writeProfileNames(readProfileNames().filter((entry) => entry !== normalized));

  return { ok: true, name: normalized };
}
