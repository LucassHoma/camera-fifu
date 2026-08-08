import { BaseCameraMode } from "./baseMode.js";
import { PlayerCameraMode } from "./playerCamera.js";
import { FixedCameraMode } from "./fixedCamera.js";
import { findPlayerByName } from "../services/playerSelector.js";
import { distanceSquared } from "../math.js";
import { CAMERA_CONFIG } from "../config.js";

/**
 * Câmera 8 — pré-jogo.
 * Segue MITPlay10 (configurável). Se estiver a >200 blocos do operador, usa Câmera 4, 5 ou 6 aleatória.
 */
export class PreGameCameraMode extends BaseCameraMode {
  constructor(settings = CAMERA_CONFIG.pregameCamera) {
    super(settings);
    this.playerMode = new PlayerCameraMode(CAMERA_CONFIG.playerCamera);
    this.fixedMode = new FixedCameraMode(settings.fixedPresets?.[0] ?? "camera_torcida");
    this.activeSubMode = "follow";
    this.fixedPresetId = this.fixedMode.presetId;
    this.hostIdleTicks = 0;
    this.lastHostSample = undefined;
    this.idleMessageShown = false;
  }

  onExit(manager) {
    this.playerMode.onExit();
    this.resetHostIdle();
    this.debugContext = {};
  }

  getActiveSubMode() {
    return this.activeSubMode;
  }

  pickRandomFixedPreset() {
    const presets = this.settings.fixedPresets ?? [
      "camera_torcida",
      "camera_gol",
      "camera_lateral",
    ];
    const index = Math.floor(Math.random() * presets.length);

    return presets[index];
  }

  resetHostIdle() {
    this.hostIdleTicks = 0;
    this.lastHostSample = undefined;
    this.idleMessageShown = false;
  }

  updateHostIdle(manager, host) {
    const threshold = this.settings.idleMoveThreshold ?? 0.25;
    const thresholdSquared = threshold * threshold;
    const tickStep = CAMERA_CONFIG.updateIntervalTicks ?? 1;

    if (!this.lastHostSample) {
      this.lastHostSample = {
        x: host.location.x,
        y: host.location.y,
        z: host.location.z,
      };
      this.hostIdleTicks = 0;
      return;
    }

    const moved = distanceSquared(this.lastHostSample, host.location) > thresholdSquared;

    if (moved) {
      this.lastHostSample = {
        x: host.location.x,
        y: host.location.y,
        z: host.location.z,
      };
      this.hostIdleTicks = 0;
      this.idleMessageShown = false;
      return;
    }

    this.hostIdleTicks += tickStep;

    const idleSeconds = this.settings.idleMessageSeconds ?? 40;
    const idleTicks = idleSeconds * 20;

    if (this.hostIdleTicks >= idleTicks && !this.idleMessageShown) {
      this.idleMessageShown = true;
      this.showIdleMessage(manager);
    }
  }

  showIdleMessage(manager) {
    const player = manager.player;

    if (!player?.isValid) {
      return;
    }

    const title = this.settings.idleMessage ?? "Voltamos já";
    const subtitle = this.settings.idleMessageSubtitle ?? "Aguarde um instante";

    try {
      player.onScreenDisplay.setTitle(`§f${title}`, {
        subtitle: `§7${subtitle}`,
        fadeInDuration: 10,
        stayDuration: 70,
        fadeOutDuration: 20,
      });
    } catch {
      player.sendMessage(`§e§l${title} §7— ${subtitle}`);
    }
  }

  computeTarget(manager) {
    const host = findPlayerByName(manager.player.dimension, this.settings.playerName);
    const maxDistance = this.settings.maxFollowDistance ?? 200;
    const maxDistanceSquared = maxDistance * maxDistance;

    if (host?.isValid) {
      const distSquared = distanceSquared(manager.player.location, host.location);

      if (distSquared <= maxDistanceSquared) {
        this.activeSubMode = "follow";
        this.playerMode.assignTarget(host);
        this.updateHostIdle(manager, host);

        this.debugContext.pregameSubMode = "follow";
        this.debugContext.targetName = host.name;
        this.debugContext.hostIdleSeconds = Math.floor(this.hostIdleTicks / 20);

        return this.playerMode.computeTarget(manager);
      }
    }

    this.resetHostIdle();

    if (this.activeSubMode === "follow") {
      this.fixedPresetId = this.pickRandomFixedPreset();
      this.fixedMode = new FixedCameraMode(this.fixedPresetId);
    }

    this.activeSubMode = "fixed";
    this.debugContext.pregameSubMode = "fixed";
    this.debugContext.presetId = this.fixedPresetId;
    this.debugContext.targetName = this.settings.playerName ?? "host";

    return this.fixedMode.computeTarget(manager);
  }

  usesFixedLocation() {
    return this.activeSubMode === "fixed";
  }
}
