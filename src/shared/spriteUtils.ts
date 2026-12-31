import {
  BASE_SPECIES,
  CreatureSpecimen,
  SPRITE_ASSETS,
} from './gameData';
import {
  getCachedChimeraImageUrl,
  getCachedCreatureImageUrl,
} from '../fusion/forgeArchiveStore';
import { buildChimeraComboKey } from '../fusion/partCatalog';

// Automatic HTML5-Canvas White Background Chroma-Keying, Ground-Shadow Eraser &
// Awakened 5-Layer Kreaturen-Schmiede Sprite Resolver (100% Local, 0 Runtime APIs)

const processedDataUrlCache = new Map<string, string>();
const processedCanvasCache = new Map<string, HTMLCanvasElement>();
const inflightPromises = new Map<string, Promise<HTMLCanvasElement>>();

function stripGroundShadow(imageData: ImageData): void {
  const { width: w, height: h, data } = imageData;
  const startY = Math.floor(h * 0.8);
  let lowestInkY = 0;

  for (let y = h - 1; y >= 0; y--) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const o = (row + x) * 4;
      if (data[o + 3] <= 32) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum < 72 || sat > 38) {
        lowestInkY = y;
        y = -1;
        break;
      }
    }
  }

  for (let y = startY; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const o = (row + x) * 4;
      const a = data[o + 3];
      if (a === 0) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      if (y > lowestInkY + 2 && sat < 34 && lum > 76) {
        data[o + 3] = 0;
      } else if (sat < 22 && lum >= 122 && lum <= 226 && a < 245) {
        data[o + 3] = 0;
      }
    }
  }
}

function removeWhiteBackgroundToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const maxDim = 540;
  const scale = Math.min(
    1,
    maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
  );
  const w = Math.max(1, Math.round((img.naturalWidth || 256) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 256) * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return workCanvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBgCandidate = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const a = data[o + 3];
    if (a < 16) return true;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    return minC >= 224 && sat <= 24;
  };

  const enqueue = (idx: number) => {
    if (visited[idx] === 0 && isBgCandidate(idx)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  for (let y = 2; y < h - 2; y += 2) {
    for (let x = 2; x < w - 2; x += 2) {
      const centerIdx = y * w + x;
      if (visited[centerIdx]) continue;
      let allPureWhite = true;
      for (let dy = -2; dy <= 2 && allPureWhite; dy += 2) {
        for (let dx = -2; dx <= 2; dx += 2) {
          const o = ((y + dy) * w + (x + dx)) * 4;
          if (data[o] < 248 || data[o + 1] < 248 || data[o + 2] < 248) {
            allPureWhite = false;
            break;
          }
        }
      }
      if (allPureWhite) {
        visited[centerIdx] = 1;
        queue[qTail++] = centerIdx;
      }
    }
  }

  while (qHead < qTail) {
    const curr = queue[qHead++];
    const cx = curr % w;
    const cy = (curr - cx) / w;

    if (cx > 0) enqueue(curr - 1);
    if (cx < w - 1) enqueue(curr + 1);
    if (cy > 0) enqueue(curr - w);
    if (cy < h - 1) enqueue(curr + w);
  }

  for (let i = 0; i < total; i++) {
    if (visited[i] === 1) {
      data[i * 4 + 3] = 0;
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (visited[idx] === 1) continue;

      let nearBg = false;
      for (let dy = -2; dy <= 2 && !nearBg; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          if (visited[ny * w + nx] === 1) {
            nearBg = true;
            break;
          }
        }
      }
      if (!nearBg) continue;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;

      if (minC >= 165) {
        if (sat > 22) {
          const colorAlpha = Math.min(
            1,
            ((255 - minC) * 1.65 + sat * 0.85) / 255
          );
          const safeA = Math.max(0.12, colorAlpha);
          const whitePart = 255 * (1 - safeA);
          data[o] = Math.max(
            0,
            Math.min(255, Math.round((r - whitePart) / safeA))
          );
          data[o + 1] = Math.max(
            0,
            Math.min(255, Math.round((g - whitePart) / safeA))
          );
          data[o + 2] = Math.max(
            0,
            Math.min(255, Math.round((b - whitePart) / safeA))
          );
          data[o + 3] = Math.round(colorAlpha * 255);
        } else {
          const lum = (r + g + b) / 3;
          const edgeAlpha = Math.max(0, Math.min(1, (242 - lum) / 78));
          data[o] = Math.round(r * 0.72);
          data[o + 1] = Math.round(g * 0.72);
          data[o + 2] = Math.round(b * 0.72);
          data[o + 3] = Math.round(edgeAlpha * 255);
        }
      }
    }
  }

  stripGroundShadow(imageData);
  ctx.putImageData(imageData, 0, 0);
  return trimTransparentBounds(workCanvas, data, w, h);
}

