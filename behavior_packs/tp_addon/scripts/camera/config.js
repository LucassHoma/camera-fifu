/**
 * Configurações centralizadas do sistema de câmeras.
 * Ajuste estes valores conforme o campo e o equipamento de transmissão.
 */
export const CAMERA_CONFIG = {
  operatorTag: "tv_operator",
  celebrateTag: "can_celebrate",
  refereeTag: "juiz",
  ballEntityType: "fc:ball",

  debug: false,
  /** Intervalo entre logs de debug (ticks de câmera). */
  debugIntervalTicks: 40,
  /** Envia debug também no chat do operador. */
  debugToChat: false,

  /** Intervalo principal de atualização da câmera (ticks). 1 = 20 FPS no TPS padrão. */
  updateIntervalTicks: 1,

  /**
   * Zoom usa /camera fov_set (Bedrock 1.21.100+) ou camera.setFov (Beta APIs).
   * Requer cheats ativos para o operador.
   */
  /** Intervalo entre buscas da bola quando a referência é inválida (ticks). */
  ballSearchIntervalTicks: 40,

  /** Intervalo de verificação de comemoração (ticks). */
  celebrateCheckIntervalTicks: 40,

  scriptEventId: "tp:camera",

  /** Comando de chat para receber o kit (somente tv_operator). */
  chatKitCommand: ".camkit",

  checklistItemId: "tp:checklist",
  cameraGuideItemId: "tp:guia_cameras",
  tabletPresetsItemId: "tp:tablet_presets",
  transmitModeItemId: "tp:cam_passagem",
  transmitModeItemIdOn: "tp:cam_passagem_on",
  /** Bloco de câmera de campo (comemoração). */
  cameraBroadcastBlockId: "tp:camera_broadcast",

  /** Modo Transmitir: toggle na mão principal, HUD limpo e follow da bola. */
  transmitMode: {
    checkRadius: 2.75,
    minDistance: 1.05,
    pushStrength: 0.5,
    invisibilitySeconds: 30,
    slowFallingSeconds: 30,
    slowFallingAmplifier: 255,
    hideHud: true,
    /** Elementos do /hud hide — hotbar fica visível para trocar câmeras. */
    hideHudElements: ["paper_doll", "armor", "tooltips", "touch_controls"],
    /** Teleporta o operador acima da bola a cada N ticks (20 = 1s). */
    ballFollowIntervalTicks: 20,
    ballFollowHeight: 20,
    ballGracePeriodTicks: 40,
  },

  /** @deprecated Use transmitModeItemId */
  ballBypassItemId: "tp:cam_passagem",

  /** @deprecated Use transmitMode */
  ballBypass: {
    checkRadius: 2.75,
    minDistance: 1.05,
    pushStrength: 0.5,
  },

  /** Linhas exibidas ao usar o item Checklist (clique direito). */
  broadcastChecklist: [
    "§f[ ] §7Tag §ftv_operator§7 no operador",
    "§f[ ] §7Tag §fjuiz§7 no árbitro",
    "§f[ ] §7Marcadores das câmeras §f4, 5 e 6§7 posicionados e testados",
    "§f[ ] §7Marcador lateral §fPosição Câmera 6§7 para a Câmera 1",
    "§f[ ] §7Blocos §ftp:camera_broadcast§7 nos pontos de comemoração",
    "§f[ ] §7Marcador da câmera §f2§7 (Posição Câmera 2) no campo",
    "§f[ ] §7Bola §ffc:ball§7 funcionando (pack Futcraft ativo)",
    "§f[ ] §7OBS capturando a janela certa do Minecraft da câmera",
    "§f[ ] §7Testar câmeras §f1, 2, 3 e 8§7 por alguns segundos",
    "§f[ ] §7Content Log desligado",
    "§f[ ] §7Pré-jogo: câmera §f8§7 | Jogo: câmera §f1§7 (lateral com zoom)",
  ],

  /** Linhas exibidas ao usar o item Guia das Câmeras (clique direito). */
  cameraGuideLines: [
    "§a1 §7— Lateral com zoom (segue jogadores na linha de fundo)",
    "§a2 §7— Câmera da bola",
    "§a3 §7— Jogador com a bola ou que fez gol",
    "§a4, 5, 6 §7— Câmeras fixas no estádio",
    "§a7 §7— Volta à visão normal",
    "§a8 §7— Pré-jogo / seguir juiz",
    "§e📷 §7— Câmera de Campo: §fclique em cima de um bloco§7 do chão (gramado/concreto)",
  ],

  /** FOV padrão do jogador (graus). Zoom = defaultFov / multiplier. */
  defaultFov: 70,

  safety: {
    /** Verifica colisão básica a cada N ticks de câmera. */
    checkIntervalTicks: 6,
    /** Altura mínima acima do topo do bloco sólido (olhos ~1.62 acima do chão). */
    minHeightAboveGround: 0.62,
    /** Elevação mínima quando a câmera está dentro de bloco sólido. */
    minClearanceAboveBlock: 1.5,
  },

  ballCamera: {
    /** Suavização da mira (a posição vem do marcador fixo). */
    smoothFactor: 0.45,
    focusHeightOffset: 0.6,
    celebrationFocusHeightOffset: 1.2,
    /** Mantém última mira válida por N ticks se a bola sumir. */
    gracePeriodTicks: 80,
    /** Zoom automático por distância da bola (Câmera 2). FOV mínimo do jogo: 30. */
    zoom: {
      easeSeconds: 0.5,
      tiers: [
        { minDistance: 21, multiplier: 1.5, fov: 47 },
        { minDistance: 0, multiplier: 1, fov: 70 },
      ],
    },
  },

  playerCamera: {
    distance: 11,
    minDistance: 8,
    height: 5,
    lookAhead: 2,
    focusHeightOffset: 1.2,
    smoothFactor: 0.45,
    maxTargetDistance: 80,
    /** Reavalia o jogador-alvo a cada N ticks de câmera. */
    targetSearchIntervalTicks: 2,
    /** Suavização da direção da câmera (menor = mais lento / estável). */
    directionSmoothFactor: 0.08,
    /** Ignora micro-movimentos antes de recalcular direção. */
    minMovementDeltaSquared: 0.008,
    /** Peso da direção que o jogador olha vs. velocidade (0–1). */
    viewDirectionBlend: 0.6,
    /** Só troca de jogador se o novo ficar mais perto da bola por N segundos. */
    targetHoldSeconds: 1.5,
  },

  sidelineZoomCamera: {
    smoothFactor: 0.45,
    focusHeightOffset: 1.0,
    celebrationFocusHeightOffset: 1.2,
    gracePeriodTicks: 80,
    targetHoldSeconds: 1.5,
    /** Raio máximo bola↔jogador para a Câmera 1 (campos grandes). */
    maxTargetDistance: 120,
    /** Zoom gradual por distância (Câmera 1). FOV mínimo do jogo: 30. */
    zoom: {
      easeSeconds: 0.75,
      minFov: 30,
      maxFov: 52,
      nearDistance: 6,
      farDistance: 40,
      /** Suaviza mudanças de distância antes de calcular o FOV-alvo. */
      distanceSmoothFactor: 0.1,
    },
  },

  autoCamera: {
    gracePeriodTicks: 80,
    director: {
      /** Intervalo entre decisões do diretor automático (ticks). */
      checkIntervalTicks: 10,
      /** Distância bola↔jogador para considerar posse. */
      playerNearBallDistance: 14,
      /** Tempo com jogador perto da bola antes de ir para Câmera 3 (segundos). */
      playerNearBallHoldSeconds: 2,
      /** Tempo seguindo artilheiro após gol/comemoração (segundos). */
      celebrateCutSeconds: 5,
    },
  },

  pregameCamera: {
    playerName: "MITPlay10",
    maxFollowDistance: 200,
    fixedPresets: ["camera_torcida", "camera_gol", "camera_lateral"],
    /** Tempo parado antes de avisar o operador (segundos). */
    idleMessageSeconds: 40,
    /** Deslocamento mínimo para considerar movimento (blocos). */
    idleMoveThreshold: 0.25,
    idleMessage: "Voltamos já",
    idleMessageSubtitle: "Aguarde um instante",
  },
};

