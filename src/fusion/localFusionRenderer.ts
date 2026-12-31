import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import { ZONE_SHORT_LABELS } from './partCatalog';
import { getBundledPartAssetUrl } from './gameAssetsLoader';
import { RACE_FLAVOR_PROFILES } from './statCalculator';

export const FUSION_CANVAS_SIZE = 512;

export interface OpaqueBounds {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export type LegLocomotionType =
  | 'biped'
  | 'arachnid_insect'
  | 'hover_insect'
  | 'quadruped_centaur'
  | 'tracked_mech'
  | 'serpentine_tailed';

export interface LegRigConfig {
  locomotion: LegLocomotionType;
  /** X coordinate (in 512x512 sprite space) of the outer V-pelvis collar midpoint */
  hipSocketX: number;
  /** Y coordinate (in 512x512 sprite space) of the deep front V-collar seating line */
  hipSocketY: number;
  /** Base stage scale (relative to 512x512) including heroic war-mount mass multiplier */
  stageScale: number;
  /**
   * Optional horizontal connector taper (`>= 1.0`) applied ONLY to the upper V-pelvis collar rim
   * (`y < hipSocketY + 48`), keeping the top waist joint locked to ~90px Torso waist width while
   * the lower mount body (elephant, tank treads, scorpion legs) stays at full 1.34x-1.38x scale!
   */
  collarTaper?: number;
  /** True for flying/hovering insect abdomens that float above the ground shadow pad */
  isHovering?: boolean;
}

export interface LoadedPartSprite {
  partId: string;
  zone: BodyZoneId;
  src: string;
  img: HTMLImageElement;
  bounds: OpaqueBounds;
  /** Tight bounding box (alpha > 20) inside preparedCanvas coordinate space for O(1) Auto-Fit */
  opaqueBounds: OpaqueBounds;
  /** True when the sprite was generated & rigged on the canonical 512x512 Aschenwald Master-Rig */
  isMasterRig: boolean;
  /** Present on Master-Rig lower bodies (`legs`) for exact centaur/arachnid/hover/turret hip docking */
  legRigConfig?: LegRigConfig;
  /**
   * Prepared offscreen sprite with crisp outer silhouette, shared Aschenwald lighting grade,
   * and anatomical joint seating.
   */
  preparedCanvas: HTMLCanvasElement;
}

/**
 * Archetypes with complete 4-zone kits (`head`, `torso`, `arms`, `legs`) rigged onto
 * the canonical 512x512 Aschenwald Master-Rig v2 socket grid.
 */
export const MASTER_RIG_ARCHETYPES: ReadonlySet<string> = new Set([
  // Fraktion 1: Natürlich (8/8)
  'fuchs',
  'zebra',
  'giraffe',
  'schlange',
  'nashorn',
  'gorilla',
  'loewe',
  'elefant',
  // Fraktion 2: Insekt (8/8)
  'nachtmotte',
  'ameisenloewe',
  'tausendfuessler',
  'hornisse',
  'hirschkaefer',
  'vogelspinne',
  'gottesanbeterin',
  'skorpion',
  // Fraktion 3: Pflanzlich (8/8)
  'sporenpilz',
  'wuestenkaktus',
  'wurzeldorn',
  'trauerweide',
  'lianenwuerger',
  'blutrose',
  'venusfliegenfalle',
  'dorneneiche',
  // Fraktion 4: Mechanisch (8/8)
  'schweissbrennerdrohne',
  'kettenpanzerlaeufer',
  'uhrwerkassassine',
  'kreissaegenautomaton',
  'geschuetzzenturio',
  'lichtbogenwaechter',
  'dampfkolbenkoloss',
  'hochofengolem',
  // Flagships (Factions 6, 8)
  'vampirfuerst',
  'wyverndrache',
]);

/** Heads with long front-draping trunks/beards/tentacles that overlap in front of the Torso collar */
const DRAPING_FRONT_HEAD_ARCHETYPES: ReadonlySet<string> = new Set(['elefant']);

/**
 * Target stage coordinates where every Master-Rig leg's front V-collar closure locks onto the Torso waist
 * (`y = 322` seats the wide Torso waist belt 10px deeper into the V-pelvis cup, sealing 100% of the dark socket bowl).
 */
export const TARGET_HIP_SOCKET_STAGE_X = 256;
export const TARGET_HIP_SOCKET_STAGE_Y = 322;

/** Canonical stage width (px) of a 1.0x pelvis collar matching Master-Rig Torso waist (~86-92px) */
const BASE_PELVIS_COLLAR_STAGE_WIDTH = 88;

function computeCollarNormalizedLegScale(
  cupOuterWidth512: number,
  massMultiplier: number
): number {
  return (BASE_PELVIS_COLLAR_STAGE_WIDTH / cupOuterWidth512) * massMultiplier;
}

/**
 * Explicit hip-socket anchors & collar-normalized locomotion profiles for all Master-Rig v2 `legs` archetypes.
 */
export const MASTER_RIG_LEG_CONFIGS: Readonly<Record<string, LegRigConfig>> = {
  // === Canonical Master-Rig Bipeds ===
  fuchs: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  gorilla: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  loewe: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  gottesanbeterin: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  sporenpilz: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  wuestenkaktus: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  blutrose: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  venusfliegenfalle: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  dorneneiche: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  uhrwerkassassine: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  kreissaegenautomaton: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  geschuetzzenturio: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  lichtbogenwaechter: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  hochofengolem: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  vampirfuerst: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },
  wyverndrache: {
    locomotion: 'biped',
    hipSocketX: 256,
    hipSocketY: 115.0,
    stageScale: 240 / 512,
  },

  // === Fraktion 1 (Natürlich): 3/4-Front Centaurs & Coiled Serpent Naga ===
  zebra: {
    locomotion: 'quadruped_centaur',
    hipSocketX: 295.0,
    hipSocketY: 118.0,
    stageScale: computeCollarNormalizedLegScale(150, 1.32),
    collarTaper: 1.28,
  },
  giraffe: {
    // 3/4 front-left savanna centaur: V-collar on left (x=175), spotted hindquarters behind-right
    locomotion: 'quadruped_centaur',
    hipSocketX: 175.0,
    hipSocketY: 98.0,
    stageScale: computeCollarNormalizedLegScale(150, 1.32),
    collarTaper: 1.28,
  },
  schlange: {
    locomotion: 'serpentine_tailed',
    hipSocketX: 256.0,
    hipSocketY: 107.0,
    stageScale: computeCollarNormalizedLegScale(182, 1.26),
    collarTaper: 1.24,
  },
  nashorn: {
    locomotion: 'quadruped_centaur',
    hipSocketX: 296.0,
    hipSocketY: 135.0,
    stageScale: computeCollarNormalizedLegScale(152, 1.36),
    collarTaper: 1.3,
  },
  elefant: {
    locomotion: 'quadruped_centaur',
    hipSocketX: 295.0,
    hipSocketY: 164.0,
    stageScale: computeCollarNormalizedLegScale(130, 1.36),
    collarTaper: 1.3,
  },

