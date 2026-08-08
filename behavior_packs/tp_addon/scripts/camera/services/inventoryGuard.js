import { system, world } from "@minecraft/server";
import { isOperator, isProtectedTypeId } from "./permissions.js";

/**
 * Remove itens tp:* de jogadores sem permissão de operador.
 */
export function registerInventoryGuard() {
  system.runInterval(() => {
    for (const player of world.getPlayers()) {
      if (isOperator(player)) {
        continue;
      }

      stripProtectedItems(player);
    }
  }, 20);
}

function stripProtectedItems(player) {
  try {
    const inventory = player.getComponent("minecraft:inventory")?.container;

    if (!inventory) {
      return;
    }

    for (let slot = 0; slot < inventory.size; slot += 1) {
      const stack = inventory.getItem(slot);

      if (stack && isProtectedTypeId(stack.typeId)) {
        inventory.setItem(slot, undefined);
      }
    }
  } catch {
    // Inventário indisponível neste tick.
  }
}