/**
 * Presets de câmeras fixas/cinematográficas.
 * Adicione novos presets aqui (ex.: camera_gol, camera_lateral).
 */
export const FIXED_CAMERA_PRESETS = {
  camera_bola: {
    id: "camera_bola",
    label: "Bola",
    location: { x: 0, y: 12, z: -20 },
    target: { x: 0, y: 2, z: 0 },
  },
  camera_torcida: {
    id: "camera_torcida",
    label: "Torcida",
    location: { x: 0, y: 22, z: -45 },
    target: { x: 0, y: 4, z: 0 },
  },
  camera_gol: {
    id: "camera_gol",
    label: "Gol",
    location: { x: 0, y: 8, z: 40 },
    target: { x: 0, y: 2, z: 0 },
  },
  camera_lateral: {
    id: "camera_lateral",
    label: "Lateral",
    location: { x: 35, y: 10, z: 0 },
    target: { x: 0, y: 2, z: 0 },
  },
};

/** Preset fixo padrão usado por F8 / crowd. */
export const DEFAULT_FIXED_PRESET = "camera_torcida";

/** Aliases de presets fixos (além dos modos principais). */
export const FIXED_CAMERA_ALIASES = {
  crowd: "camera_torcida",
  torcida: "camera_torcida",
  f8: "camera_torcida",
  camera_torcida: "camera_torcida",
  gol: "camera_gol",
  camera_gol: "camera_gol",
  lateral: "camera_lateral",
  camera_lateral: "camera_lateral",
  camera_bola: "camera_bola",
  bola: "camera_bola",
  ball: "camera_bola",
};

/** Bloco colocado = posição da câmera fixa. */
export const CAMERA_MARKER_BLOCKS = {
  "tp:camera_bola": "camera_bola",
  "tp:camera_torcida": "camera_torcida",
  "tp:camera_gol": "camera_gol",
  "tp:camera_lateral": "camera_lateral",
};