  // === Fraktion 2 (Insekt): Hovering Abdomens, Coiled Centipede & 6-8 Legged Arachnids ===
  nachtmotte: {
    locomotion: 'hover_insect',
    hipSocketX: 248.5,
    hipSocketY: 124.0,
    stageScale: computeCollarNormalizedLegScale(147, 1.06),
    collarTaper: 1.05,
    isHovering: true,
  },
  ameisenloewe: {
    locomotion: 'arachnid_insect',
    hipSocketX: 246.0,
    hipSocketY: 140.0,
    stageScale: computeCollarNormalizedLegScale(144, 1.32),
    collarTaper: 1.28,
  },
  tausendfuessler: {
    locomotion: 'serpentine_tailed',
    hipSocketX: 256.0,
    hipSocketY: 107.0,
    stageScale: computeCollarNormalizedLegScale(182, 1.26),
    collarTaper: 1.24,
  },
  hornisse: {
    locomotion: 'hover_insect',
    hipSocketX: 248.5,
    hipSocketY: 141.0,
    stageScale: computeCollarNormalizedLegScale(151, 1.06),
    collarTaper: 1.05,
    isHovering: true,
  },
  hirschkaefer: {
    locomotion: 'arachnid_insect',
    hipSocketX: 246.0,
    hipSocketY: 141.0,
    stageScale: computeCollarNormalizedLegScale(142, 1.34),
    collarTaper: 1.3,
  },
  vogelspinne: {
    locomotion: 'arachnid_insect',
    hipSocketX: 246.0,
    hipSocketY: 141.0,
    stageScale: computeCollarNormalizedLegScale(142, 1.34),
    collarTaper: 1.3,
  },
  skorpion: {
    locomotion: 'arachnid_insect',
    hipSocketX: 250.0,
    hipSocketY: 145.0,
    stageScale: computeCollarNormalizedLegScale(146, 1.34),
    collarTaper: 1.3,
  },

  // === Fraktion 3 (Pflanzlich): Briar Arachnid, Swamp-Willow Root Base & Coiled Strangler-Vine Naga ===
  wurzeldorn: {
    locomotion: 'arachnid_insect',
    hipSocketX: 246.0,
    hipSocketY: 143.0,
    stageScale: computeCollarNormalizedLegScale(140, 1.34),
    collarTaper: 1.3,
  },
  trauerweide: {
    locomotion: 'serpentine_tailed',
    hipSocketX: 254.0,
    hipSocketY: 136.0,
    stageScale: computeCollarNormalizedLegScale(152, 1.32),
    collarTaper: 1.28,
  },
  lianenwuerger: {
    locomotion: 'serpentine_tailed',
    hipSocketX: 255.0,
    hipSocketY: 146.0,
    stageScale: computeCollarNormalizedLegScale(146, 1.28),
    collarTaper: 1.25,
  },

  // === Fraktion 4 (Mechanisch): Spider-Stilt Walker, Caterpillar Tank Treads & Quad-Piston Siege Walker ===
  schweissbrennerdrohne: {
    locomotion: 'arachnid_insect',
    hipSocketX: 247.0,
    hipSocketY: 121.0,
    stageScale: computeCollarNormalizedLegScale(144, 1.34),
    collarTaper: 1.48,
  },
  kettenpanzerlaeufer: {
    locomotion: 'tracked_mech',
    hipSocketX: 248.0,
    hipSocketY: 146.0,
    stageScale: computeCollarNormalizedLegScale(150, 1.38),
    collarTaper: 1.34,
  },
  dampfkolbenkoloss: {
    locomotion: 'tracked_mech',
    hipSocketX: 255.0,
    hipSocketY: 142.0,
    stageScale: computeCollarNormalizedLegScale(152, 1.38),
    collarTaper: 1.34,
  },
};

export function getMasterRigLegConfig(partId: string): LegRigConfig | undefined {
  const slug = partId.split('_').pop() ?? '';
  return MASTER_RIG_LEG_CONFIGS[slug];
}

export function computeLegRigPlacement(cfg: LegRigConfig): {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
} {
  const dw = Math.round(FUSION_CANVAS_SIZE * cfg.stageScale);
  const dh = dw;
  const dx = Math.round(TARGET_HIP_SOCKET_STAGE_X - cfg.hipSocketX * cfg.stageScale);
  const dy = Math.round(TARGET_HIP_SOCKET_STAGE_Y - cfg.hipSocketY * cfg.stageScale);
  return { dx, dy, dw, dh };
}

export function isMasterRigPartId(partId: string, zone?: BodyZoneId): boolean {
  const slug = partId.split('_').pop() ?? '';
  const resolvedZone = zone ?? inferZoneFromPartId(partId);
  if (resolvedZone === 'legs' && slug in MASTER_RIG_LEG_CONFIGS) {
    return true;
  }
  return MASTER_RIG_ARCHETYPES.has(slug);
}

/**
 * Exact locked stage placements on the 512x512 fusion stage for Master-Rig parts.
 * Note: `head` is scaled ~23% tighter (`204x204` + solid-cranium normalization) to eliminate
 * any "Bobblehead" effect while seating the neck tenon 17px deep inside the Torso collar cup.
 */
export const MASTER_RIG_STAGE_BOXES: Record<
  BodyZoneId,
  { dx: number; dy: number; dw: number; dh: number }
> = {
  legs: { dx: 136, dy: 268, dw: 240, dh: 240 },
  torso: { dx: 136, dy: 128, dw: 240, dh: 240 },
  arms: { dx: 129, dy: 131, dw: 254, dh: 254 },
  head: { dx: 154, dy: 28, dw: 204, dh: 204 },
};

const decodedSpriteCache = new Map<string, LoadedPartSprite>();
const inflightDecodeCache = new Map<string, Promise<LoadedPartSprite | null>>();

function inferZoneFromPartId(partId: string): BodyZoneId {
  if (partId.includes('_head_')) return 'head';
  if (partId.includes('_torso_')) return 'torso';
  if (partId.includes('_arms_')) return 'arms';
  if (partId.includes('_legs_')) return 'legs';
  return 'torso';
}

