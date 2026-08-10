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
  const failedIds = [];

  for (const entry of CAMERA_KIT_ITEMS) {
    if (tryGiveEntry(player, entry.id, entry.amount ?? 1)) {
      given += 1;
    } else {
      failedIds.push(entry.id);
    }
  }

  if (given > 0) {
    player.sendMessage(`§a[Camera-shino] Kit recebido (§f${given}§a itens). Use §fChecklist§a e §fGuia§a (clique direito).`);
  }

  if (failedIds.length > 0) {
    player.sendMessage(`§c[Camera-shino] Não entregue: §f${failedIds.join("§7, §f")}`);
    player.sendMessage(
      "§7Confira se BP+RP estão ativos, recarregue o mundo e veja o §fContent Log§7 por erros do bloco."
    );
  }

  return { given, failed: failedIds.length };
}

function tryGiveEntry(player, typeId, amount) {
  if (tryGiveItemStack(player, typeId, amount)) {
    return true;
  }

  if (tryGiveCommand(player, typeId, amount)) {
    return true;
  }

  return tryGiveOneByOne(player, typeId, amount);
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
  const command = `give @s ${typeId} ${amount}`;

  try {
    if (typeof player.runCommand === "function") {
      player.runCommand(command);
      return true;
    }
  } catch {
    // tenta via dimensão abaixo
  }

  try {
    player.dimension.runCommand(command);
    return true;
  } catch {
    return false;
  }
}

function tryGiveOneByOne(player, typeId, amount) {
  let delivered = 0;

  for (let index = 0; index < amount; index += 1) {
    if (tryGiveItemStack(player, typeId, 1)) {
      delivered += 1;
      continue;
    }

    if (!tryGiveCommand(player, typeId, 1)) {
      break;
    }

    delivered += 1;
  }

  return delivered === amount;
}
