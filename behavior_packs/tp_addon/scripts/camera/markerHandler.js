import { world } from "@minecraft/server";
import { CAMERA_CONFIG, CAMERA_MARKER_BLOCKS, CAMERA_MIRA_BLOCKS } from "./config.js";
import { cameraPlacementStore } from "./services/cameraPlacementStore.js";
import { getViewDirection, computeAutoTarget } from "./math.js";
import { isOperator } from "./services/permissions.js";

function formatPos(vector) {
  return `${vector.x.toFixed(1)}, ${vector.y.toFixed(1)}, ${vector.z.toFixed(1)}`;
}

function blockCenter(blockLocation) {
  return {
    x: blockLocation.x + 0.5,
    y: blockLocation.y + 0.5,
    z: blockLocation.z + 0.5,
  };
}

const MARKER_LABELS = {
  camera_bola: "Câmera 2",
  camera_torcida: "Câmera 4",
  camera_gol: "Câmera 5",
  camera_lateral: "Câmera 6",
};

export function registerCameraMarkerHandlers() {
  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    if (!isOperator(event.player)) {
      return;
    }

    const blockId = event.block.typeId;
    const presetFromCamera = CAMERA_MARKER_BLOCKS[blockId];
    const presetFromMira = CAMERA_MIRA_BLOCKS[blockId];
    const dimensionId = event.player.dimension.id;

    if (presetFromCamera) {
      const center = blockCenter(event.block.location);
      const cameraLocation = {
        x: center.x,
        y: event.block.location.y + 1.62,
        z: center.z,
      };

      cameraPlacementStore.setLocation(presetFromCamera, dimensionId, cameraLocation);

      const preset = cameraPlacementStore.getPreset(presetFromCamera, dimensionId);

      if (!preset.hasTarget) {
        const viewDir = getViewDirection(event.player);
        const autoTarget = computeAutoTarget(cameraLocation, viewDir, 28);
        cameraPlacementStore.setTarget(presetFromCamera, dimensionId, autoTarget);
      }

      event.player.sendMessage(
        `§a[Camera-shino] Posição ${MARKER_LABELS[presetFromCamera] ?? presetFromCamera} §7→ §f${formatPos(cameraLocation)}`
      );
      return;
    }

    if (presetFromMira) {
      const target = blockCenter(event.block.location);
      cameraPlacementStore.setTarget(presetFromMira, dimensionId, target);

      event.player.sendMessage(
        `§a[Camera-shino] Mira ${MARKER_LABELS[presetFromMira] ?? presetFromMira} §7→ §f${formatPos(target)}`
      );
      return;
    }

    if (blockId === CAMERA_CONFIG.cameraBroadcastBlockId) {
      const spot = blockCenter(event.block.location);

      event.player.sendMessage(
        `§a[Camera-shino] Câmera de campo §7→ §f${formatPos(spot)}`
      );

      for (const player of event.player.dimension.getPlayers()) {
        if (player.id === event.player.id) {
          continue;
        }

        player.sendMessage(
          "§e📷 §7Comemore na frente desta câmera após marcar gol §7(transmissão)."
        );
      }
    }
  });
}
