import {
  ALL_BODY_ZONES,
  BASE_PART_CATALOG,
  BASE_PARTS_BY_ID,
  BodyZoneId,
  ZONE_SHORT_LABELS,
} from './partCatalog';

const JSZIP_CDN_URL =
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';

interface JsZipFileOptions {
  binary?: boolean;
  compression?: 'STORE' | 'DEFLATE';
}

interface JsZipFolderInstance {
  file: (
    name: string,
    data: string | Blob | Uint8Array | ArrayBuffer,
    options?: JsZipFileOptions
  ) => JsZipFolderInstance;
  folder: (name: string) => JsZipFolderInstance | null;
}

interface JsZipInstance extends JsZipFolderInstance {
  generateAsync: (
    options: {
      type: 'blob';
      compression?: 'STORE' | 'DEFLATE';
      compressionOptions?: { level: number };
    },
    onUpdate?: (metadata: { percent: number; currentFile: string | null }) => void
  ) => Promise<Blob>;
}

type JsZipConstructor = new () => JsZipInstance;

declare global {
  interface Window {
    JSZip?: JsZipConstructor;
  }
}

let jsZipLoadPromise: Promise<JsZipConstructor> | null = null;

export async function ensureJsZipFromCdn(): Promise<JsZipConstructor> {
  if (typeof window === 'undefined') {
    throw new Error('JSZip ist nur im Browser verfügbar.');
  }
  if (window.JSZip) {
    return window.JSZip;
  }
  if (jsZipLoadPromise) {
    return jsZipLoadPromise;
  }

  jsZipLoadPromise = new Promise<JsZipConstructor>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${JSZIP_CDN_URL}"]`
    );

    const waitForGlobal = (attemptsLeft: number) => {
      if (window.JSZip) {
        resolve(window.JSZip);
        return;
      }
      if (attemptsLeft <= 0) {
        jsZipLoadPromise = null;
        reject(
          new Error(
            'JSZip konnte nicht über das CDN geladen werden (window.JSZip fehlt).'
          )
        );
        return;
      }
      window.setTimeout(() => waitForGlobal(attemptsLeft - 1), 80);
    };

    if (existing) {
      existing.addEventListener('load', () => waitForGlobal(20), { once: true });
      existing.addEventListener(
        'error',
        () => {
          jsZipLoadPromise = null;
          reject(new Error('CDN-Download von JSZip fehlgeschlagen.'));
        },
        { once: true }
      );
      waitForGlobal(35);
      return;
    }

    const script = document.createElement('script');
    script.src = JSZIP_CDN_URL;
    script.async = true;
    script.onload = () => waitForGlobal(20);
    script.onerror = () => {
      jsZipLoadPromise = null;
      reject(new Error('CDN-Download von JSZip fehlgeschlagen.'));
    };
    document.head.appendChild(script);
  });

  return jsZipLoadPromise;
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Bild konnte nicht im Browser dekodiert werden.'));
    img.src = src;
  });
}

export function canvasToBlobAsync(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Canvas-PNG-Export fehlgeschlagen.'));
      }
    }, 'image/png');
  });
}

export interface PartAlphaInspectionResult {
  partId: string;
  partName: string;
  archetypeName: string;
  race: string;
  zone: BodyZoneId;
  dataUrl: string;
  width: number;
  height: number;
  hasAlphaChannel: boolean;
  transparentPixelRatio: number;
  cornerAlphaAvg: number;
  detectedBgKind: 'transparent' | 'dark-card' | 'light-card';
  detectedBgHex: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Inspects a single part image on a fast 128x128 offscreen canvas to determine
 * whether it already has real alpha transparency or still has an opaque card background.
 */
export async function inspectSinglePartTransparency(
  partId: string,
  dataUrl: string
): Promise<PartAlphaInspectionResult> {
  const def = BASE_PARTS_BY_ID.get(partId);
  const img = await loadHtmlImage(dataUrl);
  const width = Math.max(1, img.naturalWidth || 512);
  const height = Math.max(1, img.naturalHeight || 512);

  const sampleSize = 128;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  let transparentPixels = 0;
  const totalPixels = sampleSize * sampleSize;
  let cornerAlphaSum = 0;
  let cornerCount = 0;
  let bgRSum = 0;
  let bgGSum = 0;
  let bgBSum = 0;
  let bgColorSamples = 0;

  if (ctx) {
    ctx.clearRect(0, 0, sampleSize, sampleSize);
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 235) {
        transparentPixels += 1;
      }
    }

