import { BaseCameraMode } from "./baseMode.js";
import { cameraPlacementStore } from "../services/cameraPlacementStore.js";

export class FixedCameraMode extends BaseCameraMode {
  constructor(presetId) {
    super({ smoothFactor: 1 });
    this.presetId = presetId;
  }

  computeTarget(manager) {
    const preset = cameraPlacementStore.getPreset(this.presetId, manager.player.dimension.id);

    if (!preset.location || !preset.target) {
      this.debugContext.presetId = this.presetId;
      this.debugContext.ballState = "missing-preset";
      return undefined;
    }

    this.debugContext.presetId = this.presetId;
    this.debugContext.targetName = preset.label ?? this.presetId;
    this.debugContext.ballState = preset.hasLocation ? "fixed-marker" : "fixed-config";

    return {
      location: preset.location,
      facingLocation: preset.target,
    };
  }

  getSmoothFactor() {
    return 1;
  }

  usesFixedLocation() {
    return true;
  }
}
