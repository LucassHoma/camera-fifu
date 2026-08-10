import { BROADCAST_CHECKLIST } from "../config.js";

/**
 * Mostra o checklist de pré-transmissão no chat do operador.
 */
export function showBroadcastChecklist(player) {
  if (!player?.isValid) {
    return;
  }

  player.sendMessage("§6§l[Camera-shino] Checklist — antes de ir ao ar");
  player.sendMessage("§7Clique direito neste item sempre que precisar revisar.");

  for (const line of BROADCAST_CHECKLIST) {
    player.sendMessage(line);
  }
}