    // Sample both outer corners and slightly inset corners (inside any 3-5px card border)
    const sampleCoords: Array<[number, number]> = [
      [1, 1],
      [sampleSize - 2, 1],
      [1, sampleSize - 2],
      [sampleSize - 2, sampleSize - 2],
      [7, 7],
      [sampleSize - 8, 7],
      [7, sampleSize - 8],
      [sampleSize - 8, sampleSize - 8],
    ];

    for (const [sx, sy] of sampleCoords) {
      const idx = (sy * sampleSize + sx) * 4;
      const a = data[idx + 3];
      cornerAlphaSum += a;
      cornerCount += 1;
      if (a >= 220) {
        bgRSum += data[idx];
        bgGSum += data[idx + 1];
        bgBSum += data[idx + 2];
        bgColorSamples += 1;
      }
    }
  }

  canvas.width = 1;
  canvas.height = 1;

  const transparentPixelRatio = transparentPixels / totalPixels;
  const cornerAlphaAvg =
    cornerCount > 0 ? cornerAlphaSum / cornerCount : 255;

  // An image has a real cutout alpha channel if >= 2.5% of pixels are transparent OR corners are transparent
  const hasAlphaChannel =
    transparentPixelRatio >= 0.025 || cornerAlphaAvg < 215;

  const avgR = bgColorSamples > 0 ? bgRSum / bgColorSamples : 20;
  const avgG = bgColorSamples > 0 ? bgGSum / bgColorSamples : 16;
  const avgB = bgColorSamples > 0 ? bgBSum / bgColorSamples : 13;
  const avgLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;

  const detectedBgKind: 'transparent' | 'dark-card' | 'light-card' =
    hasAlphaChannel
      ? 'transparent'
      : avgLum >= 165
        ? 'light-card'
        : 'dark-card';

  return {
    partId,
    partName: def?.partName ?? partId,
    archetypeName: def?.archetypeName ?? 'Unbekannt',
    race: def?.race ?? 'Unbekannt',
    zone: def?.zone ?? 'head',
    dataUrl,
    width,
    height,
    hasAlphaChannel,
    transparentPixelRatio,
    cornerAlphaAvg,
    detectedBgKind,
    detectedBgHex: hasAlphaChannel ? 'transparent' : rgbToHex(avgR, avgG, avgB),
  };
}

/**
 * Fast lightweight alpha check on a single image dataUrl (used when batch-inspecting all 256 parts).
 */
export async function quickCheckHasAlpha(dataUrl: string): Promise<boolean> {
  const img = await loadHtmlImage(dataUrl);
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  ctx.clearRect(0, 0, s, s);
  ctx.drawImage(img, 0, 0, s, s);
  const d = ctx.getImageData(0, 0, s, s).data;
  c.width = 1;
  c.height = 1;

  let trans = 0;
  for (let i = 3; i < d.length; i += 4) {
    if (d[i] < 235) trans += 1;
  }
  return trans / (s * s) >= 0.025;
}

/**
 * Universal Auto-Freisteller (Edge & Inset-Corner Flood-Fill Cutout):
 * Automatically removes solid card backgrounds — both dark Stylized Concept Art
 * smoky/wasteland card backgrounds (including outer bronze/iron card borders) AND
 * white/light parchment backgrounds — while preserving the painted creature part in the center!
 */
