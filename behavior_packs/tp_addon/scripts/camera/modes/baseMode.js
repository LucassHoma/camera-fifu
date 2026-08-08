/**
 * Contrato base para modos de câmera modulares.
 */
import { CAMERA_CONFIG } from "../config.js";

export class BaseCameraMode {
  constructor(settings) {
    this.settings = settings;
    this.state = {
      directionX: 0,
      directionZ: 1,
      lastLocation: { x: 0, y: 0, z: 0 },
    };
    this.debugContext = {};
  }

  onEnter(_manager, _isSwitch) {}

  onExit(_manager) {
    this.debugContext = {};
  }

  /**
   * @returns {{ location: import("@minecraft/server").Vector3, facingLocation: import("@minecraft/server").Vector3 } | undefined}
   */
  computeTarget(_manager) {
    return undefined;
  }

  getSmoothFactor() {
    return this.settings.smoothFactor ?? 0.15;
  }

  getDebugContext() {
    return this.debugContext;
  }

  /** Posição definida por marcador — não aplicar correção de altura automática. */
  usesFixedLocation() {
    return false;
  }

  getFov(_manager, _target) {
    return CAMERA_CONFIG.defaultFov ?? 70;
  }
}
