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
  /**
   * Prepared offscreen sprite with:
   * - Crisp, unblurred outer silhouette (from offline IS-Net transparent PNGs)
   * - Subtle luminance/saturation/color-temperature harmonization to the shared Ashenwald palette
   * - Joint-only seam feathering (neck, inner shoulders, waist/hips) so outer contours stay razor-sharp
   */
  preparedCanvas: HTMLCanvasElement;
}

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
 * Computes tight visible bounding box once per decoded PNG so each body part
 * anchors cleanly inside its anatomical slot.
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

  // Fallback for any custom opaque non-cutout image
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

/**
 * Prepares a cached, color-harmonized sprite canvas from a pre-cutout transparent PNG:
 * 1. Preserves 100% razor-sharp OUTER silhouettes (no radial fog blur!).
 * 2. Harmonizes brightness, black point, excess neon saturation, and warm-ashen color temperature
 *    so bright insect/aquatic heads and dark bark/iron torsos inhabit the exact same lighting world.
 * 3. Applies targeted JOINT-ONLY alpha feathering (neck base, waist seam, inner shoulder roots)
 *    so seams melt seamlessly while claws, antlers, antennae, hair, and armor outlines stay crisp.
 */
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

    // Pass 1: Measure foreground luminance & saturation to compute adaptive dark-fantasy harmonization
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

    // Pull extreme luminance outliers gently toward Ashenwald dark-fantasy key (~106)
    const targetLum = 106;
    const rawGain = targetLum / Math.max(58, meanLum);
    const lumGain = 1 + (Math.max(0.76, Math.min(1.24, rawGain)) - 1) * 0.48;

    // Gently tame hyper-saturated neon parts (e.g. bright neon green heads) so they sit naturally with dark bark/iron
    const satScale =
      meanSat > 0.38
        ? Math.max(0.76, 1 - (meanSat - 0.38) * 0.65)
        : meanSat < 0.16
          ? 1.06
          : 1.0;

    // Pass 2: Harmonize tone, black-level, color temperature + targeted joint-only alpha seam feathering
    for (let y = 0; y < ch; y++) {
      const vNorm = y / Math.max(1, ch - 1);
      for (let x = 0; x < cw; x++) {
        const idx = (y * cw + x) * 4;
        const a = d[idx + 3];
        if (a === 0) continue;

        let r = d[idx] * lumGain;
        let g = d[idx + 1] * lumGain;
        let b = d[idx + 2] * lumGain;

        // Luminance-preserving saturation harmonization
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * satScale;
        g = l + (g - l) * satScale;
        b = l + (b - l) * satScale;

        // Shared dark-fantasy Ashenwald atmospheric grade:
        // subtle warm torchlit upper-left key + cool-umber dark shadows, unified black floor
        const uNorm = x / Math.max(1, cw - 1);
        const keyBias = (1 - uNorm * 0.45 - vNorm * 0.55) * 0.11; // slight upper-left lift
        const shadowWeight = Math.max(0, 1 - l / 155);
        r = r * (1.01 + keyBias) + shadowWeight * 6.5;
        g = g * (0.985 + keyBias * 0.85) + shadowWeight * 4.2;
        b = b * (0.935 + keyBias * 0.55) + shadowWeight * 2.8;

        // Lift deep pitch-black shadows slightly to shared obsidian floor (#0e0a08) while preserving ink contrast
        r = Math.max(11, Math.min(248, r));
        g = Math.max(8, Math.min(242, g));
        b = Math.max(7, Math.min(234, b));

        // Joint-only seam feathering (NEVER blurs outer silhouette edges!)
        let seamAlpha = 1.0;
        if (zone === 'head') {
          // Softly blend only the very bottom 13% neck/collar edge into the torso
          if (vNorm > 0.87) {
            const t = (vNorm - 0.87) / 0.13;
            seamAlpha = 1 - t * t * 0.72;
          }
        } else if (zone === 'torso') {
          // Softly blend only the bottom 12% waist edge into the hips/legs
          if (vNorm > 0.88) {
            const t = (vNorm - 0.88) / 0.12;
            seamAlpha = 1 - t * t * 0.62;
          }
        } else if (zone === 'legs') {
          // Softly blend only the top 15% pelvis/hip rim where torso overlaps
          if (vNorm < 0.15) {
            const t = 1 - vNorm / 0.15;
            seamAlpha = 1 - t * t * 0.68;
          }
        } else if (zone === 'arms') {
          // Softly blend only the inner center-shoulder attachment zone; keep outer arms/claws 100% razor-sharp!
          const centerDist = Math.abs(uNorm - 0.5) * 2; // 0 at center, 1 at outer arm edge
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

/**
 * Decodes, computes tight bounds, and prepares a color-harmonized part sprite from `public/assets/parts/`.
 * Cached in RAM so live 60fps idle animation requires 0 live API calls.
 */
export async function preloadPartSprite(
  partId: string,
  preferredUrl?: string | null,
  explicitZone?: BodyZoneId
): Promise<LoadedPartSprite | null> {
  const src = preferredUrl || getBundledPartAssetUrl(partId);
  const zone = explicitZone ?? inferZoneFromPartId(partId);
  const cacheKey = preferredUrl ? `${partId}::${preferredUrl.slice(0, 64)}` : partId;

  const existing = decodedSpriteCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const inflight = inflightDecodeCache.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const promise = (async (): Promise<LoadedPartSprite | null> => {
    try {
      const img = await loadHtmlImage(src);
      const bounds = computeOpaqueBounds(img);
      const preparedCanvas = buildPreparedPartCanvas(img, bounds, zone);
      const entry: LoadedPartSprite = {
        partId,
        zone,
        src,
        img,
        bounds,
        preparedCanvas,
      };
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
          const bounds = computeOpaqueBounds(img);
          const preparedCanvas = buildPreparedPartCanvas(img, bounds, zone);
          const entry: LoadedPartSprite = {
            partId,
            zone,
            src: fallbackSrc,
            img,
            bounds,
            preparedCanvas,
          };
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

/**
 * Anatomically locked bounding boxes on a 512x512 stage:
 * - legs: firmly grounded lower stance seated cleanly under the torso waist
 * - arms: tucked right behind the torso shoulder sockets, flanking outward
 * - torso: central anchor bridging shoulders, collar, and hips
 * - head: seated directly onto the torso neck collar (zero floating gap!)
 */
export const CHIMERA_LAYER_SLOTS: Record<
  BodyZoneId,
  { x: number; y: number; w: number; h: number }
> = {
  legs: { x: 120, y: 274, w: 272, h: 204 },
  arms: { x: 26, y: 146, w: 460, h: 214 },
  torso: { x: 132, y: 144, w: 248, h: 198 },
  head: { x: 162, y: 34, w: 188, h: 158 },
};

/** Draw order: legs -> arms -> torso -> head, with joint AO shadows layered directly between seams. */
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

    const slot = CHIMERA_LAYER_SLOTS[zone];
    const fw = sprite.preparedCanvas.width;
    const fh = sprite.preparedCanvas.height;
    const fitScale = Math.min(slot.w / fw, slot.h / fh);
    const dw = Math.max(24, Math.round(fw * fitScale));
    const dh = Math.max(24, Math.round(fh * fitScale));
    const dx = Math.round(slot.x + (slot.w - dw) / 2);

    let dy = Math.round(slot.y + (slot.h - dh) / 2);
    if (zone === 'head') {
      // Anchor head squarely onto the torso collar (slight overlap eliminates floating gap!)
      dy = Math.round(slot.y + slot.h - dh + 10);
    } else if (zone === 'legs') {
      dy = Math.round(slot.y + 2);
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
        animDy = -3.1 * breathHead;
        animScaleX = 1 + 0.006 * breathHead;
        animScaleY = 1 + 0.006 * breathHead;
      } else if (zone === 'arms') {
        animDy = -1.8 * breathArms;
        animScaleX = 1 + 0.013 * breathArms;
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

    // 1a. Draw legs + cast torso-to-hip Ambient Occlusion shadow onto upper legs
    drawZoneOnCreature('legs');
    if (placements.legs && placements.torso) {
      drawJointAmbientOcclusion(
        cCtx,
        256,
        placements.torso.cy + placements.torso.dh * 0.44,
        88,
        36,
        0.72
      );
    }

    // 1b. Draw arms + cast shoulder-socket Ambient Occlusion shadows where arms meet torso
    drawZoneOnCreature('arms');
    if (placements.arms && placements.torso) {
      const shY = placements.torso.cy - placements.torso.dh * 0.16;
      const shHalfW = Math.min(82, placements.torso.dw * 0.36);
      drawJointAmbientOcclusion(cCtx, 256 - shHalfW, shY, 44, 52, 0.62);
      drawJointAmbientOcclusion(cCtx, 256 + shHalfW, shY, 44, 52, 0.62);
    }

    // 1c. Subtle tight interior neck-shadow plug behind collar/head (eliminates hollow armor neck void
    //     WITHOUT creating any visible floating dark oval outside the silhouette!)
    if (placements.head && placements.torso) {
      const neckY = placements.torso.cy - placements.torso.dh * 0.36;
      cCtx.save();
      const neckPlug = cCtx.createRadialGradient(256, neckY, 6, 256, neckY, 42);
      neckPlug.addColorStop(0, 'rgba(12, 8, 6, 0.92)');
      neckPlug.addColorStop(0.65, 'rgba(14, 10, 8, 0.58)');
      neckPlug.addColorStop(1, 'rgba(14, 10, 8, 0)');
      cCtx.fillStyle = neckPlug;
      cCtx.beginPath();
      cCtx.ellipse(256, neckY, 40, 26, 0, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.restore();
    }

    // 1d. Draw torso + cast chin/neck Ambient Occlusion shadow onto top of torso chest/collar
    drawZoneOnCreature('torso');
    if (placements.head && placements.torso) {
      const chinY = placements.head.cy + placements.head.dh * 0.44;
      drawJointAmbientOcclusion(cCtx, 256, chinY, 64, 30, 0.78);
    }

    // 1e. Draw head cleanly seated onto the shadowed collar
    drawZoneOnCreature('head');

    // Step 2: Shared Directional Light & Ground-Bounce Grading across the ENTIRE unified silhouette
    cCtx.save();
    cCtx.globalCompositeOperation = 'source-atop';
    const lightGrad = cCtx.createLinearGradient(88, 36, 412, 476);
    lightGrad.addColorStop(0, 'rgba(255, 226, 186, 0.13)');
    lightGrad.addColorStop(0.45, 'rgba(255, 240, 220, 0.0)');
    lightGrad.addColorStop(0.82, 'rgba(12, 9, 8, 0.24)');
    lightGrad.addColorStop(1, 'rgba(8, 5, 4, 0.36)');
    cCtx.fillStyle = lightGrad;
    cCtx.fillRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);

    // Subtle warm molten-floor under-bounce on lower legs/claws
    const floorBounce = cCtx.createLinearGradient(0, 390, 0, 495);
    floorBounce.addColorStop(0, 'rgba(234, 88, 12, 0)');
    floorBounce.addColorStop(1, 'rgba(234, 88, 12, 0.11)');
    cCtx.fillStyle = floorBounce;
    cCtx.fillRect(0, 380, FUSION_CANVAS_SIZE, 132);
    cCtx.restore();

    // Step 3: Shared Outer Rim-Light (Gemeinsames Kantenlicht) hugging ONLY the outer edge of the unified silhouette
    const rimCanvas = getScratchCanvas('rim');
    const rCtx = rimCanvas.getContext('2d');
    if (rCtx) {
      rCtx.clearRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
      // Fill solid silhouette mask in subtle warm/race-tinted rim light
      rCtx.drawImage(creatureCanvas, 0, 0);
      rCtx.globalCompositeOperation = 'source-in';
      const rimGrad = rCtx.createLinearGradient(96, 24, 410, 440);
      rimGrad.addColorStop(0, 'rgba(254, 232, 186, 0.56)');
      rimGrad.addColorStop(0.48, hexToRgba(accentHex, 0.32));
      rimGrad.addColorStop(1, 'rgba(251, 146, 60, 0.14)');
      rCtx.fillStyle = rimGrad;
      rCtx.fillRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);

      // Punch out the interior offset slightly down-right (+3px, +4px) leaving a crisp 2-3px upper-left key rim!
      rCtx.globalCompositeOperation = 'destination-out';
      rCtx.drawImage(creatureCanvas, 3.2, 4.0);
      rCtx.globalCompositeOperation = 'source-over';

      // Blend rim-light softly onto the unified creature silhouette
      cCtx.save();
      cCtx.globalCompositeOperation = 'screen';
      cCtx.globalAlpha = 0.62;
      cCtx.drawImage(rimCanvas, 0, 0);
      cCtx.restore();
    }

    // Blit the finished unified Chimera onto the main stage with crisp dark contact drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(2, 1, 1, 0.82)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(creatureCanvas, 0, 0);
    ctx.restore();
  }

  // Draw missing-slot placeholders & optional active-slot dashed indicator (only when selecting in Schmiede)
  for (const zone of CHIMERA_DRAW_ORDER) {
    const p = placements[zone];
    const isActive = options.activeZone === zone;
    if (!p) {
      drawMissingZonePlaceholder(ctx, zone, isActive);
    } else if (isActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(
        p.cx,
        p.cy,
        Math.min(p.dw * 0.44, CHIMERA_LAYER_SLOTS[zone].w * 0.46),
        Math.min(p.dh * 0.44, CHIMERA_LAYER_SLOTS[zone].h * 0.46),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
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