function trimTransparentBounds(
  sourceCanvas: HTMLCanvasElement,
  data: Uint8ClampedArray,
  w: number,
  h: number
): HTMLCanvasElement {
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return sourceCanvas;

  const pad = 10;
  const padBottom = 1;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(w - cropX, maxX - cropX + 1 + pad);
  const cropH = Math.min(h - cropY, maxY - cropY + 1 + padBottom);

  const trimmed = document.createElement('canvas');
  trimmed.width = cropW;
  trimmed.height = cropH;
  const tCtx = trimmed.getContext('2d');
  if (tCtx) {
    tCtx.drawImage(
      sourceCanvas,
      cropX,
      cropY,
      cropW,
      cropH,
      0,
      0,
      cropW,
      cropH
    );
  }
  return trimmed;
}

const rawSheetImageCache = new Map<string, Promise<HTMLImageElement>>();

// Hard engine-level block: never allow cell=2,1 (Crawling Undead Hand) of the Undead sheet
function sanitizeSpriteSource(rawSrc: string): string {
  if (
    rawSrc.includes('1797033494129_89fa6900.png') &&
    rawSrc.includes('cell=2,1')
  ) {
    return SPRITE_ASSETS.untot;
  }
  return rawSrc;
}

function loadRawHtmlImage(baseUrl: string): Promise<HTMLImageElement> {
  const cached = rawSheetImageCache.get(baseUrl);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      rawSheetImageCache.delete(baseUrl);
      reject(err);
    };
    img.src = baseUrl;
  });

  rawSheetImageCache.set(baseUrl, promise);
  return promise;
}

function parseGridCellSpec(
  src: string
): { baseUrl: string; col: number; row: number; cols: number; rows: number } | null {
  const hashIdx = src.indexOf('#cell=');
  if (hashIdx === -1) return null;
  const baseUrl = src.slice(0, hashIdx);
  const spec = src.slice(hashIdx + 6);
  const parts = spec.split(',').map((n) => Number.parseInt(n, 10));
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return null;
  }
  const cols = parts.length >= 4 && parts[2] > 0 ? parts[2] : 5;
  const rows = parts.length >= 4 && parts[3] > 0 ? parts[3] : 2;
  const col = Math.max(0, Math.min(cols - 1, parts[0]));
  const row = Math.max(0, Math.min(rows - 1, parts[1]));
  return { baseUrl, col, row, cols, rows };
}