export async function autoCutoutPartToCanvas(
  dataUrl: string,
  targetSize = 512,
  strength: 'balanced' | 'strong' = 'balanced'
): Promise<{ canvas: HTMLCanvasElement; wasAlreadyTransparent: boolean }> {
  const img = await loadHtmlImage(dataUrl);
  const w = targetSize;
  const h = targetSize;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas, wasAlreadyTransparent: false };
  }

  ctx.clearRect(0, 0, w, h);
  const iw = Math.max(1, img.naturalWidth || w);
  const ih = Math.max(1, img.naturalHeight || h);
  const fitScale = Math.min(w / iw, h / ih);
  const dw = Math.round(iw * fitScale);
  const dh = Math.round(ih * fitScale);
  const dx = Math.round((w - dw) / 2);
  const dy = Math.round((h - dh) / 2);
  ctx.drawImage(img, dx, dy, dw, dh);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  // 1. Check if image is already transparent (>= 3% transparent pixels)
  let existingTransparent = 0;
  for (let p = 0; p < total; p++) {
    if (data[p * 4 + 3] < 235) existingTransparent += 1;
  }
  if (existingTransparent / total >= 0.03) {
    return { canvas, wasAlreadyTransparent: true };
  }

  // 2. Collect background color anchors from inset border bands (inset 18px..28px)
  // so any 0..16px bronze/gold card frame on the outer edge doesn't confuse the palette!
  const insetA = Math.round(w * 0.038); // ~19px on 512
  const insetB = Math.round(w * 0.055); // ~28px on 512

  interface RgbAnchor {
    r: number;
    g: number;
    b: number;
  }
  const anchors: RgbAnchor[] = [];

  const sampleAnchorPoint = (px: number, py: number) => {
    const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(h - 1, Math.round(py)));
    const idx = (cy * w + cx) * 4;
    anchors.push({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
  };

  // Sample corners & upper/lower side margins inside any card border
  const cornerOffsets = [insetA, insetB];
  for (const ins of cornerOffsets) {
    sampleAnchorPoint(ins, ins);
    sampleAnchorPoint(w - 1 - ins, ins);
    sampleAnchorPoint(ins, h - 1 - ins);
    sampleAnchorPoint(w - 1 - ins, h - 1 - ins);
    sampleAnchorPoint(w * 0.25, ins);
    sampleAnchorPoint(w * 0.75, ins);
    sampleAnchorPoint(ins, h * 0.25);
    sampleAnchorPoint(w - 1 - ins, h * 0.25);
    sampleAnchorPoint(ins, h * 0.75);
    sampleAnchorPoint(w - 1 - ins, h * 0.75);
  }
  // Also sample outer 2px corners in case there is no border frame
  sampleAnchorPoint(2, 2);
  sampleAnchorPoint(w - 3, 2);
  sampleAnchorPoint(2, h - 3);
  sampleAnchorPoint(w - 3, h - 3);

  // Deduplicate anchors into compact palette clusters (within RGB distance 18)
  const palette: RgbAnchor[] = [];
  for (const a of anchors) {
    const exists = palette.some((p) => {
      const dr = a.r - p.r;
      const dg = a.g - p.g;
      const db = a.b - p.b;
      return dr * dr + dg * dg + db * db < 18 * 18;
    });
    if (!exists) {
      palette.push(a);
    }
  }

  // Determine average background luminance to tune dark-card vs light-card tolerances
  let lumSum = 0;
  for (const p of palette) {
    lumSum += 0.299 * p.r + 0.587 * p.g + 0.114 * p.b;
  }
  const avgBgLum = palette.length > 0 ? lumSum / palette.length : 28;
  const isLightBg = avgBgLum >= 165;

  // Color distance threshold to background palette + step-to-neighbor continuity threshold
  const paletteDistSq =
    strength === 'strong'
      ? isLightBg
        ? 64 * 64
        : 54 * 54
      : isLightBg
        ? 52 * 52
        : 43 * 43;
  const neighborStepDistSq = strength === 'strong' ? 24 * 24 : 18 * 18;

  // Protect the inner creature core slightly stronger against over-flooding dark shadows
  const matchesBackgroundPalette = (
    r: number,
    g: number,
    b: number,
    px: number,
    py: number
  ): boolean => {
    // Pure white / light studio backdrop fast-path
    if (isLightBg) {
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      if (minC >= 216 && maxC - minC <= 30) return true;
    }

    // Distance from center (0 at center, ~1 at edges)
    const nx = (px - w * 0.5) / (w * 0.5);
    const ny = (py - h * 0.5) / (h * 0.5);
    const radial = Math.min(1.2, Math.sqrt(nx * nx + ny * ny));

    // Tighten tolerance smoothly near the center subject so dark armor/fur inside the silhouette stays intact
    const localFactor = radial < 0.58 ? 0.58 : radial < 0.78 ? 0.82 : 1.0;
    const maxDistSq = paletteDistSq * localFactor;

    // Avoid eating vibrant glowing amber/emerald/crimson details even if dark
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const saturation = maxC - minC;
    if (!isLightBg && saturation > 56 && maxC > 95 && radial < 0.86) {
      return false;
    }

    for (let i = 0; i < palette.length; i++) {
      const p = palette[i];
      const dr = r - p.r;
      const dg = g - p.g;
      const db = b - p.b;
      if (dr * dr + dg * dg + db * db <= maxDistSq) {
        return true;
      }
    }
    return false;
  };

  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  // Strip outer 12px card frame margin unconditionally if the image had an opaque dark card border,
  // and seed BFS along both the outer perimeter and the 14px inset perimeter!
  const frameMargin = isLightBg ? 2 : Math.max(8, Math.round(w * 0.026)); // ~13px on 512

  const enqueueSeed = (sx: number, sy: number, forceFrameStrip: boolean) => {
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
    const p = sy * w + sx;
    if (visited[p]) return;
    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    if (forceFrameStrip || matchesBackgroundPalette(r, g, b, sx, sy)) {
      visited[p] = 1;
      removed[p] = 1;
      queue[qTail++] = p;
    }
  };

  // Force-clear thin outer decorative card border (0..frameMargin) so the flood fill enters the card stage cleanly
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (
        x < frameMargin ||
        x >= w - frameMargin ||
        y < frameMargin ||
        y >= h - frameMargin
      ) {
        enqueueSeed(x, y, true);
      }
    }
  }

  // Also seed just inside the frame margin where background sky/floor meets the frame
  const innerRing = frameMargin + 3;
  for (let x = innerRing; x < w - innerRing; x += 2) {
    enqueueSeed(x, innerRing, false);
    enqueueSeed(x, h - 1 - innerRing, false);
  }
  for (let y = innerRing; y < h - innerRing; y += 2) {
    enqueueSeed(innerRing, y, false);
    enqueueSeed(w - 1 - innerRing, y, false);
  }

  // 3. Breadth-First Flood Fill with neighbor gradient check
  while (qHead < qTail) {
    const curr = queue[qHead++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    const cIdx = curr * 4;
    const cr = data[cIdx];
    const cg = data[cIdx + 1];
    const cb = data[cIdx + 2];

    const tryNeighbor = (nx: number, ny: number) => {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
      const np = ny * w + nx;
      if (visited[np]) return;

      const nIdx = np * 4;
      const nr = data[nIdx];
      const ng = data[nIdx + 1];
      const nb = data[nIdx + 2];

      const sdr = nr - cr;
      const sdg = ng - cg;
      const sdb = nb - cb;
      const stepSq = sdr * sdr + sdg * sdg + sdb * sdb;

      if (
        stepSq <= neighborStepDistSq &&
        matchesBackgroundPalette(nr, ng, nb, nx, ny)
      ) {
        visited[np] = 1;
        removed[np] = 1;
        queue[qTail++] = np;
      }
    };

    tryNeighbor(cx - 1, cy);
    tryNeighbor(cx + 1, cy);
    tryNeighbor(cx, cy - 1);
    tryNeighbor(cx, cy + 1);
  }

  // 4. Apply transparency + 1-2px anti-aliased soft alpha feather on silhouette boundary
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (removed[p]) {
        data[idx + 3] = 0;
        continue;
      }

      // Count removed 8-neighbors to feather jagged boundary pixels smoothly
      let removedNeighbors = 0;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = y + oy;
        if (ny < 0 || ny >= h) continue;
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          const nx = x + ox;
          if (nx < 0 || nx >= w) continue;
          if (removed[ny * w + nx]) {
            removedNeighbors += 1;
          }
        }
      }

      if (removedNeighbors >= 5) {
        data[idx + 3] = Math.min(data[idx + 3], 95);
      } else if (removedNeighbors >= 3) {
        data[idx + 3] = Math.min(data[idx + 3], 165);
      } else if (removedNeighbors >= 1) {
        data[idx + 3] = Math.min(data[idx + 3], 222);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return { canvas, wasAlreadyTransparent: false };
}

