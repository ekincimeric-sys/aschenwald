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

export interface LoadedPartSprite {
  partId: string;
  zone: BodyZoneId;
  src: string;
  img: HTMLImageElement;
  bounds: OpaqueBounds;
  /** True when the sprite was generated & rigged on the canonical 512x512 Aschenwald Master-Rig */
  isMasterRig: boolean;
  /**
   * Prepared offscreen sprite with crisp outer silhouette, shared Aschenwald lighting grade,
   * and anatomical joint seating.
   */
  preparedCanvas: HTMLCanvasElement;
}

/**
 * Archetypes rigged onto the canonical 512x512 Aschenwald Master-Rig socket grid:
 * - head:  neck tenon centered at (256, 440), full horn/antler headroom preserved above
 * - torso: hollow collar cup at (256, 88..122), concave shoulder sockets at (122/390, 172), V-waist at (256, 483)
 * - arms:  L/R shoulder balls pinned at (118, 120) and (394, 120)
 * - legs:  hollow pelvis girdle at (256, 63), clawed feet planted at y=460
 */
export const MASTER_RIG_ARCHETYPES: ReadonlySet<string> = new Set([
  'gottesanbeterin',
  'dorneneiche',
  'vampirfuerst',
  'wyverndrache',
]);

export function isMasterRigPartId(partId: string): boolean {
  const slug = partId.split('_').pop() ?? '';
  return MASTER_RIG_ARCHETYPES.has(slug);
}

/** Exact locked stage placements on the 512x512 fusion stage for Master-Rig parts */
export const MASTER_RIG_STAGE_BOXES: Record<
  BodyZoneId,
  { dx: number; dy: number; dw: number; dh: number }