/** Measures tight alpha > 20 bounding box inside a prepared sprite canvas once at decode time. */
function computeCanvasTightBounds(canvas: HTMLCanvasElement): OpaqueBounds {
  const w = Math.max(1, canvas.width);
  const h = Math.max(1, canvas.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { sx: 0, sy: 0, sw: w, sh: h };
  }
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      const rowOffset = y * w;
      for (let x = 0; x < w; x++) {
        if (data[(rowOffset + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      return { sx: 0, sy: 0, sw: w, sh: h };
    }
    return {
      sx: minX,
      sy: minY,
      sw: Math.max(8, maxX - minX + 1),
      sh: Math.max(8, maxY - minY + 1),
    };
  } catch {
    return { sx: 0, sy: 0, sw: w, sh: h };
  }
}

/**
 * Prepares a canonical 512x512 Master-Rig sprite:
 * - Preserves exact 512x512 coordinate space & bold Darkest-Dungeon black comic-ink outlines
 * - On `head`, curves/seats the bottom of the cylindrical neck tenon along the Torso collar lip
 *   so the neck locks cleanly inside ANY Torso's hollow collar cup without protruding below it!
 */
function buildMasterRigPartCanvas(
  img: HTMLImageElement,
  zone: BodyZoneId,
  legRigConfig?: LegRigConfig,
  partId?: string
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = FUSION_CANVAS_SIZE;
  canvas.height = FUSION_CANVAS_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);

  const slug = partId?.split('_').pop() ?? '';
  if (zone === 'head' && !DRAPING_FRONT_HEAD_ARCHETYPES.has(slug)) {
    try {
      const imgData = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const d = imgData.data;
      // Curved collar-lip trim in 512x512 space (`y ~ 388 + 10 * (1 - ((x-256)/74)^2)`)
      for (let y = 374; y < FUSION_CANVAS_SIZE; y++) {
        for (let x = 168; x <= 344; x++) {
          const dxNorm = (x - 256) / 74;
          if (Math.abs(dxNorm) <= 1.15) {
            const curveY = 388 + 10 * Math.max(0, 1 - dxNorm * dxNorm);
            if (y > curveY) {
              const idx = (y * FUSION_CANVAS_SIZE + x) * 4;
              const fade = Math.max(0, 1 - (y - curveY) / 6);
              d[idx + 3] = Math.round(d[idx + 3] * fade);
            }
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } catch {
      // Ignore if pixel read is unavailable
    }
  } else if (
    zone === 'legs' &&
    legRigConfig?.collarTaper &&
    legRigConfig.collarTaper > 1.01
  ) {
    try {
      const taper = legRigConfig.collarTaper;
      const cx = legRigConfig.hipSocketX;
      const yFadeStart = legRigConfig.hipSocketY - 8;
      const yFadeEnd = legRigConfig.hipSocketY + 52;
      const maxRow = Math.min(FUSION_CANVAS_SIZE - 1, Math.ceil(yFadeEnd));
      const COLLAR_RADIUS_DST = 68;

      const srcImage = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const dstImage = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const src = srcImage.data;
      const dst = dstImage.data;

      for (let y = 0; y <= maxRow; y++) {
        let rowTaper = taper;
        if (y > yFadeStart) {
          const u = Math.min(1, (y - yFadeStart) / (yFadeEnd - yFadeStart));
          const t = 0.5 * (1 + Math.cos(Math.PI * u));
          rowTaper = 1 + (taper - 1) * t;
        }
        const rowBase = y * FUSION_CANVAS_SIZE;
        for (let x = 0; x < FUSION_CANVAS_SIZE; x++) {
          const deltaDst = x - cx;
          const absD = Math.abs(deltaDst);
          const deltaSrc =
            absD <= COLLAR_RADIUS_DST
              ? deltaDst * rowTaper
              : Math.sign(deltaDst) *
                (COLLAR_RADIUS_DST * rowTaper + (absD - COLLAR_RADIUS_DST));
          const xSrc = cx + deltaSrc;
          const outIdx = (rowBase + x) * 4;

          if (xSrc < 0 || xSrc >= FUSION_CANVAS_SIZE - 1) {
            dst[outIdx] = 0;
            dst[outIdx + 1] = 0;
            dst[outIdx + 2] = 0;
            dst[outIdx + 3] = 0;
            continue;
          }

          const x0 = Math.floor(xSrc);
          const fx = xSrc - x0;
          const i0 = (rowBase + x0) * 4;
          const i1 = i0 + 4;
          const a0 = src[i0 + 3] / 255;
          const a1 = src[i1 + 3] / 255;
          const aOut = a0 * (1 - fx) + a1 * fx;

          if (aOut <= 0.004) {
            dst[outIdx] = 0;
            dst[outIdx + 1] = 0;
            dst[outIdx + 2] = 0;
            dst[outIdx + 3] = 0;
          } else {
            const w0 = a0 * (1 - fx);
            const w1 = a1 * fx;
            dst[outIdx] = Math.round((src[i0] * w0 + src[i1] * w1) / aOut);
            dst[outIdx + 1] = Math.round((src[i0 + 1] * w0 + src[i1 + 1] * w1) / aOut);
            dst[outIdx + 2] = Math.round((src[i0 + 2] * w0 + src[i1 + 2] * w1) / aOut);
            dst[outIdx + 3] = Math.round(aOut * 255);
          }
        }
      }
      ctx.putImageData(dstImage, 0, 0);
    } catch {
      // Ignore if pixel read is unavailable
    }
  }

  return canvas;
}

/**
 * Computes tight visible bounding box once per decoded legacy PNG so non-rigged parts
 * still anchor cleanly inside their fallback anatomical slot.
 */
function computeOpaqueBounds(img: HTMLImageElement): OpaqueBounds {
  const w = Math.max(1, img.naturalWidth || FUSION_CANVAS_SIZE);
  const h = Math.max(1, img.naturalHeight || FUSION_CANVAS_SIZE);

  const sampleSize = 256;
  const c = document.createElement('canvas');
  c.width = sampleSize;
  c.height = sampleSize;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { sx: 0, sy: 0, sw: w, sh: h };
  }

  ctx.clearRect(0, 0, sampleSize, sampleSize);
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

  const cornerAlpha =
    (data[(2 * sampleSize + 2) * 4 + 3] +
      data[(2 * sampleSize + (sampleSize - 3)) * 4 + 3] +
      data[((sampleSize - 3) * sampleSize + 2) * 4 + 3] +
      data[((sampleSize - 3) * sampleSize + (sampleSize - 3)) * 4 + 3]) /
    4;

  if (cornerAlpha > 200) {
    c.width = 1;
    c.height = 1;
    const insetX = Math.round(w * 0.05);
    const insetY = Math.round(h * 0.05);
    return {
      sx: insetX,
      sy: insetY,
      sw: Math.max(16, w - insetX * 2),
      sh: Math.max(16, h - insetY * 2),
    };
  }

  let minX = sampleSize;
  let minY = sampleSize;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < sampleSize; y++) {
    const rowOffset = y * sampleSize;
    for (let x = 0; x < sampleSize; x++) {
      if (data[(rowOffset + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  c.width = 1;
  c.height = 1;

  if (maxX < minX || maxY < minY) {
    return { sx: 0, sy: 0, sw: w, sh: h };
  }

  const scaleX = w / sampleSize;
  const scaleY = h / sampleSize;
  const pad = 2;
  const sx = Math.max(0, Math.floor(minX * scaleX) - pad);
  const sy = Math.max(0, Math.floor(minY * scaleY) - pad);
  const ex = Math.min(w - 1, Math.ceil((maxX + 1) * scaleX) + pad);
  const ey = Math.min(h - 1, Math.ceil((maxY + 1) * scaleY) + pad);

  return {
    sx,
    sy,
    sw: Math.max(16, ex - sx + 1),
    sh: Math.max(16, ey - sy + 1),
  };
}

function buildPreparedPartCanvas(
  img: HTMLImageElement,
  bounds: OpaqueBounds,
  zone: BodyZoneId
): HTMLCanvasElement {
  const maxDim = 384;
  const scale = Math.min(1, maxDim / Math.max(bounds.sw, bounds.sh));
  const cw = Math.max(32, Math.round(bounds.sw * scale));
  const ch = Math.max(32, Math.round(bounds.sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, 0, 0, cw, ch);

  try {
    const imgData = ctx.getImageData(0, 0, cw, ch);
    const d = imgData.data;

    let lumSum = 0;
    let satSum = 0;
    let count = 0;
    for (let i = 0; i < d.length; i += 16) {
      const a = d[i + 3];
      if (a < 140) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
      satSum += maxC > 0 ? (maxC - minC) / maxC : 0;
      count++;
    }

    const meanLum = count > 20 ? lumSum / count : 108;
    const meanSat = count > 20 ? satSum / count : 0.34;
    const targetLum = 106;
    const rawGain = targetLum / Math.max(58, meanLum);
    const lumGain = 1 + (Math.max(0.76, Math.min(1.24, rawGain)) - 1) * 0.48;
    const satScale =
      meanSat > 0.38
        ? Math.max(0.76, 1 - (meanSat - 0.38) * 0.65)
        : meanSat < 0.16
          ? 1.06
          : 1.0;

    for (let y = 0; y < ch; y++) {
      const vNorm = y / Math.max(1, ch - 1);
      for (let x = 0; x < cw; x++) {
        const idx = (y * cw + x) * 4;
        const a = d[idx + 3];
        if (a === 0) continue;

        let r = d[idx] * lumGain;
        let g = d[idx + 1] * lumGain;
        let b = d[idx + 2] * lumGain;

        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * satScale;
        g = l + (g - l) * satScale;
        b = l + (b - l) * satScale;

        const uNorm = x / Math.max(1, cw - 1);
        const keyBias = (1 - uNorm * 0.45 - vNorm * 0.55) * 0.11;
        const shadowWeight = Math.max(0, 1 - l / 155);
        r = r * (1.01 + keyBias) + shadowWeight * 6.5;
        g = g * (0.985 + keyBias * 0.85) + shadowWeight * 4.2;
        b = b * (0.935 + keyBias * 0.55) + shadowWeight * 2.8;

        r = Math.max(11, Math.min(248, r));
        g = Math.max(8, Math.min(242, g));
        b = Math.max(7, Math.min(234, b));

        let seamAlpha = 1.0;
        if (zone === 'head') {
          if (vNorm > 0.87) {
            const t = (vNorm - 0.87) / 0.13;
            seamAlpha = 1 - t * t * 0.72;
          }
        } else if (zone === 'torso') {
          if (vNorm > 0.88) {
            const t = (vNorm - 0.88) / 0.12;
            seamAlpha = 1 - t * t * 0.62;
          }
        } else if (zone === 'legs') {
          if (vNorm < 0.15) {
            const t = 1 - vNorm / 0.15;
            seamAlpha = 1 - t * t * 0.68;
          }
        } else if (zone === 'arms') {
          const centerDist = Math.abs(uNorm - 0.5) * 2;
          if (centerDist < 0.34 && vNorm < 0.58) {
            const t = (0.34 - centerDist) / 0.34;
            seamAlpha = 1 - t * t * 0.55;
          }
        }

        d[idx] = Math.round(r);
        d[idx + 1] = Math.round(g);
        d[idx + 2] = Math.round(b);
        d[idx + 3] = Math.round(a * seamAlpha);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Fallback cleanly if canvas pixel access is blocked
  }

  return canvas;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error(`Körperteil-Grafik konnte nicht geladen werden: ${src}`));
    img.src = src;
  });
}

export function getDecodedPartSpriteSync(
  partId: string,
  preferredUrl?: string | null
): LoadedPartSprite | null {
  const key = preferredUrl ? `${partId}::${preferredUrl.slice(0, 64)}` : partId;
  return decodedSpriteCache.get(key) ?? decodedSpriteCache.get(partId) ?? null;
}

export async function preloadPartSprite(
  partId: string,
  preferredUrl?: string | null,
  explicitZone?: BodyZoneId
): Promise<LoadedPartSprite | null> {
  const src = preferredUrl || getBundledPartAssetUrl(partId);
  const zone = explicitZone ?? inferZoneFromPartId(partId);
  const masterRig = isMasterRigPartId(partId, zone);
  const legRigConfig = zone === 'legs' ? getMasterRigLegConfig(partId) : undefined;
  const cacheKey = preferredUrl ? `${partId}::${preferredUrl.slice(0, 64)}` : partId;

  const existing = decodedSpriteCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const inflight = inflightDecodeCache.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const buildEntry = (img: HTMLImageElement, finalSrc: string): LoadedPartSprite => {
    if (masterRig) {
      const preparedCanvas = buildMasterRigPartCanvas(img, zone, legRigConfig, partId);
      return {
        partId,
        zone,
        src: finalSrc,
        img,
        bounds: { sx: 0, sy: 0, sw: FUSION_CANVAS_SIZE, sh: FUSION_CANVAS_SIZE },
        opaqueBounds: computeCanvasTightBounds(preparedCanvas),
        isMasterRig: true,
        legRigConfig,
        preparedCanvas,
      };
    }
    const bounds = computeOpaqueBounds(img);
    const preparedCanvas = buildPreparedPartCanvas(img, bounds, zone);
    return {
      partId,
      zone,
      src: finalSrc,
      img,
      bounds,
      opaqueBounds: computeCanvasTightBounds(preparedCanvas),
      isMasterRig: false,
      preparedCanvas,
    };
  };

  const promise = (async (): Promise<LoadedPartSprite | null> => {
    try {
      const img = await loadHtmlImage(src);
      const entry = buildEntry(img, src);
      decodedSpriteCache.set(cacheKey, entry);
      if (!preferredUrl) {
        decodedSpriteCache.set(partId, entry);
      }
      return entry;
    } catch {
      if (preferredUrl) {
        try {
          const fallbackSrc = getBundledPartAssetUrl(partId);
          const img = await loadHtmlImage(fallbackSrc);
          const entry = buildEntry(img, fallbackSrc);
          decodedSpriteCache.set(partId, entry);
          return entry;
        } catch {
          return null;
        }
      }
      return null;
    } finally {
      inflightDecodeCache.delete(cacheKey);
    }
  })();

  inflightDecodeCache.set(cacheKey, promise);
  return promise;
}

interface AutoFitTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  shadowCx: number;
  shadowCy: number;
  shadowRx: number;
  isHovering: boolean;
}

const autoFitCache = new Map<string, AutoFitTransform>();

export function clearDecodedPartSpriteCache(): void {
  decodedSpriteCache.clear();
  inflightDecodeCache.clear();
  autoFitCache.clear();
}

export const CHIMERA_LAYER_SLOTS: Record<
  BodyZoneId,
  { x: number; y: number; w: number; h: number }
> = {
  legs: { x: 120, y: 274, w: 272, h: 204 },
  arms: { x: 26, y: 146, w: 460, h: 214 },
  torso: { x: 132, y: 144, w: 248, h: 198 },
  head: { x: 162, y: 34, w: 188, h: 158 },
};

export const CHIMERA_DRAW_ORDER: readonly BodyZoneId[] = [
  'legs',
  'arms',
  'torso',
  'head',
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(245, 158, 11, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// 832x832 overscan assembly buffers (+/- 160px margin around 512x512) so full-scale war-mounts,
// wide scorpion legs, and tall horns are NEVER prematurely clipped before Auto-Fit scales them in!
const OVERSCAN_PAD = 160;
const OVERSCAN_CANVAS_SIZE = FUSION_CANVAS_SIZE + OVERSCAN_PAD * 2;

let scratchCreatureCanvas: HTMLCanvasElement | null = null;
let scratchRimCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(slot: 'creature' | 'rim'): HTMLCanvasElement {
  if (slot === 'creature') {
    if (!scratchCreatureCanvas) {
      scratchCreatureCanvas = document.createElement('canvas');
      scratchCreatureCanvas.width = OVERSCAN_CANVAS_SIZE;
      scratchCreatureCanvas.height = OVERSCAN_CANVAS_SIZE;
    }
    return scratchCreatureCanvas;
  }
  if (!scratchRimCanvas) {
    scratchRimCanvas = document.createElement('canvas');
    scratchRimCanvas.width = OVERSCAN_CANVAS_SIZE;
    scratchRimCanvas.height = OVERSCAN_CANVAS_SIZE;
  }
  return scratchRimCanvas;
}

export function drawAshenStageBackdrop(
  ctx: CanvasRenderingContext2D,
  size: number,
  options?: {
    accentRace?: RaceId;
    hasHighSetBonus?: boolean;
    variationSeed?: number;
    animPhase?: number;
  }
): void {
  const seed = options?.variationSeed ?? 0;
  const phase = options?.animPhase ?? 0;
  const breath = Math.sin(phase);
  const accentHex = options?.accentRace
    ? RACE_FLAVOR_PROFILES[options.accentRace].accentHex
    : '#f59e0b';

  ctx.save();

  // Deep dark-fantasy obsidian/ash atmosphere
  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0, '#080605');
  skyGrad.addColorStop(0.45, '#140f0b');
  skyGrad.addColorStop(0.76, '#211710');
  skyGrad.addColorStop(1, '#0d0907');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle atmospheric backlight glow (never loud neon — keeps creature silhouette dominant)
  const glowShiftX = ((seed % 5) - 2) * 4;
  const baseAura = options?.hasHighSetBonus ? 0.28 : 0.19;
  const auraAlpha = Math.max(0.12, Math.min(0.36, baseAura + breath * 0.035));
  const auraRadius = size * (0.48 + breath * 0.02);
  const raceAura = ctx.createRadialGradient(
    size * 0.48 + glowShiftX,
    size * 0.44,
    24,
    size * 0.5,
    size * 0.5,
    auraRadius
  );
  raceAura.addColorStop(0, hexToRgba(accentHex, auraAlpha));
  raceAura.addColorStop(0.48, hexToRgba(accentHex, auraAlpha * 0.36));
  raceAura.addColorStop(0.82, 'rgba(92, 42, 16, 0.09)');
  raceAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = raceAura;
  ctx.fillRect(0, 0, size, size);

  // Subtle upper-left directional atmospheric light shaft matching the creature's shared key light
  const keyBeam = ctx.createRadialGradient(
    size * 0.22,
    size * 0.12,
    8,
    size * 0.34,
    size * 0.28,
    size * 0.58
  );
  keyBeam.addColorStop(0, 'rgba(255, 224, 178, 0.085)');
  keyBeam.addColorStop(0.55, 'rgba(217, 166, 108, 0.03)');
  keyBeam.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = keyBeam;
  ctx.fillRect(0, 0, size, size);

  // Distant smoky ash horizon ridge
  ctx.fillStyle = '#120d0a';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.755);
  ctx.quadraticCurveTo(size * 0.22, size * 0.72, size * 0.4, size * 0.75);
  ctx.quadraticCurveTo(size * 0.64, size * 0.77, size * 0.84, size * 0.73);
  ctx.lineTo(size, size * 0.748);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Cracked dark basalt floor
  ctx.fillStyle = '#19120d';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.805);
  ctx.lineTo(size * 0.24, size * 0.785);
  ctx.lineTo(size * 0.48, size * 0.802);
  ctx.lineTo(size * 0.74, size * 0.782);
  ctx.lineTo(size, size * 0.8);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Subtle ember ground cracks (restrained so feet stay clearly legible)
  const drawCracks = (color: string, width: number, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.08, size * 0.95);
    ctx.lineTo(size * 0.23, size * 0.9);
    ctx.lineTo(size * 0.37, size * 0.925);
    ctx.lineTo(size * 0.49, size * 0.88);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size * 0.34, size * 0.97);
    ctx.lineTo(size * 0.48, size * 0.928);
    ctx.lineTo(size * 0.63, size * 0.948);
    ctx.lineTo(size * 0.77, size * 0.896);
    ctx.lineTo(size * 0.92, size * 0.94);
    ctx.stroke();
    ctx.restore();
  };

  drawCracks('#c2410c', 4.2, 0.36 + breath * 0.05);
  drawCracks('#f59e0b', 1.6, 0.52 + breath * 0.07);

  // Ambient stage floor darkness (paired with adaptive stance shadow under each Chimera)
  const footShadow = ctx.createRadialGradient(
    size * 0.5,
    size * 0.915,
    18,
    size * 0.5,
    size * 0.915,
    size * 0.34
  );
  footShadow.addColorStop(0, 'rgba(2, 1, 1, 0.58)');
  footShadow.addColorStop(0.6, 'rgba(5, 3, 2, 0.36)');
  footShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = footShadow;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.915, size * 0.33, size * 0.056, 0, 0, Math.PI * 2);
  ctx.fill();

  // Restrained drifting ash/ember motes
  const sparks: Array<[number, number, number, string]> = [
    [0.12, 0.64, 2.0, '#fb923c'],
    [0.19, 0.38, 1.5, '#fde68a'],
    [0.82, 0.44, 1.8, '#fb923c'],
    [0.87, 0.66, 2.1, '#fbbf24'],
    [0.15, 0.24, 1.4, accentHex],
    [0.84, 0.29, 1.4, accentHex],
  ];
  for (let i = 0; i < sparks.length; i++) {
    const [rx, ry, sr, col] = sparks[i];
    const driftY = Math.sin(phase * 0.85 + i * 1.15) * 6;
    const driftX = Math.cos(phase * 0.65 + i * 0.85) * 3.5;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.44 + 0.26 * Math.sin(phase * 1.2 + i);
    ctx.beginPath();
    ctx.arc(rx * size + driftX, ry * size + driftY, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawOrnateCardFrame(
  ctx: CanvasRenderingContext2D,
  size: number,
  isGoldTier: boolean
): void {
  ctx.save();
  const outerHex = isGoldTier ? '#e6c06e' : '#9b7a45';
  const innerHex = isGoldTier ? '#fef08a' : '#d8b46c';

  ctx.strokeStyle = '#110c08';
  ctx.lineWidth = 14;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  ctx.strokeStyle = outerHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  ctx.strokeStyle = '#18110b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  ctx.strokeStyle = innerHex;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(15, 15, size - 30, size - 30);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = innerHex;
  ctx.lineWidth = 2.8;
  const b = 36;
  const m = 8;
  const end = size - m;
  ctx.beginPath();
  ctx.moveTo(m, m + b);
  ctx.lineTo(m, m);
  ctx.lineTo(m + b, m);
  ctx.moveTo(end - b, m);
  ctx.lineTo(end, m);
  ctx.lineTo(end, m + b);
  ctx.moveTo(m, end - b);
  ctx.lineTo(m, end);
  ctx.lineTo(m + b, end);
  ctx.moveTo(end - b, end);
  ctx.lineTo(end, end);
  ctx.lineTo(end, end - b);
  ctx.stroke();

  ctx.fillStyle = innerHex;
  for (const [rx, ry] of [
    [19, 19],
    [size - 19, 19],
    [19, size - 19],
    [size - 19, size - 19],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMissingZonePlaceholder(
  ctx: CanvasRenderingContext2D,
  zone: BodyZoneId,
  isActive: boolean
): void {
  const rect = CHIMERA_LAYER_SLOTS[zone];
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = isActive
    ? 'rgba(253, 224, 71, 0.8)'
    : 'rgba(196, 157, 86, 0.34)';
  ctx.lineWidth = isActive ? 2.2 : 1.3;
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    Math.min(68, rect.w * 0.32),
    Math.min(50, rect.h * 0.34),
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  ctx.fillStyle = isActive
    ? 'rgba(253, 230, 138, 0.92)'
    : 'rgba(209, 178, 120, 0.55)';
  ctx.font = 'bold 12px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${ZONE_SHORT_LABELS[zone]} fehlt`, cx, cy);
  ctx.restore();
}

/** Draws localized Ambient Occlusion shadow clipped strictly onto already-drawn creature pixels (`source-atop`). */
function drawJointAmbientOcclusion(
  cCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  strength: number
): void {
  cCtx.save();
  cCtx.globalCompositeOperation = 'source-atop';
  cCtx.translate(cx, cy);
  cCtx.scale(rx, ry);
  const ao = cCtx.createRadialGradient(0, 0, 0.08, 0, 0, 1.0);
  ao.addColorStop(0, `rgba(6, 4, 3, ${strength})`);
  ao.addColorStop(0.55, `rgba(8, 5, 4, ${strength * 0.55})`);
  ao.addColorStop(1, 'rgba(8, 5, 4, 0)');
  cCtx.fillStyle = ao;
  cCtx.beginPath();
  cCtx.arc(0, 0, 1, 0, Math.PI * 2);
  cCtx.fill();
  cCtx.restore();
}

export interface RenderChimeraOptions {
  sprites: Record<BodyZoneId, LoadedPartSprite | null>;
  size?: number;
  activeZone?: BodyZoneId | null;
  accentRace?: RaceId;
  hasHighSetBonus?: boolean;
  includeBackdrop?: boolean;
  includeFrame?: boolean;
  variationSeed?: number;
  /** Continuous radian phase for smooth idle breathing animation (0 = static pose) */
  animPhase?: number;
}

/**
 * Unified Dark-Fantasy 2D Monster Renderer (`ChimeraRenderer` core):
 * 1. Composites all 4 crisply cut-out, color-harmonized parts onto an offscreen creature buffer
 *    with anatomical Ambient Occlusion contact shadows at waist, shoulders, and neck collar.
 * 2. Applies a shared directional light gradient + unified silhouette Rim-Light across the entire
 *    4-part creature so all parts belong to ONE cohesive physical being in the same room.
 * 3. Blits the unified creature cleanly over the dark ashen stage with grounded contact shadow.
 */
export function renderChimeraLayersToCanvas(
  ctx: CanvasRenderingContext2D,
  options: RenderChimeraOptions
): void {
  const size = options.size ?? FUSION_CANVAS_SIZE;
  const scaleFactor = size / FUSION_CANVAS_SIZE;
  const phase = options.animPhase ?? 0;
  const accentHex = options.accentRace
    ? RACE_FLAVOR_PROFILES[options.accentRace].accentHex
    : '#f59e0b';

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  if (options.includeBackdrop !== false) {
    drawAshenStageBackdrop(ctx, size, {
      accentRace: options.accentRace,
      hasHighSetBonus: options.hasHighSetBonus,
      variationSeed: options.variationSeed,
      animPhase: phase,
    });
  }

  ctx.scale(scaleFactor, scaleFactor);

  const breathTorso = Math.sin(phase);
  const breathHead = Math.sin(phase - 0.35);
  const breathArms = Math.sin(phase - 0.2);

  // Compute anatomical placements first so AO shadows, Auto-Fit bounds & active zone rings align identically
  const placements: Partial<
    Record<
      BodyZoneId,
      {
        sprite: LoadedPartSprite;
        restDx: number;
        restDy: number;
        cx: number;
        cy: number;
        dw: number;
        dh: number;
        animScaleX: number;
        animScaleY: number;
      }
    >
  > = {};

  for (const zone of CHIMERA_DRAW_ORDER) {
    const sprite = options.sprites[zone];
    if (!sprite) continue;

    let dx: number;
    let dy: number;
    let dw: number;
    let dh: number;

    if (zone === 'legs' && sprite.legRigConfig) {
      const legBox = computeLegRigPlacement(sprite.legRigConfig);
      dx = legBox.dx;
      dy = legBox.dy;
      dw = legBox.dw;
      dh = legBox.dh;
    } else if (sprite.isMasterRig) {
      const box = MASTER_RIG_STAGE_BOXES[zone];
      dx = box.dx;
      dy = box.dy;
      dw = box.dw;
      dh = box.dh;
    } else {
      const slot = CHIMERA_LAYER_SLOTS[zone];
      const fw = sprite.preparedCanvas.width;
      const fh = sprite.preparedCanvas.height;
      const fitScale = Math.min(slot.w / fw, slot.h / fh);
      dw = Math.max(24, Math.round(fw * fitScale));
      dh = Math.max(24, Math.round(fh * fitScale));
      dx = Math.round(slot.x + (slot.w - dw) / 2);
      dy = Math.round(slot.y + (slot.h - dh) / 2);
      if (zone === 'head') {
        dy = Math.round(slot.y + slot.h - dh + 10);
      } else if (zone === 'legs') {
        dy = Math.round(slot.y + 2);
      }
    }

    let animDy = 0;
    let animScaleX = 1;
    let animScaleY = 1;
    if (phase !== 0) {
      if (zone === 'torso') {
        animDy = -2.0 * breathTorso;
        animScaleX = 1 + 0.011 * breathTorso;
        animScaleY = 1 + 0.015 * breathTorso;
      } else if (zone === 'head') {
        animDy = -2.6 * breathHead;
        animScaleX = 1 + 0.006 * breathHead;
        animScaleY = 1 + 0.006 * breathHead;
      } else if (zone === 'arms') {
        animDy = -2.0 * breathArms;
        animScaleX = 1 + 0.012 * breathArms;
      } else if (zone === 'legs' && sprite.legRigConfig?.isHovering) {
        animDy = -3.2 * Math.sin(phase - 0.12);
      }
    }

    placements[zone] = {
      sprite,
      restDx: dx,
      restDy: dy,
      cx: dx + dw / 2,
      cy: dy + dh / 2 + animDy,
      dw,
      dh,
      animScaleX,
      animScaleY,
    };
  }

  // Step 1: Composite entire 4-part Chimera onto unified 640x640 overscan offscreen canvas
  const creatureCanvas = getScratchCanvas('creature');
  const cCtx = creatureCanvas.getContext('2d');
  const hasAnySprite = Boolean(
    placements.head || placements.torso || placements.arms || placements.legs
  );

  if (cCtx && hasAnySprite) {
    // Compute deterministic O(1) Auto-Fit Bounding-Box Safety Clamp (cached per equipped part quartet)
    const comboKey = `${placements.head?.sprite.partId ?? '-'}|${placements.torso?.sprite.partId ?? '-'}|${placements.arms?.sprite.partId ?? '-'}|${placements.legs?.sprite.partId ?? '-'}`;
    let autoFit = autoFitCache.get(comboKey);
    if (!autoFit) {
      let minLeft = Infinity;
      let minTop = Infinity;
      let maxRight = -Infinity;
      let maxBottom = -Infinity;
      let legLeft = Infinity;
      let legRight = -Infinity;

      for (const zone of CHIMERA_DRAW_ORDER) {
        const p = placements[zone];
        if (!p) continue;
        const ob = p.sprite.opaqueBounds;
        const sx = p.dw / Math.max(1, p.sprite.preparedCanvas.width);
        const sy = p.dh / Math.max(1, p.sprite.preparedCanvas.height);
        const zl = p.restDx + ob.sx * sx;
        const zt = p.restDy + ob.sy * sy;
        const zr = p.restDx + (ob.sx + ob.sw) * sx;
        const zb = p.restDy + (ob.sy + ob.sh) * sy;
        if (zl < minLeft) minLeft = zl;
        if (zt < minTop) minTop = zt;
        if (zr > maxRight) maxRight = zr;
        if (zb > maxBottom) maxBottom = zb;
        if (zone === 'legs') {
          legLeft = zl;
          legRight = zr;
        }
      }

      // Include breathing headroom margin so idle animation never touches frame borders
      minLeft -= 4;
      maxRight += 4;
      minTop -= 5;

      const isHovering = Boolean(placements.legs?.sprite.legRigConfig?.isHovering);
      const SAFE_LEFT = 24;
      const SAFE_RIGHT = 488;
      const SAFE_TOP = 24;
      const SAFE_BOTTOM = isHovering ? 452 : 476;
      const SAFE_W = SAFE_RIGHT - SAFE_LEFT;
      const SAFE_H = SAFE_BOTTOM - SAFE_TOP;

      const uw = Math.max(80, maxRight - minLeft);
      const uh = Math.max(80, maxBottom - minTop);
      const fitScale = Math.min(1.0, SAFE_W / uw, SAFE_H / uh);

      const silMidX = 0.5 * (minLeft + maxRight);
      const legMidX =
        Number.isFinite(legLeft) && Number.isFinite(legRight)
          ? 0.5 * (legLeft + legRight)
          : silMidX;
      // Center the full assembled Chimera bounding box in the gold frame, weighted gently
      // toward heavy asymmetric quadruped/centaur lower-body mass so centaurs stand dead-balanced!
      const visualMidX = 0.74 * silMidX + 0.26 * legMidX;
      let offsetX = 256 - visualMidX * fitScale;
      if (minLeft * fitScale + offsetX < SAFE_LEFT) {
        offsetX = SAFE_LEFT - minLeft * fitScale;
      } else if (maxRight * fitScale + offsetX > SAFE_RIGHT) {
        offsetX = SAFE_RIGHT - maxRight * fitScale;
      }

      let offsetY = 0;
      if (placements.legs) {
        offsetY = SAFE_BOTTOM - maxBottom * fitScale;
        if (minTop * fitScale + offsetY < SAFE_TOP) {
          offsetY = SAFE_TOP - minTop * fitScale;
        }
      } else {
        if (minTop * fitScale < SAFE_TOP) {
          offsetY = SAFE_TOP - minTop * fitScale;
        } else if (maxBottom * fitScale > 484) {
          offsetY = 484 - maxBottom * fitScale;
        }
      }

      const rawShadowLeft = Number.isFinite(legLeft) ? legLeft : minLeft;
      const rawShadowRight = Number.isFinite(legRight) ? legRight : maxRight;
      const fittedShadowLeft = rawShadowLeft * fitScale + offsetX;
      const fittedShadowRight = rawShadowRight * fitScale + offsetX;
      const shadowCx = 0.5 * (fittedShadowLeft + fittedShadowRight);
      const shadowSpan = Math.max(96, fittedShadowRight - fittedShadowLeft);
      const shadowRx = Math.min(214, shadowSpan * (isHovering ? 0.38 : 0.52));

      autoFit = {
        scale: fitScale,
        offsetX,
        offsetY,
        shadowCx,
        shadowCy: 476,
        shadowRx,
        isHovering,
      };
      autoFitCache.set(comboKey, autoFit);
    }

    cCtx.clearRect(0, 0, OVERSCAN_CANVAS_SIZE, OVERSCAN_CANVAS_SIZE);
    cCtx.save();
    cCtx.translate(OVERSCAN_PAD, OVERSCAN_PAD);

    const drawZoneOnCreature = (zone: BodyZoneId) => {
      const p = placements[zone];
      if (!p) return;
      cCtx.save();
      cCtx.translate(p.cx, p.cy);
      cCtx.scale(p.animScaleX, p.animScaleY);
      cCtx.drawImage(p.sprite.preparedCanvas, -p.dw / 2, -p.dh / 2, p.dw, p.dh);
      cCtx.restore();
    };

    const armsBallInSocket = Boolean(placements.arms?.sprite.isMasterRig);

    // 1a. Draw legs + cast torso-to-pelvis Ambient Occlusion shadow onto upper pelvis bowl
    drawZoneOnCreature('legs');
    if (placements.legs && placements.torso) {
      const hipAoY = placements.torso.sprite.isMasterRig
        ? 328
        : placements.torso.cy + placements.torso.dh * 0.44;
      drawJointAmbientOcclusion(cCtx, TARGET_HIP_SOCKET_STAGE_X, hipAoY, 78, 30, 0.62);
    }

    // 1b. Legacy arms draw behind torso; Master-Rig ball-joint arms draw right into Torso's concave shoulder sockets
    if (!armsBallInSocket) {
      drawZoneOnCreature('arms');
      if (placements.arms && placements.torso) {
        const shY = placements.torso.cy - placements.torso.dh * 0.16;
        const shHalfW = Math.min(82, placements.torso.dw * 0.36);
        drawJointAmbientOcclusion(cCtx, 256 - shHalfW, shY, 44, 52, 0.62);
        drawJointAmbientOcclusion(cCtx, 256 + shHalfW, shY, 44, 52, 0.62);
      }
    }

    // 1c. Subtle tight interior neck-shadow plug behind collar/head
    if (placements.head && placements.torso) {
      const neckY = placements.torso.sprite.isMasterRig
        ? 176
        : placements.torso.cy - placements.torso.dh * 0.36;
      cCtx.save();
      const neckPlug = cCtx.createRadialGradient(256, neckY, 4, 256, neckY, 30);
      neckPlug.addColorStop(0, 'rgba(10, 7, 5, 0.94)');
      neckPlug.addColorStop(0.65, 'rgba(12, 8, 6, 0.56)');
      neckPlug.addColorStop(1, 'rgba(12, 8, 6, 0)');
      cCtx.fillStyle = neckPlug;
      cCtx.beginPath();
      cCtx.ellipse(256, neckY, 30, 20, 0, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.restore();
    }

    // 1d. Draw torso
    drawZoneOnCreature('torso');

    // 1e. Master-Rig ball-joint arms lock into concave shoulder cups + subtle pauldron-hood AO
    if (armsBallInSocket) {
      drawZoneOnCreature('arms');
      if (placements.torso) {
        drawJointAmbientOcclusion(cCtx, 187, 178, 28, 18, 0.48);
        drawJointAmbientOcclusion(cCtx, 325, 178, 28, 18, 0.48);
      }
    }

    // 1f. Cast chin/gorget Ambient Occlusion onto upper collar & draw Head
    if (placements.head && placements.torso) {
      const chinY = placements.head.sprite.isMasterRig
        ? 183
        : placements.head.cy + placements.head.dh * 0.44;
      drawJointAmbientOcclusion(cCtx, 256, chinY, 44, 20, 0.6);
    }
    drawZoneOnCreature('head');

    // Step 2: Shared Directional Light & Ground-Bounce Grading across the ENTIRE unified silhouette
    cCtx.save();
    cCtx.globalCompositeOperation = 'source-atop';
    const lightGrad = cCtx.createLinearGradient(88, 36, 430, 595);
    lightGrad.addColorStop(0, 'rgba(255, 226, 186, 0.11)');
    lightGrad.addColorStop(0.45, 'rgba(255, 240, 220, 0.0)');
    lightGrad.addColorStop(0.82, 'rgba(12, 9, 8, 0.2)');
    lightGrad.addColorStop(1, 'rgba(8, 5, 4, 0.3)');
    cCtx.fillStyle = lightGrad;
    cCtx.fillRect(
      -OVERSCAN_PAD,
      -OVERSCAN_PAD,
      OVERSCAN_CANVAS_SIZE,
      OVERSCAN_CANVAS_SIZE
    );

    const floorBounce = cCtx.createLinearGradient(0, 400, 0, 595);
    floorBounce.addColorStop(0, 'rgba(234, 88, 12, 0)');
    floorBounce.addColorStop(1, 'rgba(234, 88, 12, 0.11)');
    cCtx.fillStyle = floorBounce;
    cCtx.fillRect(-OVERSCAN_PAD, 390, OVERSCAN_CANVAS_SIZE, 280);
    cCtx.restore();

    // Exit overscan translation so Step 3 operates in direct 640x640 buffer pixel coordinates
    cCtx.restore();

    // Step 3: Shared Outer Rim-Light hugging ONLY the outer edge of the unified silhouette
    const rimCanvas = getScratchCanvas('rim');
    const rCtx = rimCanvas.getContext('2d');
    if (rCtx) {
      rCtx.clearRect(0, 0, OVERSCAN_CANVAS_SIZE, OVERSCAN_CANVAS_SIZE);
      rCtx.drawImage(creatureCanvas, 0, 0);
      rCtx.globalCompositeOperation = 'source-in';
      const rimGrad = rCtx.createLinearGradient(
        96 + OVERSCAN_PAD,
        24 + OVERSCAN_PAD,
        410 + OVERSCAN_PAD,
        440 + OVERSCAN_PAD
      );
      rimGrad.addColorStop(0, 'rgba(254, 232, 186, 0.5)');
      rimGrad.addColorStop(0.48, hexToRgba(accentHex, 0.28));
      rimGrad.addColorStop(1, 'rgba(251, 146, 60, 0.12)');
      rCtx.fillStyle = rimGrad;
      rCtx.fillRect(0, 0, OVERSCAN_CANVAS_SIZE, OVERSCAN_CANVAS_SIZE);

      rCtx.globalCompositeOperation = 'destination-out';
      rCtx.drawImage(creatureCanvas, 3.0, 3.6);
      rCtx.globalCompositeOperation = 'source-over';

      cCtx.save();
      cCtx.globalCompositeOperation = 'screen';
      cCtx.globalAlpha = 0.58;
      cCtx.drawImage(rimCanvas, 0, 0);
      cCtx.restore();
    }

    // Adaptive Ground Contact Shadow Pad underneath the Auto-Fitted Chimera stance
    if (options.includeBackdrop !== false && placements.legs) {
      ctx.save();
      const shStrength = autoFit.isHovering ? 0.52 : 0.88;
      const shRy = autoFit.isHovering ? 16 : 24;
      const stanceShadow = ctx.createRadialGradient(
        autoFit.shadowCx,
        autoFit.shadowCy,
        10,
        autoFit.shadowCx,
        autoFit.shadowCy,
        autoFit.shadowRx
      );
      stanceShadow.addColorStop(0, `rgba(2, 1, 1, ${shStrength})`);
      stanceShadow.addColorStop(0.58, `rgba(5, 3, 2, ${(shStrength * 0.58).toFixed(3)})`);
      stanceShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = stanceShadow;
      ctx.beginPath();
      ctx.ellipse(
        autoFit.shadowCx,
        autoFit.shadowCy,
        autoFit.shadowRx,
        shRy,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // Blit the Auto-Fitted unified Chimera onto the 512x512 main stage with crisp contact drop shadow
    const destX = autoFit.offsetX - OVERSCAN_PAD * autoFit.scale;
    const destY = autoFit.offsetY - OVERSCAN_PAD * autoFit.scale;
    const destSize = OVERSCAN_CANVAS_SIZE * autoFit.scale;

    ctx.save();
    ctx.shadowColor = 'rgba(2, 1, 1, 0.84)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 7;
    ctx.drawImage(creatureCanvas, destX, destY, destSize, destSize);
    ctx.restore();
  }

  // Draw missing-slot placeholders only when a zone is unequipped (keeps equipped monster artwork 100% unobstructed!)
  for (const zone of CHIMERA_DRAW_ORDER) {
    if (!placements[zone]) {
      drawMissingZonePlaceholder(ctx, zone, options.activeZone === zone);
    }
  }

  // Subtle grounded vignette framing the stage
  if (options.includeBackdrop !== false) {
    ctx.save();
    const vig = ctx.createRadialGradient(256, 250, 185, 256, 256, 370);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 3, 2, 0.54)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
    ctx.restore();
  }

  if (options.includeFrame) {
    drawOrnateCardFrame(ctx, FUSION_CANVAS_SIZE, Boolean(options.hasHighSetBonus));
  }

  ctx.restore();
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Lokaler 2D-Canvas-PNG-Export fehlgeschlagen.'));
    }, 'image/png');
  });
}

/**
 * Composes a 512x512 Chimera PNG snapshot using the exact same Dark-Fantasy ChimeraRenderer pipeline
 * (color harmonization, joint AO shadows, unified rim-light). 0 live API calls.
 */
export async function composeLocalChimeraPng(options: {
  partIds: Record<BodyZoneId, string | null>;
  preferredUrls?: Partial<Record<BodyZoneId, string | null>>;
  accentRace?: RaceId;
  hasHighSetBonus?: boolean;
  includeFrame?: boolean;
  variationSeed?: number;
}): Promise<{ blob: Blob; dataUrl: string }> {
  const [head, torso, arms, legs] = await Promise.all([
    options.partIds.head
      ? preloadPartSprite(options.partIds.head, options.preferredUrls?.head, 'head')
      : Promise.resolve(null),
    options.partIds.torso
      ? preloadPartSprite(options.partIds.torso, options.preferredUrls?.torso, 'torso')
      : Promise.resolve(null),
    options.partIds.arms
      ? preloadPartSprite(options.partIds.arms, options.preferredUrls?.arms, 'arms')
      : Promise.resolve(null),
    options.partIds.legs
      ? preloadPartSprite(options.partIds.legs, options.preferredUrls?.legs, 'legs')
      : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = FUSION_CANVAS_SIZE;
  canvas.height = FUSION_CANVAS_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D-Canvas-Kontext für lokale Chimären-Fusion nicht verfügbar.');
  }

  renderChimeraLayersToCanvas(ctx, {
    sprites: { head, torso, arms, legs },
    size: FUSION_CANVAS_SIZE,
    accentRace: options.accentRace,
    hasHighSetBonus: options.hasHighSetBonus,
    includeBackdrop: true,
    includeFrame: options.includeFrame ?? false,
    variationSeed: options.variationSeed ?? 0,
    animPhase: 0,
  });

  const blob = await canvasToPngBlob(canvas);
  const dataUrl = canvas.toDataURL('image/png');
  canvas.width = 1;
  canvas.height = 1;

  return { blob, dataUrl };
}