export async function autoCutoutPartToPngBlobAndUrl(
  dataUrl: string,
  strength: 'balanced' | 'strong' = 'balanced'
): Promise<{
  blob: Blob;
  dataUrl: string;
  wasAlreadyTransparent: boolean;
}> {
  const { canvas, wasAlreadyTransparent } = await autoCutoutPartToCanvas(
    dataUrl,
    512,
    strength
  );
  const blob = await canvasToBlobAsync(canvas);
  const outUrl = canvas.toDataURL('image/png');
  canvas.width = 1;
  canvas.height = 1;
  return {
    blob,
    dataUrl: outUrl,
    wasAlreadyTransparent,
  };
}

/**
 * Computes tight non-transparent bounding box of a cutout canvas so each body part
 * (head, torso, arms, legs) scales & anchors snugly into its anatomical fusion zone!
 */
function getOpaqueBounds(canvas: HTMLCanvasElement): {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
} {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { sx: 0, sy: 0, sw: w, sh: h };

  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 32) {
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

  const pad = 6;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const ex = Math.min(w - 1, maxX + pad);
  const ey = Math.min(h - 1, maxY + pad);
  return {
    sx,
    sy,
    sw: Math.max(16, ex - sx + 1),
    sh: Math.max(16, ey - sy + 1),
  };
}