/** Bloco colocado = ponto de mira da câmera fixa. */
export const CAMERA_MIRA_BLOCKS = {
  "tp:mira_torcida": "camera_torcida",
  "tp:mira_gol": "camera_gol",
  "tp:mira_lateral": "camera_lateral",
};

export const CHAT_KIT_COMMAND = CAMERA_CONFIG.chatKitCommand;
export const CHECKLIST_ITEM_ID = CAMERA_CONFIG.checklistItemId;
export const CAMERA_GUIDE_ITEM_ID = CAMERA_CONFIG.cameraGuideItemId;
export const BROADCAST_CHECKLIST = CAMERA_CONFIG.broadcastChecklist;
export const CAMERA_GUIDE_LINES = CAMERA_CONFIG.cameraGuideLines;

/** Itens informativos (clique direito = mostra texto no chat). */
export const CAMERA_INFO_ITEMS = {
  [CHECKLIST_ITEM_ID]: "checklist",
  [CAMERA_GUIDE_ITEM_ID]: "guide",
};

/** Item usado (clique direito) = ativa modo de câmera. */
export const CAMERA_CONTROL_ITEMS = {
  "tp:controle_auto": { kind: "mode", modeId: "sidelineZoom", label: "Câmera 1" },
  "tp:controle_bola": { kind: "mode", modeId: "ball", label: "Câmera 2" },
  "tp:controle_jogador": { kind: "mode", modeId: "player", label: "Câmera 3" },
  "tp:controle_torcida": { kind: "fixed", presetId: "camera_torcida", label: "Câmera 4" },
  "tp:controle_gol": { kind: "fixed", presetId: "camera_gol", label: "Câmera 5" },
  "tp:controle_lateral": { kind: "fixed", presetId: "camera_lateral", label: "Câmera 6" },
  "tp:controle_normal": { kind: "mode", modeId: "normal", label: "Câmera 7" },
  "tp:controle_pregame": { kind: "mode", modeId: "pregame", label: "Câmera 8" },
};

/** Kit entregue via .camkit (somente tv_operator). */
export const CAMERA_KIT_ITEMS = [
  { id: "tp:controle_auto", amount: 1 },
  { id: "tp:controle_bola", amount: 1 },
  { id: "tp:controle_jogador", amount: 1 },
  { id: "tp:controle_torcida", amount: 1 },
  { id: "tp:controle_gol", amount: 1 },
  { id: "tp:controle_lateral", amount: 1 },
  { id: "tp:controle_normal", amount: 1 },
  { id: "tp:controle_pregame", amount: 1 },
  { id: "tp:checklist", amount: 1 },
  { id: "tp:guia_cameras", amount: 1 },
  { id: "tp:tablet_presets", amount: 1 },
  { id: "tp:cam_passagem", amount: 1 },
  { id: "tp:camera_bola", amount: 4 },
  { id: "tp:camera_torcida", amount: 4 },
  { id: "tp:mira_torcida", amount: 4 },
  { id: "tp:camera_gol", amount: 4 },
  { id: "tp:mira_gol", amount: 4 },
  { id: "tp:camera_lateral", amount: 4 },
  { id: "tp:mira_lateral", amount: 4 },
  { id: "tp:camera_broadcast", amount: 4 },
];

/** Mapeamento conceitual F5–F9 → modos internos. */
export const CAMERA_MODE_ALIASES = {
  f5: "sidelineZoom",
  sideline: "sidelineZoom",
  lateralzoom: "sidelineZoom",
  auto: "auto",
  automatico: "auto",

  f6: "ball",
  ball: "ball",
  bola: "ball",

  f7: "player",
  player: "player",
  jogador: "player",

  f8: "crowd",
  crowd: "crowd",
  torcida: "crowd",
  fixed: "crowd",

  f9: "normal",
  normal: "normal",
  padrao: "normal",
  default: "normal",

  pregame: "pregame",
  pre: "pregame",
  prejogo: "pregame",
};

/**
 * Resolve pedido de câmera vindo do scriptevent.
 * @returns {{ kind: "mode", modeId: string } | { kind: "fixed", presetId: string } | undefined}
 */
export function resolveCameraRequest(rawMessage) {
  const normalized = rawMessage.trim().toLowerCase();

  if (!normalized) {
    return undefined;
  }

  if (normalized === "kit" || normalized === "items" || normalized === "camkit") {
    return { kind: "kit" };
  }

  if (/^cam[1-8]$/.test(normalized) || /^camera[1-8]$/.test(normalized)) {
    const number = normalized.replace(/\D/g, "");
    return { kind: "cameraNumber", number: Number(number) };
  }

  const modeId = CAMERA_MODE_ALIASES[normalized];

  if (modeId) {
    return { kind: "mode", modeId };
  }

  if (FIXED_CAMERA_PRESETS[normalized]) {
    return { kind: "fixed", presetId: normalized };
  }

  const presetId = FIXED_CAMERA_ALIASES[normalized];

  if (presetId) {
    return { kind: "fixed", presetId };
  }

  return undefined;
}
