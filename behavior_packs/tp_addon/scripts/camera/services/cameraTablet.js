import { system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { CAMERA_CONFIG } from "../config.js";
import {
  deleteProfile,
  getProfileSummary,
  listProfileNames,
  loadProfile,
  saveProfile,
} from "./cameraProfileStore.js";

export const CAMERA_TABLET_ITEM_ID = "tp:tablet_presets";

function send(player, message) {
  player.sendMessage(message);
}

async function promptProfileName(player, title, placeholder) {
  const form = new ModalFormData()
    .title(title)
    .textField("Nome do preset", placeholder);

  const response = await form.show(player);

  if (response.canceled) {
    return undefined;
  }

  const name = `${response.formValues?.[0] ?? ""}`.trim();
  return name || undefined;
}

async function chooseProfile(player, title, body, profiles) {
  const form = new ActionFormData().title(title).body(body);

  for (const profileId of profiles) {
    const summary = getProfileSummary(profileId);
    const label = summary?.displayName ?? profileId;
    const count = summary?.locationCount ?? 0;

    form.button(`${label}\n§7${count} posição(ões)`);
  }

  form.button("§cCancelar");

  const response = await form.show(player);

  if (response.canceled || response.selection === undefined) {
    return undefined;
  }

  if (response.selection >= profiles.length) {
    return undefined;
  }

  return profiles[response.selection];
}

export async function openCameraTablet(player) {
  if (!player?.isValid) {
    return;
  }

  const form = new ActionFormData()
    .title("§1Tablet de Presets")
    .body("Salve e carregue posições das câmeras por estádio.\nPosicione os marcadores antes de salvar.")
    .button("§aSalvar preset")
    .button("§bCarregar preset")
    .button("§fListar presets")
    .button("§cApagar preset");

  let response;

  try {
    response = await form.show(player);
  } catch {
    send(player, "§c[Camera-shino] UI indisponível. Ative §fBeta APIs§c e recarregue o addon.");
    return;
  }

  if (response.canceled || response.selection === undefined) {
    return;
  }

  const dimensionId = player.dimension.id;

  switch (response.selection) {
    case 0: {
      const name = await promptProfileName(player, "Salvar preset", "zenkai");

      if (!name) {
        return;
      }

      const result = saveProfile(name, dimensionId);

      if (!result.ok && result.reason === "empty") {
        send(
          player,
          "§c[Camera-shino] Nenhuma posição salva. Coloque os blocos §fPosição/Mira Câmera§c no campo primeiro."
        );
        return;
      }

      if (!result.ok) {
        send(player, "§c[Camera-shino] Nome de preset inválido.");
        return;
      }

      send(
        player,
        `§a[Camera-shino] Preset §f${result.displayName}§a salvo (§f${result.locationCount}§a posições, §f${result.presetCount}§a câmeras).`
      );
      return;
    }

    case 1: {
      const profiles = listProfileNames();

      if (profiles.length === 0) {
        send(player, "§e[Camera-shino] Nenhum preset salvo ainda.");
        return;
      }

      const selected = await chooseProfile(
        player,
        "Carregar preset",
        "Escolha o estádio para restaurar as câmeras.",
        profiles
      );

      if (!selected) {
        return;
      }

      const result = loadProfile(selected, dimensionId);

      if (!result.ok) {
        send(player, "§c[Camera-shino] Preset não encontrado.");
        return;
      }

      send(
        player,
        `§a[Camera-shino] Preset §f${result.displayName}§a carregado (§f${result.locationCount}§a posições).`
      );
      return;
    }

    case 2: {
      const profiles = listProfileNames();

      if (profiles.length === 0) {
        send(player, "§e[Camera-shino] Nenhum preset salvo.");
        return;
      }

      send(player, "§b§l[Camera-shino] Presets salvos");

      for (const profileId of profiles) {
        const summary = getProfileSummary(profileId);

        if (!summary) {
          continue;
        }

        send(
          player,
          `§f• ${summary.displayName} §7— §f${summary.locationCount}§7 pos., §f${summary.presetCount}§7 câmeras`
        );
      }

      return;
    }

    case 3: {
      const profiles = listProfileNames();

      if (profiles.length === 0) {
        send(player, "§e[Camera-shino] Nenhum preset para apagar.");
        return;
      }

      const selected = await chooseProfile(
        player,
        "Apagar preset",
        "Escolha o preset que deseja remover.",
        profiles
      );

      if (!selected) {
        return;
      }

      const summary = getProfileSummary(selected);
      const confirm = new ActionFormData()
        .title("Confirmar")
        .body(`Apagar o preset §f${summary?.displayName ?? selected}§r?`)
        .button("§cSim, apagar")
        .button("Cancelar");

      const confirmResponse = await confirm.show(player);

      if (confirmResponse.canceled || confirmResponse.selection !== 0) {
        send(player, "§7[Camera-shino] Apagar cancelado.");
        return;
      }

      const result = deleteProfile(selected);

      if (!result.ok) {
        send(player, "§c[Camera-shino] Preset não encontrado.");
        return;
      }

      send(player, `§a[Camera-shino] Preset §f${summary?.displayName ?? selected}§a apagado.`);
      return;
    }

    default:
      return;
  }
}

export function handleCameraTabletUse(player) {
  system.run(() => {
    openCameraTablet(player);
  });
}
