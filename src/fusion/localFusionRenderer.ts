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
  src: string;
  img: HTMLImageElement;
  bounds: OpaqueBounds;
}

// Fast in-memory caches so switching any of the 256 parts re-renders in <2ms!
const decodedSpriteCache = new Map<string, LoadedPartSprite>();
const inflightDecodeCache = new Map<string, Promise<LoadedPartSprite | null>>();

/**
 * Computes tight alpha bounding box once per decoded PNG so each transparent
 * body part (head, torso, arms, legs) anchors seamlessly into its anatomical slot.
 */
function computeOpaqueBounds(img: HTMLImageElement): OpaqueBounds {
  const w = Math.max(1, img.naturalWidth || FUSION_CANVAS_SIZE);
  const h = Math.max(1, img.naturalHeight || FUSION_CANVAS_SIZE);

  // Sample on a 256x256 proxy canvas for instant sub-millisecond alpha scanning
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
 * Decodes and caches a single transparent PNG from `public/assets/parts/` (or a custom override URL).
 * Zero network API calls — reads directly from local bundled static assets.
 */
export async function preloadPartSprite(
  partId: string,
  preferredUrl?: string | null
): Promise<LoadedPartSprite | null> {
  const src = preferredUrl || getBundledPartAssetUrl(partId);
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
      const entry: LoadedPartSprite = { partId, src, img, bounds };
      decodedSpriteCache.set(cacheKey, entry);
      if (!preferredUrl) {
        decodedSpriteCache.set(partId, entry);
      }
      return entry;
    } catch {
      // Fallback to canonical bundled path if a custom URL failed
      if (preferredUrl) {
        try {
          const fallbackSrc = getBundledPartAssetUrl(partId);
          const img = await loadHtmlImage(fallbackSrc);
          const bounds = computeOpaqueBounds(img);
          const entry: LoadedPartSprite = {
            partId,
            src: fallbackSrc,
            img,
            bounds,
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
 * Anatomically tuned bounding boxes on a 512x512 stage so `legs -> torso -> arms -> head`
 * assemble into a cohesive full-body Chimera silhouette with seamless joint overlap.
 */
export const CHIMERA_LAYER_SLOTS: Record<
  BodyZoneId,
  { x: number; y: number; w: number; h: number }
> = {
  legs: { x: 122, y: 266, w: 268, h: 204 },
  torso: { x: 132, y: 132, w: 248, h: 196 },
  arms: { x: 34, y: 138, w: 444, h: 204 },
  head: { x: 164, y: 24, w: 184, h: 150 },
};

export const CHIMERA_DRAW_ORDER: readonly BodyZoneId[] = [
  'legs',
  'torso',
  'arms',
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
  }
): void {
  const seed = options?.variationSeed ?? 0;
  const accentHex = options?.accentRace
    ? RACE_FLAVOR_PROFILES[options.accentRace].accentHex
    : '#f59e0b';

  ctx.save();

  // Dark smoky ashen wasteland sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0, '#0a0807');
  skyGrad.addColorStop(0.45, '#19130f');
  skyGrad.addColorStop(0.76, '#281d14');
  skyGrad.addColorStop(1, '#120d09');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Ambient race-tinted + warm ember backlight aura behind creature
  const glowShiftX = ((seed % 5) - 2) * 6;
  const auraStrength = options?.hasHighSetBonus ? 0.34 : 0.24;
  const emberGlow = ctx.createRadialGradient(
    size * 0.5 + glowShiftX,
    size * 0.54,
    22,
    size * 0.5,
    size * 0.54,
    size * 0.54
  );
  emberGlow.addColorStop(0, hexToRgba(accentHex, auraStrength));
  emberGlow.addColorStop(0.5, 'rgba(180, 83, 9, 0.13)');
  emberGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = emberGlow;
  ctx.fillRect(0, 0, size, size);

  // Distant smoky ash ridge
  ctx.fillStyle = '#15100c';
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
  ctx.fillStyle = '#201711';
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

  ctx.fillStyle = '#16100b';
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

  // Molten glowing ground fissures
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

  drawCracks('#ea580c', 5, 0.65);
  drawCracks('#fbbf24', 2, 0.85);

  // Ground contact shadow directly beneath legs
  const footShadow = ctx.createRadialGradient(
    size * 0.5,
    size * 0.87,
    12,
    size * 0.5,
    size * 0.87,
    size * 0.31
  );
  footShadow.addColorStop(0, 'rgba(4, 3, 2, 0.82)');
  footShadow.addColorStop(0.65, 'rgba(8, 5, 3, 0.36)');
  footShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = footShadow;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.872, size * 0.3, size * 0.066, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating ember sparks
  const sparks: Array<[number, number, number, string]> = [
    [0.11, 0.61, 2.5, '#fb923c'],
    [0.18, 0.41, 2.0, '#fde68a'],
    [0.27, 0.72, 2.2, '#f97316'],
    [0.77, 0.44, 2.4, '#fb923c'],
    [0.86, 0.65, 2.6, '#fbbf24'],
    [0.81, 0.29, 1.8, '#fde68a'],
    [0.15, 0.28, 1.7, accentHex],
  ];
  for (let i = 0; i < sparks.length; i++) {
    const [rx, ry, sr, col] = sparks[i];
    const shift = ((seed + i) % 3) * 3 - 3;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(rx * size + shift, ry * size - shift, sr, 0, Math.PI * 2);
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
  ctx.lineWidth = 18;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  ctx.strokeStyle = outerHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(9.5, 9.5, size - 19, size - 19);

  ctx.strokeStyle = '#18110b';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  ctx.strokeStyle = innerHex;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(17, 17, size - 34, size - 34);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = innerHex;
  ctx.lineWidth = 3.2;
  const b = 42;
  const m = 9.5;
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
    [22, 22],
    [size - 22, 22],
    [22, size - 22],
    [size - 22, size - 22],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.4, 0, Math.PI * 2);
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
    ? 'rgba(253, 224, 71, 0.78)'
    : 'rgba(196, 157, 86, 0.34)';
  ctx.lineWidth = isActive ? 2 : 1.3;
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    Math.min(72, rect.w * 0.34),
    Math.min(54, rect.h * 0.34),
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  ctx.fillStyle = isActive
    ? 'rgba(253, 230, 138, 0.9)'
    : 'rgba(209, 178, 120, 0.55)';
  ctx.font = 'bold 11px serif';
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
}

/**
 * Synchronous, 0-latency 2D layer renderer.
 * Composites transparent RGBA part PNGs in `legs -> torso -> arms -> head` order
 * using cached tight alpha bounds for crisp, natural Chimera proportions.
 */
export function renderChimeraLayersToCanvas(
  ctx: CanvasRenderingContext2D,
  options: RenderChimeraOptions
): void {
  const size = options.size ?? FUSION_CANVAS_SIZE;
  const scaleFactor = size / FUSION_CANVAS_SIZE;

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  if (options.includeBackdrop !== false) {
    drawAshenStageBackdrop(ctx, size, {
      accentRace: options.accentRace,
      hasHighSetBonus: options.hasHighSetBonus,
      variationSeed: options.variationSeed,
    });
  }

  ctx.scale(scaleFactor, scaleFactor);

  for (const zone of CHIMERA_DRAW_ORDER) {
    const sprite = options.sprites[zone];
    const isActive = options.activeZone === zone;
    if (!sprite) {
      drawMissingZonePlaceholder(ctx, zone, isActive);
      continue;
    }

    const slot = CHIMERA_LAYER_SLOTS[zone];
    const { sx, sy, sw, sh } = sprite.bounds;
    const fitScale = Math.min(slot.w / sw, slot.h / sh);
    const dw = Math.max(20, Math.round(sw * fitScale));
    const dh = Math.max(20, Math.round(sh * fitScale));
    const dx = Math.round(slot.x + (slot.w - dw) / 2);

    // Anatomical anchoring: head sits squarely on torso neck, legs anchor into waist
    let dy = Math.round(slot.y + (slot.h - dh) / 2);
    if (zone === 'head') {
      dy = Math.round(slot.y + slot.h - dh - 2);
    } else if (zone === 'legs') {
      dy = Math.round(slot.y + 4);
    }

    ctx.save();
    ctx.shadowColor = 'rgba(4, 3, 2, 0.72)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(sprite.img, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();

    if (isActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.62)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(
        dx + dw / 2,
        dy + dh / 2,
        Math.min(dw * 0.48, slot.w * 0.48),
        Math.min(dh * 0.48, slot.h * 0.48),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }
  }

  // Subtle unifying dark vignette
  if (options.includeBackdrop !== false) {
    ctx.save();
    const vig = ctx.createRadialGradient(256, 256, 165, 256, 256, 368);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(5, 4, 3, 0.56)');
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
 * Composes a 512x512 Chimera PNG completely locally from 4 part IDs (`head`, `torso`, `arms`, `legs`).
 * 0 network API calls, near-instant execution.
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
      ? preloadPartSprite(options.partIds.head, options.preferredUrls?.head)
      : Promise.resolve(null),
    options.partIds.torso
      ? preloadPartSprite(options.partIds.torso, options.preferredUrls?.torso)
      : Promise.resolve(null),
    options.partIds.arms
      ? preloadPartSprite(options.partIds.arms, options.preferredUrls?.arms)
      : Promise.resolve(null),
    options.partIds.legs
      ? preloadPartSprite(options.partIds.legs, options.preferredUrls?.legs)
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
  });

  const blob = await canvasToPngBlob(canvas);
  const dataUrl = canvas.toDataURL('image/png');
  canvas.width = 1;
  canvas.height = 1;

  return { blob, dataUrl };
}
