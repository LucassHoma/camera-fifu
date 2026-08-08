import { CAMERA_CONFIG } from "../config.js";
import { cameraDebugLog } from "./debug.js";

const DEFAULT_FOV = () => CAMERA_CONFIG.defaultFov ?? 70;

function clampFov(fov) {
  return Math.max(30, Math.min(110, fov));
}

function runFovCommand(player, fov) {
  if (typeof player.runCommand !== "function") {
    return false;
  }

  const defaultFov = DEFAULT_FOV();
  const command =
    fov >= defaultFov - 0.5
      ? "camera @s fov_clear 0 linear"
      : `camera @s fov_set ${clampFov(fov).toFixed(1)} 0 linear`;

  try {
    player.runCommand(command);
    return true;
  } catch (error) {
    cameraDebugLog(`Comando FOV falhou (${command}): ${error}`);
    return false;
  }
}

/**
 * Aplica zoom via Script API e comando /camera fov_set.
 * Roda a cada tick — setCamera() pode resetar o FOV.
 */
export function applyCameraFov(player, fov) {
  if (!player?.isValid) {
    return false;
  }

  const targetFov = clampFov(fov);

  if (player.camera?.isValid && typeof player.camera.setFov === "function") {
    try {
      player.camera.setFov({
        fov: targetFov,
        easeOptions: {
          easeTime: 0,
        },
      });
    } catch (error) {
      cameraDebugLog(`setFov falhou (${targetFov}): ${error}`);
    }
  }

  return runFovCommand(player, targetFov);
}

export function resetCameraFov(player) {
  if (!player?.isValid) {
    return;
  }

  applyCameraFov(player, DEFAULT_FOV());
}