> = {
  legs: { dx: 136, dy: 268, dw: 240, dh: 240 },
  torso: { dx: 136, dy: 128, dw: 240, dh: 240 },
  arms: { dx: 129, dy: 131, dw: 254, dh: 254 },
  head: { dx: 133, dy: -4, dw: 246, dh: 246 },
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

/**
 * Prepares a canonical 512x512 Master-Rig sprite:
 * - Preserves exact 512x512 coordinate space & bold Darkest-Dungeon black comic-ink outlines
 * - On `head`, curves/seats the bottom of the cylindrical neck tenon along the Torso collar lip
 *   so the neck locks cleanly inside ANY Torso's hollow collar cup without protruding below it!
 */
function buildMasterRigPartCanvas(
  img: HTMLImageElement,
  zone: BodyZoneId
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

  if (zone === 'head') {
    try {
      const imgData = ctx.getImageData(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      const d = imgData.data;
      // Curved collar-lip trim in 512x512 space (`y ~ 385 + 10 * (1 - ((x-256)/62)^2)`)
      for (let y = 370; y < FUSION_CANVAS_SIZE; y++) {
        for (let x = 180; x <= 332; x++) {
          const dxNorm = (x - 256) / 62;
          if (Math.abs(dxNorm) <= 1.05) {
            const curveY = 385 + 10 * Math.max(0, 1 - dxNorm * dxNorm);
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
  const masterRig = isMasterRigPartId(partId);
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
      return {
        partId,
        zone,
        src: finalSrc,
        img,
        bounds: { sx: 0, sy: 0, sw: FUSION_CANVAS_SIZE, sh: FUSION_CANVAS_SIZE },
        isMasterRig: true,
        preparedCanvas: buildMasterRigPartCanvas(img, zone),
      };
    }
    const bounds = computeOpaqueBounds(img);
    return {
      partId,
      zone,
      src: finalSrc,
      img,
      bounds,
      isMasterRig: false,
      preparedCanvas: buildPreparedPartCanvas(img, bounds, zone),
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

export function clearDecodedPartSpriteCache(): void {
  decodedSpriteCache.clear();
  inflightDecodeCache.clear();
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

// Reusable scratch offscreen canvases for zero-GC 60fps unified silhouette shading & rim-lighting
let scratchCreatureCanvas: HTMLCanvasElement | null = null;
let scratchRimCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(slot: 'creature' | 'rim'): HTMLCanvasElement {
  if (slot === 'creature') {
    if (!scratchCreatureCanvas) {
      scratchCreatureCanvas = document.createElement('canvas');
      scratchCreatureCanvas.width = FUSION_CANVAS_SIZE;
      scratchCreatureCanvas.height = FUSION_CANVAS_SIZE;
    }
    return scratchCreatureCanvas;
  }
  if (!scratchRimCanvas) {
    scratchRimCanvas = document.createElement('canvas');
    scratchRimCanvas.width = FUSION_CANVAS_SIZE;
    scratchRimCanvas.height = FUSION_CANVAS_SIZE;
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

  // Crisp grounded contact shadow pad directly beneath creature stance
  const footShadow = ctx.createRadialGradient(
    size * 0.5,
    size * 0.885,
    18,
    size * 0.5,
    size * 0.885,
    size * 0.31
  );
  footShadow.addColorStop(0, 'rgba(2, 1, 1, 0.94)');
  footShadow.addColorStop(0.55, 'rgba(5, 3, 2, 0.62)');
  footShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = footShadow;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.885, size * 0.3, size * 0.062, 0, 0, Math.PI * 2);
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

  // Compute anatomical placements first so AO shadows & active zone rings align identically
  const placements: Partial<
    Record<
      BodyZoneId,
      {
        sprite: LoadedPartSprite;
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

    if (sprite.isMasterRig) {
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
        animDy = -3.0 * breathHead;
        animScaleX = 1 + 0.006 * breathHead;
        animScaleY = 1 + 0.006 * breathHead;
      } else if (zone === 'arms') {
        animDy = -2.0 * breathArms;
        animScaleX = 1 + 0.012 * breathArms;
      }
    }

    placements[zone] = {
      sprite,
      cx: dx + dw / 2,
      cy: dy + dh / 2 + animDy,
      dw,
      dh,
      animScaleX,
      animScaleY,
    };
  }

  // Step 1: Composite entire 4-part Chimera onto unified offscreen creature canvas
  const creatureCanvas = getScratchCanvas('creature');
  const cCtx = creatureCanvas.getContext('2d');
  const hasAnySprite = Boolean(
    placements.head || placements.torso || placements.arms || placements.legs
  );

  if (cCtx && hasAnySprite) {
    cCtx.clearRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);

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
        ? 332
        : placements.torso.cy + placements.torso.dh * 0.44;
      drawJointAmbientOcclusion(cCtx, 256, hipAoY, 76, 30, 0.58);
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
      const neckPlug = cCtx.createRadialGradient(256, neckY, 5, 256, neckY, 34);
      neckPlug.addColorStop(0, 'rgba(10, 7, 5, 0.94)');
      neckPlug.addColorStop(0.65, 'rgba(12, 8, 6, 0.56)');
      neckPlug.addColorStop(1, 'rgba(12, 8, 6, 0)');
      cCtx.fillStyle = neckPlug;
      cCtx.beginPath();
      cCtx.ellipse(256, neckY, 34, 22, 0, 0, Math.PI * 2);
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
        ? 182
        : placements.head.cy + placements.head.dh * 0.44;
      drawJointAmbientOcclusion(cCtx, 256, chinY, 52, 24, 0.62);
    }
    drawZoneOnCreature('head');

    // Step 2: Shared Directional Light & Ground-Bounce Grading across the ENTIRE unified silhouette
    cCtx.save();
    cCtx.globalCompositeOperation = 'source-atop';
    const lightGrad = cCtx.createLinearGradient(88, 36, 412, 476);
    lightGrad.addColorStop(0, 'rgba(255, 226, 186, 0.11)');
    lightGrad.addColorStop(0.45, 'rgba(255, 240, 220, 0.0)');
    lightGrad.addColorStop(0.82, 'rgba(12, 9, 8, 0.2)');
    lightGrad.addColorStop(1, 'rgba(8, 5, 4, 0.3)');
    cCtx.fillStyle = lightGrad;
    cCtx.fillRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);

    const floorBounce = cCtx.createLinearGradient(0, 390, 0, 495);
    floorBounce.addColorStop(0, 'rgba(234, 88, 12, 0)');
    floorBounce.addColorStop(1, 'rgba(234, 88, 12, 0.11)');
    cCtx.fillStyle = floorBounce;
    cCtx.fillRect(0, 380, FUSION_CANVAS_SIZE, 132);
    cCtx.restore();

    // Step 3: Shared Outer Rim-Light hugging ONLY the outer edge of the unified silhouette
    const rimCanvas = getScratchCanvas('rim');
    const rCtx = rimCanvas.getContext('2d');
    if (rCtx) {
      rCtx.clearRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      rCtx.drawImage(creatureCanvas, 0, 0);
      rCtx.globalCompositeOperation = 'source-in';
      const rimGrad = rCtx.createLinearGradient(96, 24, 410, 440);
      rimGrad.addColorStop(0, 'rgba(254, 232, 186, 0.5)');
      rimGrad.addColorStop(0.48, hexToRgba(accentHex, 0.28));
      rimGrad.addColorStop(1, 'rgba(251, 146, 60, 0.12)');
      rCtx.fillStyle = rimGrad;
      rCtx.fillRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);

      rCtx.globalCompositeOperation = 'destination-out';
      rCtx.drawImage(creatureCanvas, 3.0, 3.6);
      rCtx.globalCompositeOperation = 'source-over';

      cCtx.save();
      cCtx.globalCompositeOperation = 'screen';
      cCtx.globalAlpha = 0.58;
      cCtx.drawImage(rimCanvas, 0, 0);
      cCtx.restore();
    }

    // Blit the finished unified Chimera onto the main stage with crisp dark contact drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(2, 1, 1, 0.84)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(creatureCanvas, 0, 0);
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
