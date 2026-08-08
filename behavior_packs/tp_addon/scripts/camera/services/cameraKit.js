import { ItemStack } from "@minecraft/server";
import { CAMERA_CONFIG, CAMERA_KIT_ITEMS } from "../config.js";
/**
 * Entrega o kit de transmissão ao operador.
 * Usa inventário direto + fallback de comando.
 */
export function giveCameraKit(player) {
  if (!player?.isValid) {
    return { given: 0, failed: 0 };
  }

  if (!player.hasTag(CAMERA_CONFIG.operatorTag)) {
    return { given: 0, failed: 0 };
  }

  let given = 0;
  let failed = 0;

  for (const entry of CAMERA_KIT_ITEMS) {
    if (tryGiveItemStack(player, entry.id, entry.amount ?? 1)) {
      given += 1;
    } else if (tryGiveCommand(player, entry.id, entry.amount ?? 1)) {
      given += 1;
    } else {
      failed += 1;
    }
  }

  if (given > 0) {
    player.sendMessage(`§a[TP] Kit recebido (§f${given}§a itens). Use §fChecklist§a e §fGuia§a (clique direito).`);
  }

  if (failed > 0) {
    player.sendMessage(
      `§c[TP] ${failed} item(ns) não puderam ser entregues. Ative Beta APIs e recarregue o addon.`
    );
  }

  return { given, failed };
}

function tryGiveItemStack(player, typeId, amount) {
  try {
    const inventory = player.getComponent("minecraft:inventory");

    if (!inventory?.container) {
      return false;
    }

    const stack = new ItemStack(typeId, amount);
    const leftover = inventory.container.addItem(stack);

    return leftover === undefined;
  } catch {
    return false;
  }
}

function tryGiveCommand(player, typeId, amount) {
  try {
    if (typeof player.runCommand !== "function") {
      return false;
    }

    player.runCommand(`give @s ${typeId} ${amount}`);
    return true;
  } catch {
    return false;
  }
}