function extractSheetCellToTransparentCanvas(
  sheetImg: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number
): HTMLCanvasElement {
  const sheetW = sheetImg.naturalWidth || 1000;
  const sheetH = sheetImg.naturalHeight || 500;
  const cellW = sheetW / cols;
  const cellH = sheetH / rows;

  const nomX0 = col * cellW;
  const nomY0 = row * cellH;
  const padX = cellW * 0.2;
  const padY = cellH * 0.06;

  const sx0 = Math.max(0, Math.floor(nomX0 - padX));
  const sy0 = Math.max(0, Math.floor(nomY0 - padY));
  const sx1 = Math.min(sheetW, Math.ceil(nomX0 + cellW + padX));
  const sy1 = Math.min(sheetH, Math.ceil(nomY0 + cellH + padY));
  const sw = Math.max(1, sx1 - sx0);
  const sh = Math.max(1, sy1 - sy0);

  const border = 6;
  const scale = Math.min(1, 480 / Math.max(sw, sh));
  const innerW = Math.max(1, Math.round(sw * scale));
  const innerH = Math.max(1, Math.round(sh * scale));
  const cw = innerW + border * 2;
  const ch = innerH + border * 2;

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cw;
  cropCanvas.height = ch;
  const cCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
  if (!cCtx) return cropCanvas;

  cCtx.fillStyle = '#ffffff';
  cCtx.fillRect(0, 0, cw, ch);
  cCtx.drawImage(sheetImg, sx0, sy0, sw, sh, border, border, innerW, innerH);

  const imgData = cCtx.getImageData(0, 0, cw, ch);
  const data = imgData.data;
  const total = cw * ch;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBg = (idx: number): boolean => {
    const o = idx * 4;
    if (data[o + 3] < 16) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC >= 224 && maxC - minC <= 24;
  };

  const enqueueBg = (idx: number) => {
    if (visited[idx] === 0 && isBg(idx)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < cw; x++) {
    enqueueBg(x);
    enqueueBg((ch - 1) * cw + x);
  }
  for (let y = 0; y < ch; y++) {
    enqueueBg(y * cw);
    enqueueBg(y * cw + (cw - 1));
  }
  for (let y = 2; y < ch - 2; y += 2) {
    for (let x = 2; x < cw - 2; x += 2) {
      const idx = y * cw + x;
      if (visited[idx]) continue;
      const o = idx * 4;
      if (data[o] >= 249 && data[o + 1] >= 249 && data[o + 2] >= 249) {
        visited[idx] = 1;
        queue[qTail++] = idx;
      }
    }
  }

  while (qHead < qTail) {
    const curr = queue[qHead++];
    const cx = curr % cw;
    const cy = (curr - cx) / cw;
    if (cx > 0) enqueueBg(curr - 1);
    if (cx < cw - 1) enqueueBg(curr + 1);
    if (cy > 0) enqueueBg(curr - cw);
    if (cy < ch - 1) enqueueBg(curr + cw);
  }

  for (let i = 0; i < total; i++) {
    if (visited[i] === 1) data[i * 4 + 3] = 0;
  }

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = y * cw + x;
      if (visited[idx] === 1) continue;
      let nearBg = false;
      for (let dy = -2; dy <= 2 && !nearBg; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= ch) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= cw) continue;
          if (visited[ny * cw + nx] === 1) {
            nearBg = true;
            break;
          }
        }
      }
      if (!nearBg) continue;
      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      if (minC >= 165) {
        if (sat > 22) {
          const colorAlpha = Math.min(
            1,
            ((255 - minC) * 1.65 + sat * 0.85) / 255
          );
          const safeA = Math.max(0.12, colorAlpha);
          const whitePart = 255 * (1 - safeA);
          data[o] = Math.max(
            0,
            Math.min(255, Math.round((r - whitePart) / safeA))
          );
          data[o + 1] = Math.max(
            0,
            Math.min(255, Math.round((g - whitePart) / safeA))
          );
          data[o + 2] = Math.max(
            0,
            Math.min(255, Math.round((b - whitePart) / safeA))
          );
          data[o + 3] = Math.round(colorAlpha * 255);
        } else {
          const lum = (r + g + b) / 3;
          const edgeAlpha = Math.max(0, Math.min(1, (242 - lum) / 78));
          data[o] = Math.round(r * 0.72);
          data[o + 1] = Math.round(g * 0.72);
          data[o + 2] = Math.round(b * 0.72);
          data[o + 3] = Math.round(edgeAlpha * 255);
        }
      }
    }
  }

  const coreX0 = border + (nomX0 - sx0) * scale;
  const coreY0 = border + (nomY0 - sy0) * scale;
  const coreW = cellW * scale;
  const coreH = cellH * scale;
  const coreCenterX = coreX0 + coreW * 0.5;
  const coreCenterY = coreY0 + coreH * 0.5;

  const compId = new Int32Array(total);
  let nextId = 0;
  interface CompStats {
    count: number;
    sumX: number;
    sumY: number;
    touchesCutEdge: boolean;
    coreHits: number;
  }
  const stats: CompStats[] = [];

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] <= 18 || compId[i] !== 0) continue;
    nextId += 1;
    const cid = nextId;
    let qh = 0;
    let qt = 0;
    compId[i] = cid;
    queue[qt++] = i;

    let count = 0;
    let sumX = 0;
    let sumY = 0;
    let touchesCutEdge = false;
    let coreHits = 0;

    while (qh < qt) {
      const curr = queue[qh++];
      const x = curr % cw;
      const y = (curr - x) / cw;
      count += 1;
      sumX += x;
      sumY += y;

      if (
        (sx0 > 0 && x <= border + 2) ||
        (sx1 < sheetW && x >= cw - border - 3) ||
        (sy0 > 0 && y <= border + 2) ||
        (sy1 < sheetH && y >= ch - border - 3)
      ) {
        touchesCutEdge = true;
      }

      if (
        x >= coreX0 + coreW * 0.14 &&
        x <= coreX0 + coreW * 0.86 &&
        y >= coreY0 + coreH * 0.12 &&
        y <= coreY0 + coreH * 0.88
      ) {
        coreHits += 1;
      }

      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= ch) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= cw) continue;
          const nIdx = ny * cw + nx;
          if (compId[nIdx] === 0 && data[nIdx * 4 + 3] > 18) {
            compId[nIdx] = cid;
            queue[qt++] = nIdx;
          }
        }
      }
    }

    stats[cid] = { count, sumX, sumY, touchesCutEdge, coreHits };
  }

  let mainCid = 0;
  let bestScore = -1;
  for (let cid = 1; cid <= nextId; cid++) {
    const st = stats[cid];
    if (!st || st.coreHits < 25) continue;
    const cx = st.sumX / st.count;
    const cy = st.sumY / st.count;
    const distNorm =
      Math.hypot(cx - coreCenterX, cy - coreCenterY) /
      Math.max(1, Math.hypot(coreW, coreH));
    const score = st.coreHits * (1.25 - Math.min(0.85, distNorm));
    if (score > bestScore) {
      bestScore = score;
      mainCid = cid;
    }
  }

  if (mainCid > 0) {
    const keepComp = new Uint8Array(nextId + 1);
    keepComp[mainCid] = 1;

    for (let cid = 1; cid <= nextId; cid++) {
      if (cid === mainCid) continue;
      const st = stats[cid];
      if (!st || st.touchesCutEdge) continue;
      const cx = st.sumX / st.count;
      const cy = st.sumY / st.count;
      if (
        cx >= coreX0 + coreW * 0.06 &&
        cx <= coreX0 + coreW * 0.94 &&
        cy >= coreY0 + coreH * 0.04 &&
        cy <= coreY0 + coreH * 0.96
      ) {
        keepComp[cid] = 1;
      }
    }

    for (let i = 0; i < total; i++) {
      const cid = compId[i];
      if (cid > 0 && keepComp[cid] === 0) {
        data[i * 4 + 3] = 0;
      }
    }
  }

  stripGroundShadow(imgData);
  cCtx.putImageData(imgData, 0, 0);
  return trimTransparentBounds(cropCanvas, data, cw, ch);
}

