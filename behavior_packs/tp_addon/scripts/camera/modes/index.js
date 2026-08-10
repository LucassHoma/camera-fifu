import { AutoCameraMode } from "./autoCamera.js";
import { BallCameraMode } from "./ballCamera.js";
import { PlayerCameraMode } from "./playerCamera.js";
import { PreGameCameraMode } from "./pregameCamera.js";
import { SidelineZoomCameraMode } from "./sidelineZoomCamera.js";
import { FixedCameraMode } from "./fixedCamera.js";
import { DEFAULT_FIXED_PRESET } from "../config.js";

/** Registro de modos dinâmicos — expanda aqui (celebration, replay, etc.). */
export const CAMERA_MODES = {
  sidelineZoom: SidelineZoomCameraMode,
  auto: AutoCameraMode,
  ball: BallCameraMode,
  player: PlayerCameraMode,
  pregame: PreGameCameraMode,
  crowd: FixedCameraMode,
};

export function createCameraMode(modeId, options = {}) {
  if (modeId === "crowd" || modeId === "fixed") {
    const presetId = options.presetId ?? DEFAULT_FIXED_PRESET;
    return new FixedCameraMode(presetId);
  }

  const ModeClass = CAMERA_MODES[modeId];

  if (!ModeClass || ModeClass === FixedCameraMode) {
    return undefined;
  }

  return new ModeClass();
}

export function createFixedCameraMode(presetId) {
  return new FixedCameraMode(presetId);
}
