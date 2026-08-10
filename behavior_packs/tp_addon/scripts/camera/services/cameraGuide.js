import { CAMERA_GUIDE_LINES } from "../config.js";

/**
 * Mostra o guia rápido das câmeras no chat do operador.
 */
export function showCameraGuide(player) {
  if (!player?.isValid) {
    return;
  }

  player.sendMessage("§b§l[Camera-shino] Guia das câmeras");
  player.sendMessage("§7Clique direito neste item para ver o que cada número faz.");

  for (const line of CAMERA_GUIDE_LINES) {
    player.sendMessage(line);
  }
}