export function loadTransparentSpriteCanvas(
  rawSrc: string
): Promise<HTMLCanvasElement> {
  const src = sanitizeSpriteSource(rawSrc);
  const cached = processedCanvasCache.get(src);
  if (cached) return Promise.resolve(cached);

  const inflight = inflightPromises.get(src);
  if (inflight) return inflight;

  const cellSpec = parseGridCellSpec(src);
  const promise = cellSpec
    ? loadRawHtmlImage(cellSpec.baseUrl)
        .then((sheetImg) => {
          const resultCanvas = extractSheetCellToTransparentCanvas(
            sheetImg,
            cellSpec.col,
            cellSpec.row,
            cellSpec.cols,
            cellSpec.rows
          );
          processedCanvasCache.set(src, resultCanvas);
          processedDataUrlCache.set(src, resultCanvas.toDataURL('image/png'));
          inflightPromises.delete(src);
          return resultCanvas;
        })
        .catch((err) => {
          inflightPromises.delete(src);
          throw err;
        })
    : new Promise<HTMLCanvasElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const resultCanvas = src.startsWith('data:image/png')
              ? copyImageToTrimmedCanvas(img)
              : removeWhiteBackgroundToCanvas(img);
            processedCanvasCache.set(src, resultCanvas);
            processedDataUrlCache.set(src, resultCanvas.toDataURL('image/png'));
            inflightPromises.delete(src);
            resolve(resultCanvas);
          } catch (err) {
            inflightPromises.delete(src);
            reject(err);
          }
        };
        img.onerror = (err) => {
          inflightPromises.delete(src);
          reject(err);
        };
        img.src = src;
      });

  inflightPromises.set(src, promise);
  return promise;
}

function copyImageToTrimmedCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || 420;
  c.height = img.naturalHeight || 420;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  return trimTransparentBounds(c, imgData.data, c.width, c.height);
}

export async function loadTransparentSpriteUrl(rawSrc: string): Promise<string> {
  const src = sanitizeSpriteSource(rawSrc);
  const cachedUrl = processedDataUrlCache.get(src);
  if (cachedUrl) return cachedUrl;
  const canvas = await loadTransparentSpriteCanvas(src);
  const url = processedDataUrlCache.get(src) ?? canvas.toDataURL('image/png');
  processedDataUrlCache.set(src, url);
  return url;
}

// Resolves display sprite for any CreatureSpecimen:
// - Player creatures ALWAYS resolve from IndexedDB AI caches (ZERO silent fallback to static monster placeholders!)
// - NPC tower enemies (`enemy_*`, `isBoss`) and `codex_*` species reference entries resolve their clean cutout sprites
export async function resolveSpecimenSpriteUrl(
  specimen: CreatureSpecimen
): Promise<string> {
  if (specimen.imageUrl && specimen.imageUrl.startsWith('data:image/')) {
    return specimen.imageUrl;
  }

  const cachedByUid = getCachedCreatureImageUrl(specimen.uid);
  if (cachedByUid) {
    return cachedByUid;
  }

  if (specimen.forgedPartIds) {
    const comboKey = buildChimeraComboKey(specimen.forgedPartIds);
    const cachedByCombo = getCachedChimeraImageUrl(comboKey);
    if (cachedByCombo) {
      return cachedByCombo;
    }
  }

  const isNpcOrCodex =
    specimen.uid.startsWith('enemy_') ||
    specimen.uid.startsWith('codex_') ||
    Boolean(specimen.isBoss);

  if (!isNpcOrCodex) {
    throw new Error(
      `Kein gespeichertes KI-Artwork für „${specimen.name}“ im IndexedDB-Archiv gefunden.`
    );
  }

  const npcSrc =
    specimen.imageUrl ||
    BASE_SPECIES[specimen.speciesKey]?.imageUrl ||
    SPRITE_ASSETS.mechanisch;
  return loadTransparentSpriteUrl(npcSrc);
}
