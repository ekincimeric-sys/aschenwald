import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import { ZONE_SHORT_LABELS } from './partCatalog';
import {
  getBundled5LayerAssetUrl,
  getBundledPartAssetUrl,
  isBundledMasterRigV2PartAvailable,
} from './gameAssetsLoader';
import { RACE_FLAVOR_PROFILES } from './statCalculator';
import rigSockets34Config from './rigSockets34Config.json';

export const FUSION_CANVAS_SIZE = 512;

export type ChimeraFacingDirection = 'right' | 'left';

export type ChimeraShaderOverlay =
  | 'none'
  | 'rarity_4star'
  | 'rarity_5star'
  | 'status_poison'
  | 'status_burn'
  | 'status_aegis';

export interface OpaqueBounds {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface StageBoxRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export type LegLocomotionType =
  | 'biped'
  | 'biped_34'
  | 'arachnid_insect'
  | 'arachnid_walker_34'
  | 'hover_insect'
  | 'hover_rings_smoke_34'
  | 'quadruped_centaur'
  | 'quadruped_centaur_34'
  | 'tracked_mech'
  | 'tracked_crawler_34'
  | 'serpentine_tailed'
  | 'serpentine_naga_34'
  | 'root_canopy_34'
  | 'tentacle_mantle_34';

export interface LegRigConfig {
  locomotion: LegLocomotionType;
  /** Y coordinate (in 512x512 sprite space) of the upper pelvis collar rim */
  rimTopY?: number;
  /** Y coordinate (in 512x512 sprite space) of the bottom of the dark hollow interior opening */
  bowlBottomY?: number;
  /** X coordinate (in 512x512 sprite space) of the outer V-pelvis collar midpoint */
  hipSocketX: number;
  /** Y coordinate (in 512x512 sprite space) of the deep front V-collar seating line */
  hipSocketY: number;
  /** Measured outer collar width in 512x512 sprite space */
  cupOuterWidth: number;
  /** Heroic war-mount mass multiplier (1.02 for biped, ~1.28-1.35 for centaurs/arachnids/tracked) */
  massMultiplier: number;
  /** Base stage scale (relative to 512x512) including heroic war-mount mass multiplier */
  stageScale: number;
  /** Optional horizontal connector taper (`>= 1.0`) applied to upper V-pelvis collar rim */
  collarTaper?: number;
  /** True for flying/hovering lower bodies (rings, smoke, jellyfish, phoenix, abdomens) */
  isHovering?: boolean;
}

export interface TorsoHeadMountSocket34 {
  x: number;
  y: number;
  backRimY: number;
  frontLipY: number;
  holeWidth: number;
  rimWidth: number;
}

export interface TorsoSocketConfig34 {
  stageScale: number;
  stageBox?: StageBoxRect;
  neckCollarSocket: { x: number; y: number; width?: number };
  headMountSocket?: TorsoHeadMountSocket34;
  frontShoulderSocket: { x: number; y: number; radius?: number };
  backShoulderSocket: { x: number; y: number };
  waistPlug: { x: number; seatY: number; tipY: number; width: number };
}

export interface HeadSocketConfig34 {
  neckPlugX: number;
  neckPlugY: number;
  neckBaseWidth?: number;
  stageScale?: number;
  stageBox?: StageBoxRect;
  isFloating?: boolean;
  drapingFront?: boolean;
}

export interface ArmSocketConfig34 {
  shoulderSocketX: number;
  shoulderSocketY: number;
  stageScale: number;
}

export interface LoadedPartSprite {
  partId: string;
  zone: BodyZoneId;
  src: string;
  img: HTMLImageElement;
  bounds: OpaqueBounds;
  /** Tight bounding box (alpha > 20) inside preparedCanvas coordinate space for O(1) Auto-Fit */
  opaqueBounds: OpaqueBounds;
  /** True when the sprite renders on the canonical 512x512 Ashfall 5-Layer 3/4-Right Rig */
  isMasterRig: boolean;
  /** Present on lower bodies (`2_lower_body`) for exact centaur/arachnid/root/tracked/hover hip docking */
  legRigConfig?: LegRigConfig;
  /** Present on v4 heads (`4_head`) for dynamic collar-socket docking & cranium-normalized scaling */
  headSocketConfig?: HeadSocketConfig34;
  /** Present on v4 torsos (`3_torso`) exposing live neck, front/back shoulder, and waist sockets */
  torsoSocketConfig?: TorsoSocketConfig34;
  /** Present on v4 arms (`5_arm_front` & `1_arm_back`) for dynamic torso-shoulder docking */
  armFrontSocketConfig?: ArmSocketConfig34;
  armBackSocketConfig?: ArmSocketConfig34;
  /** Explicit stage box fallback from `rigSockets34Config.json` for `head` or `torso` */
  stageBoxOverride?: StageBoxRect;
  /** True for floating heads (halos, Ophanim rings, sanctuary bells) */
  isFloatingHead?: boolean;
  /** Primary prepared offscreen sprite (`4_head`, `3_torso`, `2_lower_body`, or `5_arm_front` for `arms`) */
  preparedCanvas: HTMLCanvasElement;
  /** Layer 5 (`5_arm_front`) fallback stage placement */
  armFrontPlacement?: StageBoxRect;
  /** Layer 1 (`1_arm_back`) prepared offscreen sprite behind torso & lower body */
  backArmCanvas?: HTMLCanvasElement;
  /** Tight bounding box of Layer 1 (`1_arm_back`) for Auto-Fit clamp */
  backArmOpaqueBounds?: OpaqueBounds;
  /** Layer 1 (`1_arm_back`) fallback stage placement */
  armBackPlacement?: StageBoxRect;
}

interface ArchetypeSocketEntry34 {
  raceSlug: string;
  mood?: string;
  locomotion?: LegLocomotionType;
  head?: HeadSocketConfig34;
  torso?: Partial<TorsoSocketConfig34> & { stageBox?: StageBoxRect };
  arm_back?: ArmSocketConfig34;
  arm_front?: ArmSocketConfig34;
  lower_body?: {
    locomotion: LegLocomotionType;
    rimTopY?: number;
    bowlBottomY?: number;
    hipSocketX: number;
    hipSocketY: number;
    cupOuterWidth: number;
    massMultiplier: number;
    collarTaper?: number;
    isHovering?: boolean;
  };
}

const ACTIVE_34_ARCHETYPES = rigSockets34Config.active5LayerArchetypes as unknown as Record<
  string,
  ArchetypeSocketEntry34
>;

export const MASTER_RIG_ARCHETYPES: ReadonlySet<string> = new Set(
  Object.keys(ACTIVE_34_ARCHETYPES)
);

/** Heads with front-draping trunks/beards or floating ring/bell heads that skip legacy collar-lip tenon trim */
const DRAPING_FRONT_HEAD_ARCHETYPES: ReadonlySet<string> = new Set([
  'floating',
  'elefant',
  'dorneneiche',
  'riesenkrake',
]);

export const CANONICAL_COLLAR_STAGE_X = 256;
export const CANONICAL_COLLAR_STAGE_Y = 174;
export const TARGET_HIP_SOCKET_STAGE_X = rigSockets34Config.stageReceivers34.hipPelvis.x;
export const TARGET_HIP_SOCKET_STAGE_Y = rigSockets34Config.stageReceivers34.hipPelvis.y;

const BASE_PELVIS_COLLAR_STAGE_WIDTH =
  rigSockets34Config.stageReceivers34.basePelvisCollarStageWidth;

function computeCollarNormalizedLegScale(
  cupOuterWidth512: number,
  massMultiplier: number,
  targetWaistStageWidth = BASE_PELVIS_COLLAR_STAGE_WIDTH
): number {
  return (targetWaistStageWidth / Math.max(54, cupOuterWidth512)) * massMultiplier;
}

export function getArchetypeSocketEntry34(
  partId: string
): ArchetypeSocketEntry34 | undefined {
  const slug = partId.split('_').pop() ?? '';
  return ACTIVE_34_ARCHETYPES[slug];
}

export function getMasterRigLegConfig(partId: string): LegRigConfig | undefined {
  const entry = getArchetypeSocketEntry34(partId);
  if (entry?.lower_body) {
    const lb = entry.lower_body;
    return {
      locomotion: lb.locomotion,
      rimTopY: lb.rimTopY,
      bowlBottomY: lb.bowlBottomY,
      hipSocketX: lb.hipSocketX,
      hipSocketY: lb.hipSocketY,
      cupOuterWidth: lb.cupOuterWidth,
      massMultiplier: lb.massMultiplier,
      stageScale: computeCollarNormalizedLegScale(lb.cupOuterWidth, lb.massMultiplier),
      collarTaper: lb.collarTaper,
      isHovering: Boolean(lb.isHovering),
    };
  }
  const fallbackScale =
    rigSockets34Config.stageBoxes34.lower_body_biped.dw / FUSION_CANVAS_SIZE;
  return {
    locomotion: 'biped_34',
    hipSocketX: 254,
    hipSocketY: 116,
    cupOuterWidth: 188,
    massMultiplier: 1.0,
    stageScale: fallbackScale,
  };
}

export function computeLegRigPlacement(
  cfg: LegRigConfig,
  waistReceiver?: { x: number; seatY: number; width: number }
): StageBoxRect {
  const targetWaistW = waistReceiver
    ? 0.42 * waistReceiver.width + 0.58 * BASE_PELVIS_COLLAR_STAGE_WIDTH
    : BASE_PELVIS_COLLAR_STAGE_WIDTH;
  const scale = waistReceiver
    ? computeCollarNormalizedLegScale(cfg.cupOuterWidth, cfg.massMultiplier, targetWaistW)
    : cfg.stageScale;
  const rx = waistReceiver ? waistReceiver.x : TARGET_HIP_SOCKET_STAGE_X;
  const ry = waistReceiver ? waistReceiver.seatY : TARGET_HIP_SOCKET_STAGE_Y;
  const dw = Math.round(FUSION_CANVAS_SIZE * scale);
  const dh = dw;
  const dx = Math.round(rx - cfg.hipSocketX * scale);
  const dy = Math.round(ry - cfg.hipSocketY * scale);
  return { dx, dy, dw, dh };
}

export function computeArmSocketPlacement34(
  partId: string,
  layer: 'arm_back' | 'arm_front',
  shoulderReceiverOverride?: { x: number; y: number }
): StageBoxRect {
  const entry = getArchetypeSocketEntry34(partId);
  const armCfg = entry?.[layer];
  const receiver =
    shoulderReceiverOverride ??
    (layer === 'arm_back'
      ? rigSockets34Config.stageReceivers34.backShoulder
      : rigSockets34Config.stageReceivers34.frontShoulder);

  if (armCfg) {
    const dw = Math.round(FUSION_CANVAS_SIZE * armCfg.stageScale);
    const dh = dw;
    const dx = Math.round(receiver.x - armCfg.shoulderSocketX * armCfg.stageScale);
    const dy = Math.round(receiver.y - armCfg.shoulderSocketY * armCfg.stageScale);
    return { dx, dy, dw, dh };
  }

  return layer === 'arm_back'
    ? rigSockets34Config.stageBoxes34.arm_back
    : rigSockets34Config.stageBoxes34.arm_front;
}

export function isMasterRigPartId(_partId: string, _zone?: BodyZoneId): boolean {
  // All active 5-layer 3/4 PNGs and 5-layer 3/4 Sanctum Blueprint wireframes share the 512x512 3/4 Rig grid
  return true;
}

export const MASTER_RIG_STAGE_BOXES: Record<BodyZoneId, StageBoxRect> = {
  legs: rigSockets34Config.stageBoxes34.lower_body_biped,
  torso: rigSockets34Config.stageBoxes34.torso,
  arms: rigSockets34Config.stageBoxes34.arm_front,
  head: rigSockets34Config.stageBoxes34.head,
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
  partId?: string,
  hasV4PegStrippedHead?: boolean,
  headMountSocket?: TorsoHeadMountSocket34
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
  if (zone === 'torso' && headMountSocket) {
    try {
      const rx = Math.max(14, 0.5 * headMountSocket.holeWidth);
      const ry = Math.max(
        8,
        0.52 * (headMountSocket.frontLipY - headMountSocket.backRimY)
      );
      const x0 = Math.max(0, Math.floor(headMountSocket.x - rx - 2));
      const x1 = Math.min(
        FUSION_CANVAS_SIZE - 1,
        Math.ceil(headMountSocket.x + rx + 2)
      );
      const y0 = Math.max(0, Math.floor(headMountSocket.y - ry - 2));
      const y1 = Math.min(
        FUSION_CANVAS_SIZE - 1,
        Math.ceil(headMountSocket.y + ry + 2)
      );
      if (x1 > x0 && y1 > y0) {
        const bw = x1 - x0 + 1;
        const bh = y1 - y0 + 1;
        const imgData = ctx.getImageData(x0, y0, bw, bh);
        const d = imgData.data;
        let touched = false;
        for (let yy = 0; yy < bh; yy++) {
          const dyN = (y0 + yy - headMountSocket.y) / ry;
          for (let xx = 0; xx < bw; xx++) {
            const dxN = (x0 + xx - headMountSocket.x) / rx;
            if (dxN * dxN + dyN * dyN > 1) continue;
            const i = (yy * bw + xx) * 4;
            if (d[i + 3] <= 200) continue;
            const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (luma < 48) {
              d[i] = Math.round(0.35 * d[i] + 0.65 * 56);
              d[i + 1] = Math.round(0.35 * d[i + 1] + 0.65 * 45);
              d[i + 2] = Math.round(0.35 * d[i + 2] + 0.65 * 37);
              touched = true;
            }
          }
        }
        if (touched) {
          ctx.putImageData(imgData, x0, y0);
        }
      }
    } catch {
      // Ignore if pixel read is unavailable
    }
  } else if (
    zone === 'head' &&
    !hasV4PegStrippedHead &&
    !DRAPING_FRONT_HEAD_ARCHETYPES.has(slug)
  ) {
    try {
      const imgData = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const d = imgData.data;
      // Legacy fallback collar-lip trim in 512x512 space (`y ~ 388 + 10 * (1 - ((x-256)/74)^2)`)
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
      const yFadeStart = Math.max(
        0,
        (legRigConfig.rimTopY ?? legRigConfig.hipSocketY - 32) + 4
      );
      const yFadeEnd = Math.min(FUSION_CANVAS_SIZE - 1, legRigConfig.hipSocketY + 42);
      const maxRow = Math.min(FUSION_CANVAS_SIZE - 1, Math.ceil(yFadeEnd));
      const collarRadiusDst = Math.max(
        56,
        (0.56 * (legRigConfig.cupOuterWidth || 150)) / taper
      );

      const srcImage = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const dstImage = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const src = srcImage.data;
      const dst = dstImage.data;

      for (let y = 0; y <= maxRow; y++) {
        let rowTaper = taper;
        if (y > yFadeStart) {
          const u = Math.min(1, (y - yFadeStart) / Math.max(1, yFadeEnd - yFadeStart));
          const t = 0.5 * (1 + Math.cos(Math.PI * u));
          rowTaper = 1 + (taper - 1) * t;
        }
        const rowBase = y * FUSION_CANVAS_SIZE;
        for (let x = 0; x < FUSION_CANVAS_SIZE; x++) {
          const deltaDst = x - cx;
          const absD = Math.abs(deltaDst);
          const deltaSrc =
            absD <= collarRadiusDst
              ? deltaDst * rowTaper
              : Math.sign(deltaDst) *
                (collarRadiusDst * rowTaper + (absD - collarRadiusDst));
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
  const zone = explicitZone ?? inferZoneFromPartId(partId);
  const hasNative5Layer = isBundledMasterRigV2PartAvailable(partId);
  // Active 5-layer 3/4 assets ALWAYS load their canonical 5-layer PNGs (never stale 4-layer IndexedDB blobs)
  const src =
    hasNative5Layer || !preferredUrl
      ? zone === 'arms'
        ? getBundled5LayerAssetUrl(partId, 'arm_front')
        : zone === 'legs'
          ? getBundled5LayerAssetUrl(partId, 'lower_body')
          : getBundledPartAssetUrl(partId)
      : preferredUrl;

  const legRigConfig = zone === 'legs' ? getMasterRigLegConfig(partId) : undefined;
  const socketEntry = getArchetypeSocketEntry34(partId);
  const cacheKey = hasNative5Layer || !preferredUrl ? partId : `${partId}::${preferredUrl.slice(0, 64)}`;

  const existing = decodedSpriteCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const inflight = inflightDecodeCache.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const buildEntry = (
    img: HTMLImageElement,
    finalSrc: string,
    backArmImg?: HTMLImageElement | null
  ): LoadedPartSprite => {
    const isFloatingHead = Boolean(zone === 'head' && socketEntry?.head?.isFloating);
    const headSocketConfig = zone === 'head' ? socketEntry?.head : undefined;
    const rawTorso = zone === 'torso' ? socketEntry?.torso : undefined;
    const torsoSocketConfig: TorsoSocketConfig34 | undefined =
      rawTorso &&
      typeof rawTorso.stageScale === 'number' &&
      rawTorso.neckCollarSocket &&
      rawTorso.frontShoulderSocket &&
      rawTorso.backShoulderSocket &&
      rawTorso.waistPlug
        ? {
            stageScale: rawTorso.stageScale,
            stageBox: rawTorso.stageBox,
            neckCollarSocket: rawTorso.neckCollarSocket,
            headMountSocket: (
              rawTorso as { headMountSocket?: TorsoHeadMountSocket34 }
            ).headMountSocket,
            frontShoulderSocket: rawTorso.frontShoulderSocket,
            backShoulderSocket: rawTorso.backShoulderSocket,
            waistPlug: rawTorso.waistPlug,
          }
        : undefined;

    const hasV4PegStrippedHead = Boolean(
      zone === 'head' && typeof headSocketConfig?.stageScale === 'number'
    );
    const preparedCanvas = buildMasterRigPartCanvas(
      img,
      zone,
      legRigConfig,
      isFloatingHead ? `${partId}_floating` : partId,
      hasV4PegStrippedHead,
      torsoSocketConfig?.headMountSocket
    );
    const stageBoxOverride =
      zone === 'head'
        ? socketEntry?.head?.stageBox
        : zone === 'torso'
          ? socketEntry?.torso?.stageBox
          : undefined;

    let backArmCanvas: HTMLCanvasElement | undefined;
    let backArmOpaqueBounds: OpaqueBounds | undefined;
    let armBackPlacement: StageBoxRect | undefined;
    let armFrontPlacement: StageBoxRect | undefined;
    let armFrontSocketConfig: ArmSocketConfig34 | undefined;
    let armBackSocketConfig: ArmSocketConfig34 | undefined;

    if (zone === 'arms') {
      armFrontSocketConfig = socketEntry?.arm_front;
      armBackSocketConfig = socketEntry?.arm_back;
      armFrontPlacement = computeArmSocketPlacement34(partId, 'arm_front');
      armBackPlacement = computeArmSocketPlacement34(partId, 'arm_back');
      if (backArmImg) {
        backArmCanvas = buildMasterRigPartCanvas(backArmImg, 'arms', undefined, partId);
        backArmOpaqueBounds = computeCanvasTightBounds(backArmCanvas);
      }
    }

    return {
      partId,
      zone,
      src: finalSrc,
      img,
      bounds: { sx: 0, sy: 0, sw: FUSION_CANVAS_SIZE, sh: FUSION_CANVAS_SIZE },
      opaqueBounds: computeCanvasTightBounds(preparedCanvas),
      isMasterRig: true,
      legRigConfig,
      headSocketConfig,
      torsoSocketConfig,
      armFrontSocketConfig,
      armBackSocketConfig,
      stageBoxOverride,
      isFloatingHead,
      preparedCanvas,
      armFrontPlacement,
      backArmCanvas,
      backArmOpaqueBounds,
      armBackPlacement,
    };
  };

  const promise = (async (): Promise<LoadedPartSprite | null> => {
    try {
      const [img, backArmImg] = await Promise.all([
        loadHtmlImage(src),
        zone === 'arms'
          ? loadHtmlImage(getBundled5LayerAssetUrl(partId, 'arm_back')).catch(() => null)
          : Promise.resolve(null),
      ]);
      const entry = buildEntry(img, src, backArmImg);
      decodedSpriteCache.set(cacheKey, entry);
      decodedSpriteCache.set(partId, entry);
      return entry;
    } catch {
      if (preferredUrl && !hasNative5Layer) {
        try {
          const fallbackSrc = getBundledPartAssetUrl(partId);
          const [img, backArmImg] = await Promise.all([
            loadHtmlImage(fallbackSrc),
            zone === 'arms'
              ? loadHtmlImage(getBundled5LayerAssetUrl(partId, 'arm_back')).catch(() => null)
              : Promise.resolve(null),
          ]);
          const entry = buildEntry(img, fallbackSrc, backArmImg);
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

// 1024x1024 overscan assembly buffers (+/- 256px margin around 512x512) so full-scale war-mounts,
// wide scorpion legs, tall wings, and antlers are NEVER clipped before Auto-Fit scales them in!
const OVERSCAN_PAD = 256;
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
  /** 3/4 stance orientation: 'right' (player default) or 'left' (enemy team mirrored via scaleX(-1)) */
  facing?: ChimeraFacingDirection;
  /** Zero-asset code/shader rarity & combat status filter */
  shaderOverlay?: ChimeraShaderOverlay;
}

/**
 * Deterministic 5-Layer 3/4-Right Ashfall Monster Renderer (`ChimeraRenderer` core):
 * Strictly composites:
 *   `1_arm_back` -> `2_lower_body` -> `3_torso` -> `4_head` -> `5_arm_front`
 * with external JSON socket docking (`rigSockets34Config.json`), `scaleX(-1)` enemy mirroring,
 * and zero-asset Canvas2D rarity/status shaders (0 runtime API calls).
 */
export function renderChimeraLayersToCanvas(
  ctx: CanvasRenderingContext2D,
  options: RenderChimeraOptions
): void {
  const size = options.size ?? FUSION_CANVAS_SIZE;
  const scaleFactor = size / FUSION_CANVAS_SIZE;
  const phase = options.animPhase ?? 0;
  const facing: ChimeraFacingDirection = options.facing ?? 'right';
  const shaderOverlay: ChimeraShaderOverlay = options.shaderOverlay ?? 'none';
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
  const breathBackArm = Math.sin(phase - 0.32);

  interface LayerPlacement5 {
    canvas: HTMLCanvasElement;
    opaqueBounds: OpaqueBounds;
    restDx: number;
    restDy: number;
    cx: number;
    cy: number;
    dw: number;
    dh: number;
    animScaleX: number;
    animScaleY: number;
  }

  const placements: Partial<
    Record<
      BodyZoneId,
      LayerPlacement5 & {
        sprite: LoadedPartSprite;
      }
    >
  > = {};
  let backArmLayer: LayerPlacement5 | null = null;

  // Resolve live world-space sockets directly from the currently equipped Torso!
  // Guarantees 100% cross-faction fit across narrow, bulky, winged, syringe, or finned torsos.
  const equippedTorsoCfg = options.sprites.torso?.torsoSocketConfig;
  let torsoWorldBox: StageBoxRect | undefined;
  let collarWorld = {
    x: CANONICAL_COLLAR_STAGE_X,
    y: CANONICAL_COLLAR_STAGE_Y,
  };
  let headMountWorld = {
    x: CANONICAL_COLLAR_STAGE_X,
    y: CANONICAL_COLLAR_STAGE_Y,
    backRimY: CANONICAL_COLLAR_STAGE_Y - 5.5,
    frontLipY: CANONICAL_COLLAR_STAGE_Y + 6.5,
    holeWidth: 42,
  };
  let frontShoulderWorld = {
    x: rigSockets34Config.stageReceivers34.frontShoulder.x,
    y: rigSockets34Config.stageReceivers34.frontShoulder.y,
  };
  let backShoulderWorld = {
    x: rigSockets34Config.stageReceivers34.backShoulder.x,
    y: rigSockets34Config.stageReceivers34.backShoulder.y,
  };
  let waistWorld = {
    x: TARGET_HIP_SOCKET_STAGE_X,
    seatY: TARGET_HIP_SOCKET_STAGE_Y,
    tipY: TARGET_HIP_SOCKET_STAGE_Y + 24,
    width: BASE_PELVIS_COLLAR_STAGE_WIDTH,
  };

  if (equippedTorsoCfg) {
    const ts = equippedTorsoCfg.stageScale;
    const tDw = Math.round(FUSION_CANVAS_SIZE * ts);
    const tDx = Math.round(
      CANONICAL_COLLAR_STAGE_X - equippedTorsoCfg.neckCollarSocket.x * ts
    );
    const tDy = Math.round(
      CANONICAL_COLLAR_STAGE_Y - equippedTorsoCfg.neckCollarSocket.y * ts
    );
    torsoWorldBox = { dx: tDx, dy: tDy, dw: tDw, dh: tDw };
    collarWorld = {
      x: tDx + equippedTorsoCfg.neckCollarSocket.x * ts,
      y: tDy + equippedTorsoCfg.neckCollarSocket.y * ts,
    };
    const hm = equippedTorsoCfg.headMountSocket;
    if (hm) {
      headMountWorld = {
        x: tDx + hm.x * ts,
        y: tDy + hm.y * ts,
        backRimY: tDy + hm.backRimY * ts,
        frontLipY: tDy + hm.frontLipY * ts,
        holeWidth: hm.holeWidth * ts,
      };
    } else {
      const cw = (equippedTorsoCfg.neckCollarSocket.width ?? 82) * ts;
      headMountWorld = {
        x: collarWorld.x,
        y: collarWorld.y,
        backRimY: collarWorld.y - 5.5,
        frontLipY: collarWorld.y + 6.5,
        holeWidth: cw,
      };
    }
    frontShoulderWorld = {
      x: tDx + equippedTorsoCfg.frontShoulderSocket.x * ts,
      y: tDy + equippedTorsoCfg.frontShoulderSocket.y * ts,
    };
    backShoulderWorld = {
      x: tDx + equippedTorsoCfg.backShoulderSocket.x * ts,
      y: tDy + equippedTorsoCfg.backShoulderSocket.y * ts,
    };
    waistWorld = {
      x: tDx + equippedTorsoCfg.waistPlug.x * ts,
      seatY: tDy + equippedTorsoCfg.waistPlug.seatY * ts,
      tipY: tDy + equippedTorsoCfg.waistPlug.tipY * ts,
      width: equippedTorsoCfg.waistPlug.width * ts,
    };
  }

  for (const zone of CHIMERA_DRAW_ORDER) {
    const sprite = options.sprites[zone];
    if (!sprite) continue;

    let box: StageBoxRect;
    if (zone === 'torso' && torsoWorldBox) {
      box = torsoWorldBox;
    } else if (
      zone === 'head' &&
      sprite.headSocketConfig &&
      typeof sprite.headSocketConfig.stageScale === 'number'
    ) {
      const hCfg = sprite.headSocketConfig;
      const hs = hCfg.stageScale!;
      const hDw = Math.round(FUSION_CANVAS_SIZE * hs);
      const targetNeckWy = hCfg.isFloating
        ? headMountWorld.frontLipY + 1.5
        : Math.max(headMountWorld.backRimY + 2.0, headMountWorld.frontLipY - 6.5);
      box = {
        dx: Math.round(headMountWorld.x - hCfg.neckPlugX * hs),
        dy: Math.round(targetNeckWy - hCfg.neckPlugY * hs),
        dw: hDw,
        dh: hDw,
      };
    } else if (zone === 'legs' && sprite.legRigConfig) {
      box = computeLegRigPlacement(
        sprite.legRigConfig,
        equippedTorsoCfg ? waistWorld : undefined
      );
    } else if (zone === 'arms') {
      box = computeArmSocketPlacement34(
        sprite.partId,
        'arm_front',
        equippedTorsoCfg ? frontShoulderWorld : undefined
      );
    } else if (sprite.stageBoxOverride) {
      box = sprite.stageBoxOverride;
    } else {
      box = MASTER_RIG_STAGE_BOXES[zone];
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
        animDy = sprite.isFloatingHead ? -3.4 * breathHead : -2.5 * breathHead;
        animScaleX = 1 + 0.006 * breathHead;
        animScaleY = 1 + 0.006 * breathHead;
      } else if (zone === 'arms') {
        animDy = -2.1 * breathArms;
        animScaleX = 1 + 0.011 * breathArms;
      } else if (zone === 'legs' && sprite.legRigConfig?.isHovering) {
        animDy = -3.2 * Math.sin(phase - 0.12);
      }
    }

    placements[zone] = {
      sprite,
      canvas: sprite.preparedCanvas,
      opaqueBounds: sprite.opaqueBounds,
      restDx: box.dx,
      restDy: box.dy,
      cx: box.dx + box.dw / 2,
      cy: box.dy + box.dh / 2 + animDy,
      dw: box.dw,
      dh: box.dh,
      animScaleX,
      animScaleY,
    };

    if (
      zone === 'arms' &&
      sprite.backArmCanvas &&
      sprite.backArmOpaqueBounds
    ) {
      const bBox = computeArmSocketPlacement34(
        sprite.partId,
        'arm_back',
        equippedTorsoCfg ? backShoulderWorld : undefined
      );
      const backDy = phase !== 0 ? -1.8 * breathBackArm : 0;
      backArmLayer = {
        canvas: sprite.backArmCanvas,
        opaqueBounds: sprite.backArmOpaqueBounds,
        restDx: bBox.dx,
        restDy: bBox.dy,
        cx: bBox.dx + bBox.dw / 2,
        cy: bBox.dy + bBox.dh / 2 + backDy,
        dw: bBox.dw,
        dh: bBox.dh,
        animScaleX: phase !== 0 ? 1 + 0.009 * breathBackArm : 1,
        animScaleY: 1,
      };
    }
  }

  const creatureCanvas = getScratchCanvas('creature');
  const cCtx = creatureCanvas.getContext('2d');
  const hasAnySprite = Boolean(
    placements.head || placements.torso || placements.arms || placements.legs
  );

  if (cCtx && hasAnySprite) {
    const comboKey = `v5|${placements.head?.sprite.partId ?? '-'}|${placements.torso?.sprite.partId ?? '-'}|${placements.arms?.sprite.partId ?? '-'}|${placements.legs?.sprite.partId ?? '-'}`;
    let autoFit = autoFitCache.get(comboKey);
    if (!autoFit) {
      let minLeft = Infinity;
      let minTop = Infinity;
      let maxRight = -Infinity;
      let maxBottom = -Infinity;
      let legLeft = Infinity;
      let legRight = -Infinity;

      const expandBounds = (p: LayerPlacement5, isLegLayer: boolean) => {
        const ob = p.opaqueBounds;
        const sx = p.dw / Math.max(1, p.canvas.width);
        const sy = p.dh / Math.max(1, p.canvas.height);
        const zl = p.restDx + ob.sx * sx;
        const zt = p.restDy + ob.sy * sy;
        const zr = p.restDx + (ob.sx + ob.sw) * sx;
        const zb = p.restDy + (ob.sy + ob.sh) * sy;
        if (zl < minLeft) minLeft = zl;
        if (zt < minTop) minTop = zt;
        if (zr > maxRight) maxRight = zr;
        if (zb > maxBottom) maxBottom = zb;
        if (isLegLayer) {
          legLeft = zl;
          legRight = zr;
        }
      };

      if (backArmLayer) expandBounds(backArmLayer, false);
      for (const zone of CHIMERA_DRAW_ORDER) {
        const p = placements[zone];
        if (p) expandBounds(p, zone === 'legs');
      }

      minLeft -= 4;
      maxRight += 4;
      minTop -= 5;

      const isHovering = Boolean(placements.legs?.sprite.legRigConfig?.isHovering);
      const SAFE_LEFT = 24;
      const SAFE_RIGHT = 488;
      const SAFE_TOP = 24;
      const SAFE_BOTTOM = isHovering ? 452 : 478;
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
      } else if (minTop * fitScale < SAFE_TOP) {
        offsetY = SAFE_TOP - minTop * fitScale;
      } else if (maxBottom * fitScale > 484) {
        offsetY = 484 - maxBottom * fitScale;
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
        shadowCy: 478,
        shadowRx,
        isHovering,
      };
      autoFitCache.set(comboKey, autoFit);
    }

    cCtx.clearRect(0, 0, OVERSCAN_CANVAS_SIZE, OVERSCAN_CANVAS_SIZE);
    cCtx.save();
    cCtx.translate(OVERSCAN_PAD, OVERSCAN_PAD);

    const drawLayer5 = (p: LayerPlacement5 | undefined | null, farPlaneDim = false) => {
      if (!p) return;
      cCtx.save();
      cCtx.translate(p.cx, p.cy);
      cCtx.scale(p.animScaleX, p.animScaleY);
      if (farPlaneDim) {
        cCtx.filter = 'brightness(0.88)';
      }
      cCtx.drawImage(p.canvas, -p.dw / 2, -p.dh / 2, p.dw, p.dh);
      cCtx.restore();
    };

    // =========================================================================
    // DETERMINISTIC 5-LAYER 3/4-RIGHT COMPOSITING PIPELINE (v4 DYNAMIC SOCKETS):
    //   1_arm_back -> 2_lower_body -> 3_torso -> 4_head -> 5_arm_front
    // =========================================================================

    // LAYER 1: `1_arm_back` (far/left arm tucked behind lower_body & torso)
    drawLayer5(backArmLayer, true);

    // LAYER 2: `2_lower_body` (with GPU evenodd clip tucking ONLY upper pelvis back-rim ears behind slim torsos!)
    if (placements.legs && placements.torso && placements.legs.sprite.legRigConfig) {
      const lbCfg = placements.legs.sprite.legRigConfig;
      const lbScale = placements.legs.dw / FUSION_CANVAS_SIZE;
      const rimTopWy =
        placements.legs.restDy +
        (lbCfg.rimTopY ?? Math.max(0, lbCfg.hipSocketY - 32)) * lbScale -
        3;
      const seatLimitWy = waistWorld.seatY + 5;
      const cupHalfW = 0.56 * lbCfg.cupOuterWidth * lbScale;
      const allowHalfW = Math.max(26, 0.46 * waistWorld.width);

      cCtx.save();
      if (seatLimitWy > rimTopWy && cupHalfW > allowHalfW + 1) {
        cCtx.beginPath();
        cCtx.rect(
          -OVERSCAN_PAD,
          -OVERSCAN_PAD,
          OVERSCAN_CANVAS_SIZE,
          OVERSCAN_CANVAS_SIZE
        );
        // Subtract left upper back-rim ear trapezoid
        cCtx.moveTo(waistWorld.x - cupHalfW, rimTopWy);
        cCtx.lineTo(waistWorld.x - allowHalfW, rimTopWy);
        cCtx.lineTo(waistWorld.x - cupHalfW, seatLimitWy);
        cCtx.closePath();
        // Subtract right upper back-rim ear trapezoid
        cCtx.moveTo(waistWorld.x + allowHalfW, rimTopWy);
        cCtx.lineTo(waistWorld.x + cupHalfW, rimTopWy);
        cCtx.lineTo(waistWorld.x + cupHalfW, seatLimitWy);
        cCtx.closePath();
        cCtx.clip('evenodd');
      }
      drawLayer5(placements.legs);
      cCtx.restore();

      drawJointAmbientOcclusion(
        cCtx,
        waistWorld.x,
        waistWorld.seatY + 8,
        Math.max(48, waistWorld.width * 0.62),
        22,
        0.5
      );
    } else {
      drawLayer5(placements.legs);
    }

    // LAYER 3: `3_torso` (3/4-right chest / harness / mantle)
    drawLayer5(placements.torso);

    // LAYER 4: `4_head` (dead-center on `headMountWorld` with 2.5D curved front-collar-lip seating!)
    if (placements.head && placements.torso) {
      const hCfg = placements.head.sprite.headSocketConfig;
      const isFloating = Boolean(
        placements.head.sprite.isFloatingHead || hCfg?.isFloating
      );
      const isDraping = Boolean(hCfg?.drapingFront);
      const torsoAnimDy =
        placements.torso.cy -
        (placements.torso.restDy + placements.torso.dh / 2);
      const mountWx = headMountWorld.x;
      const lipWy = headMountWorld.frontLipY + torsoAnimDy + 0.8;
      const collarRx = Math.max(14.5, 0.53 * headMountWorld.holeWidth + 1.5);

      if (!isFloating) {
        drawJointAmbientOcclusion(
          cCtx,
          mountWx,
          lipWy + 1.5,
          Math.max(22, collarRx * 1.15),
          11,
          0.34
        );
      }

      if (!isFloating && !isDraping && hCfg && typeof hCfg.stageScale === 'number') {
        const hs = hCfg.stageScale;
        const headTopLive =
          placements.head.cy -
          (placements.head.dh * placements.head.animScaleY) / 2;
        const plugWy =
          headTopLive + hCfg.neckPlugY * hs * placements.head.animScaleY;

        cCtx.save();
        cCtx.beginPath();
        cCtx.moveTo(-OVERSCAN_PAD, -OVERSCAN_PAD);
        cCtx.lineTo(FUSION_CANVAS_SIZE + OVERSCAN_PAD, -OVERSCAN_PAD);
        cCtx.lineTo(FUSION_CANVAS_SIZE + OVERSCAN_PAD, plugWy);
        cCtx.lineTo(mountWx + collarRx + 2.2, plugWy);
        const ARC_STEPS = 14;
        for (let k = 0; k <= ARC_STEPS; k++) {
          const u = 1 - (2 * k) / ARC_STEPS;
          const px = mountWx + u * collarRx;
          const py = Math.max(
            plugWy,
            lipWy - 4.2 + 4.2 * Math.sqrt(Math.max(0, 1 - u * u))
          );
          cCtx.lineTo(px, py);
        }
        cCtx.lineTo(mountWx - collarRx - 2.2, plugWy);
        cCtx.lineTo(-OVERSCAN_PAD, plugWy);
        cCtx.closePath();
        cCtx.clip();

        drawLayer5(placements.head);
        cCtx.restore();
      } else {
        drawLayer5(placements.head);
      }
    } else {
      drawLayer5(placements.head);
    }

    // LAYER 5: `5_arm_front` (near/right arm overlapping in front of torso & hip!)
    if (placements.arms && placements.torso) {
      drawJointAmbientOcclusion(
        cCtx,
        frontShoulderWorld.x + 5,
        frontShoulderWorld.y + 7,
        26,
        20,
        0.4
      );
    }
    drawLayer5(placements.arms);

    // Step 2: Clean Natural Studio Key-Light + Code/Shader Rarity & Status Filter (preserves vibrant rich colors!)
    cCtx.save();
    cCtx.globalCompositeOperation = 'source-atop';
    const lightGrad = cCtx.createLinearGradient(96, 32, 420, 580);
    lightGrad.addColorStop(0, 'rgba(255, 242, 214, 0.09)');
    lightGrad.addColorStop(0.55, 'rgba(255, 245, 230, 0.0)');
    lightGrad.addColorStop(1, 'rgba(10, 8, 10, 0.15)');
    cCtx.fillStyle = lightGrad;
    cCtx.fillRect(
      -OVERSCAN_PAD,
      -OVERSCAN_PAD,
      OVERSCAN_CANVAS_SIZE,
      OVERSCAN_CANVAS_SIZE
    );

    if (shaderOverlay !== 'none') {
      const shaderColors: Record<Exclude<ChimeraShaderOverlay, 'none'>, string> = {
        rarity_4star: 'rgba(167, 139, 250, 0.18)',
        rarity_5star: 'rgba(251, 191, 36, 0.22)',
        status_poison: 'rgba(52, 211, 153, 0.28)',
        status_burn: 'rgba(249, 115, 22, 0.28)',
        status_aegis: 'rgba(56, 189, 248, 0.25)',
      };
      cCtx.fillStyle = shaderColors[shaderOverlay];
      cCtx.fillRect(
        -OVERSCAN_PAD,
        -OVERSCAN_PAD,
        OVERSCAN_CANVAS_SIZE,
        OVERSCAN_CANVAS_SIZE
      );
    }
    cCtx.restore();

    cCtx.restore();

    // Step 3: Shared Outer Rim-Light hugging ONLY the outer edge of the unified 5-layer silhouette
    const rimCanvas = getScratchCanvas('rim');
    const rCtx = rimCanvas.getContext('2d');
    if (rCtx) {
      rCtx.clearRect(0, 0, OVERSCAN_CANVAS_SIZE, OVERSCAN_CANVAS_SIZE);
      rCtx.drawImage(creatureCanvas, 0, 0);
      rCtx.globalCompositeOperation = 'source-in';
      const rimAccent =
        shaderOverlay === 'rarity_5star'
          ? '#fde047'
          : shaderOverlay === 'status_aegis'
            ? '#38bdf8'
            : shaderOverlay === 'status_poison'
              ? '#34d399'
              : shaderOverlay === 'status_burn'
                ? '#fb923c'
                : accentHex;
      const rimGrad = rCtx.createLinearGradient(
        96 + OVERSCAN_PAD,
        24 + OVERSCAN_PAD,
        410 + OVERSCAN_PAD,
        440 + OVERSCAN_PAD
      );
      rimGrad.addColorStop(0, 'rgba(255, 244, 214, 0.52)');
      rimGrad.addColorStop(0.48, hexToRgba(rimAccent, 0.34));
      rimGrad.addColorStop(1, hexToRgba(rimAccent, 0.14));
      rCtx.fillStyle = rimGrad;
      rCtx.fillRect(0, 0, OVERSCAN_CANVAS_SIZE, OVERSCAN_CANVAS_SIZE);

      rCtx.globalCompositeOperation = 'destination-out';
      rCtx.drawImage(creatureCanvas, 2.8, 3.2);
      rCtx.globalCompositeOperation = 'source-over';

      cCtx.save();
      cCtx.globalCompositeOperation = 'screen';
      cCtx.globalAlpha = shaderOverlay !== 'none' ? 0.74 : 0.54;
      cCtx.drawImage(rimCanvas, 0, 0);
      cCtx.restore();
    }

    // Apply `scaleX(-1)` horizontal mirror when rendering enemy stance (`facing === 'left'`)
    ctx.save();
    if (facing === 'left') {
      ctx.translate(FUSION_CANVAS_SIZE, 0);
      ctx.scale(-1, 1);
    }

    if (options.includeBackdrop !== false && placements.legs) {
      ctx.save();
      const shStrength = autoFit.isHovering ? 0.52 : 0.86;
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

    const destX = autoFit.offsetX - OVERSCAN_PAD * autoFit.scale;
    const destY = autoFit.offsetY - OVERSCAN_PAD * autoFit.scale;
    const destSize = OVERSCAN_CANVAS_SIZE * autoFit.scale;

    ctx.shadowColor = 'rgba(2, 1, 1, 0.82)';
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