function drawLocalFusionBackdrop(
  ctx: CanvasRenderingContext2D,
  size: number,
  seedOffset = 0
): void {
  ctx.save();

  // Moody dark-fantasy ashen wasteland sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0, '#0b0806');
  skyGrad.addColorStop(0.45, '#1b140f');
  skyGrad.addColorStop(0.76, '#2b1f15');
  skyGrad.addColorStop(1, '#130e0a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Warm amber/ember rim-lighting aura behind fused chimera
  const glowShiftX = ((seedOffset % 5) - 2) * 8;
  const emberGlow = ctx.createRadialGradient(
    size * 0.5 + glowShiftX,
    size * 0.55,
    20,
    size * 0.5,
    size * 0.54,
    size * 0.54
  );
  emberGlow.addColorStop(0, 'rgba(245, 158, 11, 0.30)');
  emberGlow.addColorStop(0.52, 'rgba(180, 83, 9, 0.14)');
  emberGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = emberGlow;
  ctx.fillRect(0, 0, size, size);

  // Cracked basalt wasteland ground
  ctx.fillStyle = '#211811';
  ctx.beginPath();
  ctx.moveTo(0, 404);
  ctx.lineTo(108, 392);
  ctx.lineTo(230, 403);
  ctx.lineTo(352, 391);
  ctx.lineTo(size, 402);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#17100b';
  ctx.beginPath();
  ctx.moveTo(0, 446);
  ctx.lineTo(132, 436);
  ctx.lineTo(268, 449);
  ctx.lineTo(404, 435);
  ctx.lineTo(size, 445);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Glowing molten ground cracks
  const drawCrackLayer = (color: string, lineWidth: number, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(40, 486);
    ctx.lineTo(118, 456);
    ctx.lineTo(192, 470);
    ctx.lineTo(252, 444);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(170, 496);
    ctx.lineTo(240, 472);
    ctx.lineTo(318, 484);
    ctx.lineTo(388, 454);
    ctx.lineTo(470, 478);
    ctx.stroke();
    ctx.restore();
  };

  drawCrackLayer('#ea580c', 5.2, 0.7);
  drawCrackLayer('#fbbf24', 2.2, 0.9);

  // Ground shadow directly beneath creature feet
  const footShadow = ctx.createRadialGradient(256, 444, 14, 256, 444, 155);
  footShadow.addColorStop(0, 'rgba(6, 4, 3, 0.78)');
  footShadow.addColorStop(0.65, 'rgba(9, 6, 4, 0.36)');
  footShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = footShadow;
  ctx.beginPath();
  ctx.ellipse(256, 446, 152, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating ember sparks
  const sparks: Array<[number, number, number, string]> = [
    [54, 314, 2.5, '#fb923c'],
    [88, 206, 2.0, '#fde68a'],
    [134, 372, 2.2, '#f97316'],
    [398, 220, 2.4, '#fb923c'],
    [442, 332, 2.7, '#fbbf24'],
    [420, 146, 1.8, '#fde68a'],
    [74, 140, 1.7, '#fb923c'],
  ];
  for (let i = 0; i < sparks.length; i++) {
    const [sx, sy, sr, col] = sparks[i];
    const shift = ((seedOffset + i) % 3) * 4 - 4;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx + shift, sy - shift, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

const LOCAL_FUSION_ZONES: Record<
  BodyZoneId,
  { x: number; y: number; w: number; h: number }
> = {
  legs: { x: 130, y: 266, w: 252, h: 204 },
  torso: { x: 136, y: 136, w: 240, h: 196 },
  arms: { x: 42, y: 146, w: 428, h: 198 },
  head: { x: 168, y: 26, w: 176, h: 152 },
};

/**
 * 100% Offline Local HTML5 Canvas Chimera Fusion (0 live API calls):
 * Auto-freistells any opaque part backgrounds, crops tight bounds, layers
 * `legs -> torso -> arms -> head` with contact shadows & warm ember rim-glow,
 * and returns a 512x512 PNG Blob + DataURL ready for IndexedDB storage.
 */
export async function composeLocalChimeraFromLoadedParts(options: {
  partDataUrls: Record<BodyZoneId, string | null>;
  partLabels?: Record<BodyZoneId, string>;
  variationSeed?: number;
}): Promise<{ blob: Blob; dataUrl: string }> {
  const size = 512;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D-Canvas für lokale Offline-Fusion nicht verfügbar.');
  }

  drawLocalFusionBackdrop(ctx, size, options.variationSeed ?? 0);

  const drawOrder: BodyZoneId[] = ['legs', 'torso', 'arms', 'head'];

  for (const zone of drawOrder) {
    const url = options.partDataUrls[zone];
    const slot = LOCAL_FUSION_ZONES[zone];
    if (!url) {
      // Fallback silhouette glyph if a single slot image wasn't in the JSON
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 208, 150, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(slot.x + 20, slot.y + 16, slot.w - 40, slot.h - 32);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.75)';
      ctx.font = 'bold 13px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        options.partLabels?.[zone] ?? ZONE_SHORT_LABELS[zone],
        slot.x + slot.w / 2,
        slot.y + slot.h / 2
      );
      ctx.restore();
      continue;
    }

    const { canvas: cutoutCanvas } = await autoCutoutPartToCanvas(
      url,
      512,
      'balanced'
    );
    const bounds = getOpaqueBounds(cutoutCanvas);

    const scale = Math.min(slot.w / bounds.sw, slot.h / bounds.sh);
    const dw = Math.max(20, Math.round(bounds.sw * scale));
    const dh = Math.max(20, Math.round(bounds.sh * scale));
    const dx = Math.round(slot.x + (slot.w - dw) / 2);

    // Anchor head near bottom of head box (so neck meets torso), legs near top of leg box (so waist meets torso)
    let dy = Math.round(slot.y + (slot.h - dh) / 2);
    if (zone === 'head') {
      dy = Math.round(slot.y + slot.h - dh - 4);
    } else if (zone === 'legs') {
      dy = Math.round(slot.y + 4);
    }

    ctx.save();
    ctx.shadowColor = 'rgba(6, 4, 2, 0.72)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(
      cutoutCanvas,
      bounds.sx,
      bounds.sy,
      bounds.sw,
      bounds.sh,
      dx,
      dy,
      dw,
      dh
    );
    ctx.restore();

    cutoutCanvas.width = 1;
    cutoutCanvas.height = 1;
  }

  // Subtle dark outer vignette so card frame edges look rich & unified
  ctx.save();
  const vig = ctx.createRadialGradient(256, 256, 165, 256, 256, 368);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(5, 4, 3, 0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const blob = await canvasToBlobAsync(outCanvas);
  const dataUrl = outCanvas.toDataURL('image/png');
  outCanvas.width = 1;
  outCanvas.height = 1;
  return { blob, dataUrl };
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function imageUrlToUint8Array(src: string): Promise<Uint8Array> {
  if (src.startsWith('data:')) {
    return dataUrlToUint8Array(src);
  }
  const resp = await fetch(src);
  if (!resp.ok) {
    throw new Error(`Lokales Bild konnte nicht gelesen werden: ${src}`);
  }
  return new Uint8Array(await resp.arrayBuffer());
}

export interface ZipExportSummary {
  exportedPartPngCount: number;
  autoCutoutAppliedCount: number;
  exportedCreaturePngCount: number;
  zipFileName: string;
}

/**
 * Exports all loaded part images (up to 256) as individual PNG files (`parts/<partId>.png`)
 * plus a slim Base64-free `spielstand-daten.json` inside a single `.zip` via CDN JSZip!
 */
export async function exportPartsAndSlimJsonAsZip<TState extends object>(options: {
  slimSavePayload: TState;
  partEntries: Array<{ partId: string; dataUrl: string }>;
  creatureEntries?: Array<{ uid: string; dataUrl: string }>;
  autoCutoutOpaqueParts: boolean;
  onProgress?: (current: number, total: number, statusText: string) => void;
}): Promise<ZipExportSummary> {
  const JSZipCtor = await ensureJsZipFromCdn();
  const zip = new JSZipCtor();

  const partsFolder = zip.folder('parts') ?? zip;
  const creaturesFolder = zip.folder('creatures') ?? zip;

  // Order parts cleanly by the canonical 256-part catalog first, then any extra keys
  const entryMap = new Map<string, string>();
  for (const item of options.partEntries) {
    entryMap.set(item.partId, item.dataUrl);
  }

  const orderedParts: Array<{ partId: string; dataUrl: string }> = [];
  for (const catPart of BASE_PART_CATALOG) {
    const url = entryMap.get(catPart.partId);
    if (url) {
      orderedParts.push({ partId: catPart.partId, dataUrl: url });
      entryMap.delete(catPart.partId);
    }
  }
  for (const [extraId, url] of entryMap.entries()) {
    orderedParts.push({ partId: extraId, dataUrl: url });
  }

  const creatureList = options.creatureEntries ?? [];
  const totalSteps = orderedParts.length + creatureList.length + 1;
  let completed = 0;
  let autoCutoutAppliedCount = 0;

  const partFileManifest: Record<
    string,
    {
      file: string;
      partName: string;
      archetypeName: string;
      race: string;
      zone: BodyZoneId;
      stars: number;
    }
  > = {};

  for (let i = 0; i < orderedParts.length; i++) {
    const { partId, dataUrl } = orderedParts[i];
    const def = BASE_PARTS_BY_ID.get(partId);
    const filePath = `parts/${partId}.png`;

    options.onProgress?.(
      completed + 1,
      totalSteps,
      options.autoCutoutOpaqueParts
        ? `Freistellen & PNG verpacken (${i + 1}/${orderedParts.length}): ${def?.partName ?? partId}…`
        : `PNG verpacken (${i + 1}/${orderedParts.length}): ${def?.partName ?? partId}…`
    );

    if (options.autoCutoutOpaqueParts) {
      const cutout = await autoCutoutPartToPngBlobAndUrl(dataUrl, 'balanced');
      if (!cutout.wasAlreadyTransparent) {
        autoCutoutAppliedCount += 1;
      }
      partsFolder.file(`${partId}.png`, cutout.blob, {
        binary: true,
        compression: 'STORE',
      });
    } else {
      const bytes = await imageUrlToUint8Array(dataUrl);
      partsFolder.file(`${partId}.png`, bytes, {
        binary: true,
        compression: 'STORE',
      });
    }

    partFileManifest[partId] = {
      file: filePath,
      partName: def?.partName ?? partId,
      archetypeName: def?.archetypeName ?? 'Unbekannt',
      race: def?.race ?? 'Unbekannt',
      zone: def?.zone ?? (ALL_BODY_ZONES[0] as BodyZoneId),
      stars: def?.baseStars ?? 3,
    };

    completed += 1;
    if (i % 6 === 0) {
      await new Promise<void>((r) => window.setTimeout(r, 0));
    }
  }

  const creatureFileManifest: Record<string, string> = {};
  for (let c = 0; c < creatureList.length; c++) {
    const { uid, dataUrl } = creatureList[c];
    options.onProgress?.(
      completed + 1,
      totalSteps,
      `Kreatur-PNG verpacken (${c + 1}/${creatureList.length})…`
    );
    const bytes = await imageUrlToUint8Array(dataUrl);
    creaturesFolder.file(`${uid}.png`, bytes, {
      binary: true,
      compression: 'STORE',
    });
    creatureFileManifest[uid] = `creatures/${uid}.png`;
    completed += 1;
  }

  const slimJsonDocument = {
    schema: 'chimera_spielstand_slim_zip_v1',
    exportedAt: new Date().toISOString(),
    totalCatalogParts: BASE_PART_CATALOG.length,
    exportedPartPngCount: orderedParts.length,
    autoCutoutAppliedCount,
    state: options.slimSavePayload,
    partFiles: partFileManifest,
    creatureFiles: creatureFileManifest,
  };

  zip.file(
    'spielstand-daten.json',
    JSON.stringify(slimJsonDocument, null, 2)
  );

  options.onProgress?.(
    totalSteps,
    totalSteps,
    'Erzeuge ZIP-Archiv zum Download…'
  );

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 3 },
  });

  const zipFileName = `chimera-${orderedParts.length}-teile-paket.zip`;
  const downloadUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = zipFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);

  return {
    exportedPartPngCount: orderedParts.length,
    autoCutoutAppliedCount,
    exportedCreaturePngCount: creatureList.length,
    zipFileName,
  };
}
