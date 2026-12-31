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
  /** Pre-feathered offscreen canvas with soft radial alpha mask & dark-edge blending for 60fps rendering */
  featheredCanvas: HTMLCanvasElement;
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
 * centers cleanly inside its anatomical zone.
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

  // Detect whether the image is an opaque card (corners opaque) vs pre-cutout PNG
  const cornerAlpha =
    (data[(2 * sampleSize + 2) * 4 + 3] +
      data[(2 * sampleSize + (sampleSize - 3)) * 4 + 3] +
      data[((sampleSize - 3) * sampleSize + 2) * 4 + 3] +
      data[((sampleSize - 3) * sampleSize + (sampleSize - 3)) * 4 + 3]) /
    4;

  if (cornerAlpha > 200) {
    // Full-bleed card illustration: trim 5% outer border margin so card edges never show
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
      if (data[(rowOffset + x) * 4 + 3] > 40) {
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
  const pad = 4;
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
 * Prepares a cached, softly feathered offscreen sprite for card-style & cutout illustrations:
 * 1. Softens dark smoky / reddish-brown card backdrop pixels near the outer perimeter
 * 2. Applies an anatomical radial/elliptical alpha-feather mask (`destination-in`) so hard
 *    square edges, corners, and stray border sparks melt seamlessly into the Chimera silhouette!
 */
function buildFeatheredPartCanvas(
  img: HTMLImageElement,
  bounds: OpaqueBounds,
  zone: BodyZoneId
): HTMLCanvasElement {
  const maxDim = 320;
  const scale = Math.min(1, maxDim / Math.max(bounds.sw, bounds.sh));
  const cw = Math.max(32, Math.round(bounds.sw * scale));
  const ch = Math.max(32, Math.round(bounds.sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, 0, 0, cw, ch);

  // Soften dark-card / reddish-smoke residual backdrop pixels near the perimeter
  try {
    const imgData = ctx.getImageData(0, 0, cw, ch);
    const d = imgData.data;
    const cx = cw * 0.5;
    const cy = ch * 0.5;
    const invRx = 1 / Math.max(1, cw * 0.5);
    const invRy = 1 / Math.max(1, ch * 0.5);

    for (let y = 0; y < ch; y++) {
      const ny = (y - cy) * invRy;
      const ny2 = ny * ny;
      for (let x = 0; x < cw; x++) {
        const idx = (y * cw + x) * 4;
        const a = d[idx + 3];
        if (a === 0) continue;

        const nx = (x - cx) * invRx;
        const rDist = Math.sqrt(nx * nx + ny2);
        const r = d[idx];
        const g = d[idx + 1];
        const b = d[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const isDarkSmokyBg = lum < 52 && Math.max(r, g, b) - Math.min(r, g, b) < 34;
        const isReddishCardHalo =
          r >= 52 &&
          r <= 148 &&
          g >= 14 &&
          g <= 70 &&
          b >= 8 &&
          b <= 56 &&
          r - g >= 24 &&
          g - b <= 26;

        if (zone === 'arms') {
          // Arms are paired left/right — gently dissolve dark reddish card fill in the middle gap & outer corners
          const centerGapFactor = Math.max(0, 1 - Math.abs(nx) * 2.15);
          if ((isReddishCardHalo || isDarkSmokyBg) && (centerGapFactor > 0.25 || rDist > 0.72)) {
            const fade = Math.max(0, 1 - Math.max(centerGapFactor, (rDist - 0.65) * 2.2));
            d[idx + 3] = Math.round(a * fade);
          }
        } else if ((isReddishCardHalo || isDarkSmokyBg) && rDist > 0.56) {
          const t = Math.min(1, (rDist - 0.56) / 0.36);
          const fade = 1 - t * t;
          d[idx + 3] = Math.round(a * fade);
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Fallback cleanly to pure radial canvas mask if pixel read is unavailable
  }

  // Apply smooth anatomical alpha feather mask so zero rectangular seams remain
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = cw;
  maskCanvas.height = ch;
  const mCtx = maskCanvas.getContext('2d');
  if (mCtx) {
    mCtx.clearRect(0, 0, cw, ch);
    if (zone === 'arms') {
      // Dual-lobe soft radial mask: preserves left & right flanking arms cleanly while feathering outer edges
      const drawLobe = (lx: number, ly: number, rx: number, ry: number) => {
        mCtx.save();
        mCtx.translate(lx, ly);
        mCtx.scale(rx, ry);
        const grad = mCtx.createRadialGradient(0, 0, 0.35, 0, 0, 1.0);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.68, 'rgba(0,0,0,0.96)');
        grad.addColorStop(0.86, 'rgba(0,0,0,0.52)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.fillStyle = grad;
        mCtx.beginPath();
        mCtx.arc(0, 0, 1, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.restore();
      };
      drawLobe(cw * 0.25, ch * 0.5, cw * 0.27, ch * 0.49);
      drawLobe(cw * 0.75, ch * 0.5, cw * 0.27, ch * 0.49);
      drawLobe(cw * 0.5, ch * 0.42, cw * 0.32, ch * 0.36);
    } else {
      mCtx.save();
      mCtx.translate(cw * 0.5, ch * 0.5);
      mCtx.scale(cw * 0.5, ch * 0.5);
      const grad = mCtx.createRadialGradient(0, 0, 0.42, 0, 0, 1.0);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.68, 'rgba(0,0,0,0.96)');
      grad.addColorStop(0.86, 'rgba(0,0,0,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      mCtx.fillStyle = grad;
      mCtx.beginPath();
      mCtx.arc(0, 0, 1, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.restore();
    maskCanvas.width = 1;
    maskCanvas.height = 1;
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
 * Decodes, computes tight bounds, and pre-feathers a single part PNG from `public/assets/parts/`.
 * Cached in RAM so live idle animation runs at 60fps with 0 API calls.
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
      const featheredCanvas = buildFeatheredPartCanvas(img, bounds, zone);
      const entry: LoadedPartSprite = {
        partId,
        zone,
        src,
        img,
        bounds,
        featheredCanvas,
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
          const featheredCanvas = buildFeatheredPartCanvas(img, bounds, zone);
          const entry: LoadedPartSprite = {
            partId,
            zone,
            src: fallbackSrc,
            img,
            bounds,
            featheredCanvas,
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
 * Anatomically tuned bounding boxes on a 512x512 stage:
 * - legs: sturdy lower stance anchored to cracked ember stone
 * - arms: wide left/right flanking gauntlets/claws/tentacles around the torso
 * - torso: central core uniting legs, arms, and neck
 * - head: crowned cleanly atop the torso collar
 */
export const CHIMERA_LAYER_SLOTS: Record<
  BodyZoneId,
  { x: number; y: number; w: number; h: number }
> = {
  legs: { x: 118, y: 274, w: 276, h: 206 },
  arms: { x: 14, y: 142, w: 484, h: 214 },
  torso: { x: 128, y: 138, w: 256, h: 206 },
  head: { x: 158, y: 20, w: 196, h: 168 },
};

/** Draw arms behind torso outer shoulders so torso chest plate overlaps seamlessly! */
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

  // Moody dark smoky ashen wasteland sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0, '#090706');
  skyGrad.addColorStop(0.46, '#17110d');
  skyGrad.addColorStop(0.76, '#261b13');
  skyGrad.addColorStop(1, '#100c09');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Pulsing Race Aura (Rassen-Aura) behind the Chimera
  const glowShiftX = ((seed % 5) - 2) * 5;
  const baseAura = options?.hasHighSetBonus ? 0.42 : 0.28;
  const auraAlpha = Math.max(0.16, Math.min(0.55, baseAura + breath * 0.05));
  const auraRadius = size * (0.5 + breath * 0.025);
  const raceAura = ctx.createRadialGradient(
    size * 0.5 + glowShiftX,
    size * 0.5,
    18,
    size * 0.5,
    size * 0.52,
    auraRadius
  );
  raceAura.addColorStop(0, hexToRgba(accentHex, auraAlpha));
  raceAura.addColorStop(0.45, hexToRgba(accentHex, auraAlpha * 0.42));
  raceAura.addColorStop(0.78, 'rgba(120, 53, 15, 0.12)');
  raceAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = raceAura;
  ctx.fillRect(0, 0, size, size);

  // Distant smoky ash ridge
  ctx.fillStyle = '#140f0b';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.745);
  ctx.quadraticCurveTo(size * 0.2, size * 0.71, size * 0.38, size * 0.74);
  ctx.quadraticCurveTo(size * 0.62, size * 0.765, size * 0.82, size * 0.72);
  ctx.lineTo(size, size * 0.74);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Cracked basalt wasteland stone floor slabs
  ctx.fillStyle = '#1f1610';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.79);
  ctx.lineTo(size * 0.21, size * 0.768);
  ctx.lineTo(size * 0.45, size * 0.788);
  ctx.lineTo(size * 0.69, size * 0.766);
  ctx.lineTo(size, size * 0.786);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#150f0a';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.872);
  ctx.lineTo(size * 0.26, size * 0.852);
  ctx.lineTo(size * 0.52, size * 0.876);
  ctx.lineTo(size * 0.79, size * 0.85);
  ctx.lineTo(size, size * 0.87);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Glowing molten ground cracks
  const drawCracks = (color: string, width: number, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.08, size * 0.95);
    ctx.lineTo(size * 0.23, size * 0.89);
    ctx.lineTo(size * 0.37, size * 0.92);
    ctx.lineTo(size * 0.49, size * 0.867);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size * 0.33, size * 0.97);
    ctx.lineTo(size * 0.47, size * 0.92);
    ctx.lineTo(size * 0.62, size * 0.945);
    ctx.lineTo(size * 0.76, size * 0.886);
    ctx.lineTo(size * 0.92, size * 0.934);
    ctx.stroke();
    ctx.restore();
  };

  drawCracks('#ea580c', 5, 0.58 + breath * 0.08);
  drawCracks('#fbbf24', 2, 0.78 + breath * 0.1);

  // Ground contact shadow directly beneath creature feet
  const footShadow = ctx.createRadialGradient(
    size * 0.5,
    size * 0.88,
    14,
    size * 0.5,
    size * 0.88,
    size * 0.33
  );
  footShadow.addColorStop(0, 'rgba(3, 2, 1, 0.88)');
  footShadow.addColorStop(0.65, 'rgba(7, 5, 3, 0.42)');
  footShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = footShadow;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.88, size * 0.32, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gently drifting ember sparks
  const sparks: Array<[number, number, number, string]> = [
    [0.11, 0.62, 2.4, '#fb923c'],
    [0.18, 0.41, 1.9, '#fde68a'],
    [0.26, 0.74, 2.1, '#f97316'],
    [0.77, 0.44, 2.3, '#fb923c'],
    [0.86, 0.65, 2.5, '#fbbf24'],
    [0.81, 0.28, 1.8, '#fde68a'],
    [0.15, 0.26, 1.9, accentHex],
    [0.84, 0.36, 1.7, accentHex],
  ];
  for (let i = 0; i < sparks.length; i++) {
    const [rx, ry, sr, col] = sparks[i];
    const driftY = Math.sin(phase * 0.9 + i * 1.1) * 7;
    const driftX = Math.cos(phase * 0.7 + i * 0.8) * 4;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.58 + 0.32 * Math.sin(phase * 1.3 + i);
    ctx.beginPath();
    ctx.arc(rx * size + driftX, ry * size + driftY, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Unifying Dark Shadow Core (Schattenkern):
 * Soft obsidian body silhouette connecting head, torso, shoulders, and hips so all 4
 * feathered card illustrations fuse organically into one cohesive dark-fantasy monster.
 */
function drawChimeraShadowCore(
  ctx: CanvasRenderingContext2D,
  accentRace: RaceId | undefined,
  animPhase: number
): void {
  const breath = Math.sin(animPhase);
  const accentHex = accentRace
    ? RACE_FLAVOR_PROFILES[accentRace].accentHex
    : '#f59e0b';

  ctx.save();

  // Subtle colored rim-halo directly hugging the creature silhouette
  const rim = ctx.createRadialGradient(256, 248 + breath * -2, 34, 256, 252, 206);
  rim.addColorStop(0, hexToRgba(accentHex, 0.22));
  rim.addColorStop(0.55, hexToRgba(accentHex, 0.08));
  rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(256, 254, 194, 206, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep obsidian anatomical core bridging neck -> chest -> hips -> shoulders
  const core = ctx.createRadialGradient(256, 256 + breath * -2, 16, 256, 260, 148);
  core.addColorStop(0, 'rgba(10, 7, 5, 0.94)');
  core.addColorStop(0.62, 'rgba(12, 8, 6, 0.72)');
  core.addColorStop(1, 'rgba(12, 8, 6, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(256, 258 + breath * -2, 128, 152, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shoulder-to-arm shadow bridge
  const shoulderBridge = ctx.createRadialGradient(256, 224 + breath * -2, 24, 256, 224, 195);
  shoulderBridge.addColorStop(0, 'rgba(10, 7, 5, 0.76)');
  shoulderBridge.addColorStop(0.65, 'rgba(10, 7, 5, 0.34)');
  shoulderBridge.addColorStop(1, 'rgba(10, 7, 5, 0)');
  ctx.fillStyle = shoulderBridge;
  ctx.beginPath();
  ctx.ellipse(256, 228 + breath * -2, 188, 72, 0, 0, Math.PI * 2);
  ctx.fill();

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
 * Unified 2D Monster Renderer (`ChimeraRenderer` core):
 * Composites softly feathered illustrations (`legs -> arms -> torso -> head`) over a
 * dark shadow core and pulsing Race Aura with gentle idle breathing motion.
 */
export function renderChimeraLayersToCanvas(
  ctx: CanvasRenderingContext2D,
  options: RenderChimeraOptions
): void {
  const size = options.size ?? FUSION_CANVAS_SIZE;
  const scaleFactor = size / FUSION_CANVAS_SIZE;
  const phase = options.animPhase ?? 0;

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

  // Dark shadow core uniting the 4 illustrated parts into one cohesive body
  const hasAnySprite = Boolean(
    options.sprites.head ||
      options.sprites.torso ||
      options.sprites.arms ||
      options.sprites.legs
  );
  if (hasAnySprite) {
    drawChimeraShadowCore(ctx, options.accentRace, phase);
  }

  const breathTorso = Math.sin(phase);
  const breathHead = Math.sin(phase - 0.35);
  const breathArms = Math.sin(phase - 0.2);

  for (const zone of CHIMERA_DRAW_ORDER) {
    const sprite = options.sprites[zone];
    const isActive = options.activeZone === zone;
    if (!sprite) {
      drawMissingZonePlaceholder(ctx, zone, isActive);
      continue;
    }

    const slot = CHIMERA_LAYER_SLOTS[zone];
    const fw = sprite.featheredCanvas.width;
    const fh = sprite.featheredCanvas.height;
    const fitScale = Math.min(slot.w / fw, slot.h / fh);
    const dw = Math.max(20, Math.round(fw * fitScale));
    const dh = Math.max(20, Math.round(fh * fitScale));
    const dx = Math.round(slot.x + (slot.w - dw) / 2);

    // Anatomical anchoring: head sits squarely on torso collar, legs anchor into waist
    let dy = Math.round(slot.y + (slot.h - dh) / 2);
    if (zone === 'head') {
      dy = Math.round(slot.y + slot.h - dh);
    } else if (zone === 'legs') {
      dy = Math.round(slot.y + 4);
    }

    // Subtle per-zone idle breathing transform (legs remain firmly planted)
    let animDy = 0;
    let animScaleX = 1;
    let animScaleY = 1;
    if (phase !== 0) {
      if (zone === 'torso') {
        animDy = -2.4 * breathTorso;
        animScaleX = 1 + 0.012 * breathTorso;
        animScaleY = 1 + 0.018 * breathTorso;
      } else if (zone === 'head') {
        animDy = -3.8 * breathHead;
        animScaleX = 1 + 0.008 * breathHead;
        animScaleY = 1 + 0.008 * breathHead;
      } else if (zone === 'arms') {
        animDy = -2.2 * breathArms;
        animScaleX = 1 + 0.016 * breathArms;
      }
    }

    const cx = dx + dw / 2;
    const cy = dy + dh / 2 + animDy;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(animScaleX, animScaleY);
    ctx.shadowColor = 'rgba(4, 3, 2, 0.78)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(sprite.featheredCanvas, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();

    if (isActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        Math.min(dw * 0.44, slot.w * 0.46),
        Math.min(dh * 0.44, slot.h * 0.46),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }
  }

  // Soft unifying edge vignette
  if (options.includeBackdrop !== false) {
    ctx.save();
    const vig = ctx.createRadialGradient(256, 256, 175, 256, 256, 368);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(5, 4, 3, 0.52)');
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
 * Composes a 512x512 Chimera PNG snapshot using the exact same ChimeraRenderer pipeline
 * (radial feathering, dark shadow core, race aura). 0 live API calls.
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
