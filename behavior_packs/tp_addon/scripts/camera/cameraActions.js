import { DEFAULT_FIXED_PRESET } from "./config.js";
import { getCameraManager } from "./cameraManager.js";

/** Mapeamento Câmera 1–8 → ação interna. */
const CAMERA_BY_NUMBER = {
  1: { kind: "mode", modeId: "sidelineZoom", label: "Câmera 1" },
  2: { kind: "mode", modeId: "ball", label: "Câmera 2" },
  3: { kind: "mode", modeId: "player", label: "Câmera 3" },
  4: { kind: "fixed", presetId: "camera_torcida", label: "Câmera 4" },
  5: { kind: "fixed", presetId: "camera_gol", label: "Câmera 5" },
  6: { kind: "fixed", presetId: "camera_lateral", label: "Câmera 6" },
  7: { kind: "mode", modeId: "normal", label: "Câmera 7" },
  8: { kind: "mode", modeId: "pregame", label: "Câmera 8" },
};

export function getCameraRequestByNumber(number) {
  return CAMERA_BY_NUMBER[number];
}

export function applyCameraRequest(player, request) {
  if (!request) {
    return false;
  }

  const manager = getCameraManager(player);

  if (request.kind === "mode" && request.modeId === "normal") {
    manager.clearMode(request.label ?? "Câmera 7");
    return true;
  }

  if (request.kind === "fixed") {
    manager.setMode("crowd", {
      presetId: request.presetId,
      label: request.label,
    });
    return true;
  }

  if (request.kind === "mode" && request.modeId === "crowd") {
    manager.setMode("crowd", {
      presetId: DEFAULT_FIXED_PRESET,
      label: request.label ?? "Câmera 4",
    });
    return true;
  }

  if (request.kind === "cameraNumber") {
    const mapped = getCameraRequestByNumber(request.number);

    if (!mapped) {
      player.sendMessage("§cCâmera inválida. Use Câmera 1 a 8.");
      return true;
    }

    return applyCameraRequest(player, mapped);
  }

  if (request.kind === "mode") {
    manager.setMode(request.modeId, { label: request.label });
    return true;
  }

  return false;
}
