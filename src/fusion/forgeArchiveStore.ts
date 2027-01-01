import {
  ALL_RACES,
  createInitialGameSave,
  CreatureSpecimen,
  GameSaveData,
  normalizeLegacyRace,
  RaceId,
} from '../shared/gameData';
import {
  ACTIVE_HERO_RACES,
  ALL_BODY_ZONES,
  BASE_PART_CATALOG,
  BASE_PARTS_BY_ID,
  BasePartDefinition,
  BodyZoneId,
  buildChimeraComboKey,
  computePromotedStars,
  getPartIdsForCharacter,
  getUrCharactersByRace,
  MAX_PART_LEVEL,
  OwnedPartEntry,
  OwnedPartsMap,
  remapLegacyChimeraComboKey,
  remapLegacyPartId,
  UR_CHARACTERS_BY_ID,
} from './partCatalog';
import {
  getBundledCreatureAssetUrl,
  getBundledPartAssetUrl,
  getBundledPartThumbnailUrl,
  isBundledMasterRigV2PartAvailable,
  loadBundledSpielstandData,
  PART_SPRITE_ASSET_VERSION,
} from './gameAssetsLoader';
import { composeLocalChimeraPng } from './localFusionRenderer';

const ARCHIVE_DB_NAME = 'SchmiedeArchiveDB';
const ARCHIVE_DB_VERSION = 1;

const STORE_GAME_STATE = 'game_state';
const STORE_PART_IMAGES = 'part_images';
const STORE_CHIMERA_IMAGES = 'chimera_images';
const STORE_CREATURE_IMAGES = 'creature_images';
const PRIMARY_SAVE_KEY = 'primary_save';

export interface FullArchiveState {
  version: 1;
  gameSave: GameSaveData;
  ownedParts: OwnedPartsMap;
  wishlistPartIds: string[];
  equippedByZone: Record<BodyZoneId, string | null>;
  selectedFactionRace: RaceId;
  updatedAt: number;
}

export interface PulledPartRevealCard {
  pullIndex: number;
  partId: string;
  partName: string;
  archetypeName: string;
  race: RaceId;
  zone: BodyZoneId;
  stars: 3 | 4 | 5;
  previousStars: 3 | 4 | 5;
  starPromoted: boolean;
  level: number;
  isNew: boolean;
  wasCachedBeforePull: boolean;
  wishlisted: boolean;
  imageUrl: string;
}

export interface RaceCacheProgress {
  race: RaceId;
  cachedCharacters: number;
  totalCharacters: number;
  cachedParts: number;
  totalParts: number;
  missingCharacterIds: string[];
}

export interface CharacterCachedPartsStatus {
  partIds: Record<BodyZoneId, string>;
  urls: Record<BodyZoneId, string | null>;
  cachedCount: number;
  allCached: boolean;
}

interface BackupJsonSchema {
  schema: 'aschenwald_schmiede_archive_v1' | 'chimera_spielstand_v1';
  exportedAt: string;
  state: FullArchiveState;
  partImages: Record<string, string>; // partId -> data:image/png;base64,...
  chimeraImages: Record<string, string>; // `${kopfId}_${rumpfId}_${armeId}_${beineId}` -> dataUrl
  creatureImages: Record<string, string>; // specimen.uid -> dataUrl
}

// Fast synchronous RAM mirrors populated during startup hydration (bundled public/assets/parts/*.webp)
const partImageRamCache = new Map<string, string>();
const chimeraImageRamCache = new Map<string, string>();
const creatureImageRamCache = new Map<string, string>();

function seedBundledPartUrlsIntoRamCache(): void {
  for (const part of BASE_PART_CATALOG) {
    partImageRamCache.set(part.partId, getBundledPartAssetUrl(part.partId));
  }
}

export function getCachedPartImageUrl(partId: string): string | null {
  const canonical = remapLegacyPartId(partId);
  if (BASE_PARTS_BY_ID.has(canonical) && isBundledMasterRigV2PartAvailable(canonical)) {
    const url = getBundledPartAssetUrl(canonical);
    partImageRamCache.set(canonical, url);
    return url;
  }
  const existing =
    partImageRamCache.get(canonical) ?? partImageRamCache.get(partId);
  if (existing) return existing;
  if (BASE_PARTS_BY_ID.has(canonical)) {
    const url = getBundledPartAssetUrl(canonical);
    partImageRamCache.set(canonical, url);
    return url;
  }
  return null;
}

/**
 * Returns the lightweight 160x160 WebP thumbnail URL (`_thumb.webp`) for mobile card grids,
 * slot buttons, pull reveal cards, and wishlist tiles.
 */
export function getCachedPartThumbnailUrl(partId: string): string | null {
  const canonical = remapLegacyPartId(partId);
  if (BASE_PARTS_BY_ID.has(canonical) && isBundledMasterRigV2PartAvailable(canonical)) {
    return getBundledPartThumbnailUrl(canonical);
  }
  return getCachedPartImageUrl(canonical);
}

export function getCachedPartCount(): {
  cachedCount: number;
  totalCatalogCount: number;
} {
  seedBundledPartUrlsIntoRamCache();
  let count = 0;
  for (const part of BASE_PART_CATALOG) {
    if (partImageRamCache.has(part.partId)) {
      count += 1;
    }
  }
  return {
    cachedCount: count,
    totalCatalogCount: BASE_PART_CATALOG.length,
  };
}

export function getCharacterCachedParts(
  archetypeId: string
): CharacterCachedPartsStatus | null {
  const partIds = getPartIdsForCharacter(archetypeId);
  if (!partIds) return null;

  const urls: Record<BodyZoneId, string | null> = {
    head: getCachedPartImageUrl(partIds.head),
    torso: getCachedPartImageUrl(partIds.torso),
    arms: getCachedPartImageUrl(partIds.arms),
    legs: getCachedPartImageUrl(partIds.legs),
  };

  let cachedCount = 0;
  for (const z of ALL_BODY_ZONES) {
    if (urls[z]) cachedCount += 1;
  }

  return {
    partIds,
    urls,
    cachedCount,
    allCached: cachedCount === 4,
  };
}

export function getRaceCacheProgress(race: RaceId): RaceCacheProgress {
  const chars = getUrCharactersByRace(race);
  let cachedCharacters = 0;
  let cachedParts = 0;
  const missingCharacterIds: string[] = [];

  for (const arch of chars) {
    const status = getCharacterCachedParts(arch.archetypeId);
    if (!status) continue;
    cachedParts += status.cachedCount;
    if (status.allCached) {
      cachedCharacters += 1;
    } else {
      missingCharacterIds.push(arch.archetypeId);
    }
  }

  return {
    race,
    cachedCharacters,
    totalCharacters: chars.length,
    cachedParts,
    totalParts: chars.length * 4,
    missingCharacterIds,
  };
}

export function getAllRacesCacheProgress(): RaceCacheProgress[] {
  return ACTIVE_HERO_RACES.map((race) => getRaceCacheProgress(race));
}

export function getCachedChimeraImageUrl(comboKey: string): string | null {
  const canonical = remapLegacyChimeraComboKey(comboKey);
  return (
    chimeraImageRamCache.get(canonical) ??
    chimeraImageRamCache.get(comboKey) ??
    null
  );
}

export function getCachedCreatureImageUrl(uid: string): string | null {
  return creatureImageRamCache.get(uid) ?? getBundledCreatureAssetUrl(uid);
}

/**
 * Local 2D Canvas Fusion is permanently active (0 external API calls).
 */
export function isLocalOfflineFusionActive(): boolean {
  return true;
}

export function getAllLoadedPartImageEntries(): Array<{
  partId: string;
  dataUrl: string;
}> {
  seedBundledPartUrlsIntoRamCache();
  const seen = new Set<string>();
  const ordered: Array<{ partId: string; dataUrl: string }> = [];

  for (const part of BASE_PART_CATALOG) {
    const url = getCachedPartImageUrl(part.partId);
    if (url) {
      ordered.push({ partId: part.partId, dataUrl: url });
      seen.add(part.partId);
    }
  }

  for (const [key, url] of partImageRamCache.entries()) {
    const canonical = remapLegacyPartId(key);
    if (!seen.has(canonical)) {
      ordered.push({ partId: canonical, dataUrl: url });
      seen.add(canonical);
    }
  }

  return ordered;
}

export function getAllLoadedCreatureImageEntries(): Array<{
  uid: string;
  dataUrl: string;
}> {
  const out: Array<{ uid: string; dataUrl: string }> = [];
  for (const [uid, dataUrl] of creatureImageRamCache.entries()) {
    out.push({ uid, dataUrl });
  }
  return out;
}

export function buildSlimArchiveStateForZipExport(
  currentState: FullArchiveState
): FullArchiveState {
  return {
    ...currentState,
    gameSave: {
      ...currentState.gameSave,
      roster: currentState.gameSave.roster.map((m) => ({
        ...m,
        hp: m.maxHp,
        imageUrl: '',
      })),
    },
  };
}

function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function openArchiveDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB ist in diesem Browser nicht verfügbar.'));
      return;
    }

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(
          new Error('Zeitüberschreitung beim Öffnen von SchmiedeArchiveDB.')
        );
      }
    }, 3500);

    const req = window.indexedDB.open(ARCHIVE_DB_NAME, ARCHIVE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GAME_STATE)) {
        db.createObjectStore(STORE_GAME_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_PART_IMAGES)) {
        db.createObjectStore(STORE_PART_IMAGES);
      }
      if (!db.objectStoreNames.contains(STORE_CHIMERA_IMAGES)) {
        db.createObjectStore(STORE_CHIMERA_IMAGES);
      }
      if (!db.objectStoreNames.contains(STORE_CREATURE_IMAGES)) {
        db.createObjectStore(STORE_CREATURE_IMAGES);
      }
    };
    req.onblocked = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeoutId);
        reject(
          new Error('SchmiedeArchiveDB-Upgrade durch anderen Tab blockiert.')
        );
      }
    };
    req.onsuccess = () => {
      if (settled) {
        req.result.close();
        return;
      }
      settled = true;
      window.clearTimeout(timeoutId);
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeoutId);
        reject(
          req.error ?? new Error('SchmiedeArchiveDB konnte nicht geöffnet werden.')
        );
      }
    };
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('FileReader lieferte kein Ergebnis.'));
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('FileReader-Fehler'));
    reader.readAsDataURL(blob);
  });
}

function normalizeImageDataUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  // Support raw base64 PNG/JPEG/WEBP strings if a savegame omitted the data URI header
  if (trimmed.length > 64 && /^[A-Za-z0-9+/=\r\n]+$/.test(trimmed.slice(0, 120))) {
    const clean = trimmed.replace(/[\r\n\s]+/g, '');
    const mime = clean.startsWith('/9j/')
      ? 'image/jpeg'
      : clean.startsWith('UklGR')
        ? 'image/webp'
        : 'image/png';
    return `data:${mime};base64,${clean}`;
  }
  return null;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const normalized = normalizeImageDataUrl(dataUrl);
  if (!normalized) {
    throw new Error('Ungültiges Bild-Datenformat im Backup.');
  }
  const semiIdx = normalized.indexOf(';base64,');
  if (semiIdx < 5) {
    throw new Error('Ungültiges Base64-Bild-Datenformat im Backup.');
  }
  const mimeType = normalized.slice(5, semiIdx);
  const b64 = normalized.slice(semiIdx + 8);
  const binStr = window.atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function readAllBlobEntriesFromStore(
  db: IDBDatabase,
  storeName: string
): Promise<Array<{ key: string; blob: Blob }>> {
  return new Promise((resolve) => {
    if (!db.objectStoreNames.contains(storeName)) {
      resolve([]);
      return;
    }
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const out: Array<{ key: string; blob: Blob }> = [];
    const cursorReq = store.openCursor();
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (!cursor) {
        resolve(out);
        return;
      }
      const key = String(cursor.key);
      const val = cursor.value;
      if (val instanceof Blob) {
        out.push({ key, blob: val });
      } else if (
        val &&
        typeof val === 'object' &&
        (val as { blob?: unknown }).blob instanceof Blob
      ) {
        out.push({ key, blob: (val as { blob: Blob }).blob });
      }
      cursor.continue();
    };
    cursorReq.onerror = () => resolve(out);
  });
}

async function putBlobInArchiveStore(
  storeName: string,
  key: string,
  blob: Blob
): Promise<void> {
  const db = await openArchiveDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error(`Speichern in ${storeName} fehlgeschlagen.`));
    };
  });
}

export function createCleanFreshArchiveState(
  startingScrolls = 15
): FullArchiveState {
  const base = createInitialGameSave();
  return {
    version: 1,
    gameSave: {
      ...base,
      roster: [],
      teamUids: [],
      ashScrolls: startingScrolls,
      astralScrolls: 0,
      essence: 1500,
      totalPulls: 0,
      totalFusions: 0,
      totalVictories: 0,
      claimedChronicleIds: [],
    },
    ownedParts: {},
    wishlistPartIds: [],
    equippedByZone: {
      head: null,
      torso: null,
      arms: null,
      legs: null,
    },
    selectedFactionRace: RaceId.Natuerlich,
    updatedAt: Date.now(),
  };
}

function normalizeActiveFactionRace(rawRace: unknown): RaceId {
  const clean = normalizeLegacyRace(rawRace as RaceId);
  return ACTIVE_HERO_RACES.includes(clean)
    ? clean
    : (ACTIVE_HERO_RACES[0] ?? RaceId.Natuerlich);
}

function normalizeOwnedPartsMap(rawOwned: OwnedPartsMap | undefined): OwnedPartsMap {
  const normalized: OwnedPartsMap = {};
  if (!rawOwned || typeof rawOwned !== 'object') return normalized;

  for (const [rawKey, entry] of Object.entries(rawOwned)) {
    if (!entry || typeof entry !== 'object') continue;
    const canonicalId = remapLegacyPartId(entry.partId || rawKey);
    const def = BASE_PARTS_BY_ID.get(canonicalId);
    // Strip deleted legacy/generic part IDs so old smartphone saves never retain invalid parts!
    if (!def) continue;
    const baseStars = def.baseStars;
    const prev = normalized[canonicalId];

    if (!prev) {
      const level = clamp(Math.floor(entry.level ?? 0), 0, MAX_PART_LEVEL);
      const stars = Math.max(
        entry.stars ?? baseStars,
        computePromotedStars(baseStars, level)
      ) as 3 | 4 | 5;
      normalized[canonicalId] = {
        partId: canonicalId,
        unlocked: Boolean(entry.unlocked),
        copies: Math.max(1, Math.floor(entry.copies ?? 1)),
        stars,
        level,
        isAiGenerated: entry.isAiGenerated ?? true,
        updatedAt: entry.updatedAt ?? Date.now(),
      };
    } else {
      const mergedCopies = prev.copies + Math.max(1, Math.floor(entry.copies ?? 1));
      const mergedLevel = clamp(
        Math.max(prev.level, entry.level ?? 0) + (entry.unlocked && prev.unlocked ? 1 : 0),
        0,
        MAX_PART_LEVEL
      );
      const mergedStars = Math.max(
        prev.stars,
        entry.stars ?? baseStars,
        computePromotedStars(baseStars, mergedLevel)
      ) as 3 | 4 | 5;
      normalized[canonicalId] = {
        partId: canonicalId,
        unlocked: prev.unlocked || Boolean(entry.unlocked),
        copies: mergedCopies,
        stars: mergedStars,
        level: mergedLevel,
        isAiGenerated: prev.isAiGenerated || Boolean(entry.isAiGenerated),
        updatedAt: Math.max(prev.updatedAt, entry.updatedAt ?? 0),
      };
    }
  }

  return normalized;
}

function normalizeFactionStages(
  rawStages: Partial<Record<string, number>> | undefined
): Record<RaceId, number> {
  const base = createInitialGameSave().factionStages;
  const out: Record<RaceId, number> = { ...base };
  if (!rawStages || typeof rawStages !== 'object') return out;

  for (const [rawRace, stage] of Object.entries(rawStages)) {
    if (typeof stage !== 'number' || Number.isNaN(stage)) continue;
    const mapped = normalizeLegacyRace(rawRace);
    out[mapped] = Math.max(out[mapped] ?? 1, Math.max(1, Math.floor(stage)));
  }
  return out;
}

export async function persistArchiveStateToIndexedDB(
  state: FullArchiveState
): Promise<void> {
  for (const mon of state.gameSave.roster) {
    if (
      mon.imageUrl &&
      mon.imageUrl.startsWith('data:image/') &&
      !creatureImageRamCache.has(mon.uid)
    ) {
      try {
        const blob = dataUrlToBlob(mon.imageUrl);
        creatureImageRamCache.set(mon.uid, mon.imageUrl);
        await putBlobInArchiveStore(STORE_CREATURE_IMAGES, mon.uid, blob);
      } catch {
        // Ignore malformed runtime string
      }
    }
  }

  const sanitizedRoster: CreatureSpecimen[] = state.gameSave.roster.map((m) => ({
    ...m,
    primaryRace: normalizeLegacyRace(m.primaryRace),
    secondaryRace: m.secondaryRace
      ? normalizeLegacyRace(m.secondaryRace)
      : undefined,
    hp: m.maxHp,
    imageUrl: '',
  }));

  const recordToStore: FullArchiveState = {
    ...state,
    gameSave: {
      ...state.gameSave,
      factionStages: normalizeFactionStages(state.gameSave.factionStages),
      roster: sanitizedRoster,
    },
    selectedFactionRace: normalizeActiveFactionRace(state.selectedFactionRace),
    updatedAt: Date.now(),
  };

  const db = await openArchiveDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_GAME_STATE, 'readwrite');
    tx.objectStore(STORE_GAME_STATE).put(recordToStore, PRIMARY_SAVE_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(
        tx.error ??
          new Error('Spielstand konnte nicht in IndexedDB gespeichert werden.')
      );
    };
  });
}

/**
 * Attempt one-time migration of any genuinely AI-forged creatures from the previous `MonsterAtlasDB`
 * when `SchmiedeArchiveDB` has no `primary_save` yet, discarding old static dummy starters.
 */
async function tryMigrateLegacyAiCreaturesOnce(): Promise<FullArchiveState | null> {
  if (typeof window === 'undefined') return null;
  try {
    const rawLegacy = window.localStorage.getItem('aschenwald_gacha_rpg_v2');
    if (!rawLegacy) return null;
    const parsed = JSON.parse(rawLegacy) as Partial<GameSaveData>;
    if (!parsed || !Array.isArray(parsed.roster)) return null;

    const legacyBlobs = await new Promise<Map<string, Blob>>((resolve) => {
      const map = new Map<string, Blob>();
      const req = window.indexedDB.open('MonsterAtlasDB');
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('awakened')) {
          db.close();
          resolve(map);
          return;
        }
        const tx = db.transaction('awakened', 'readonly');
        const curReq = tx.objectStore('awakened').openCursor();
        curReq.onsuccess = () => {
          const cur = curReq.result;
          if (!cur) {
            db.close();
            resolve(map);
            return;
          }
          if (cur.value instanceof Blob) {
            map.set(String(cur.key), cur.value);
          }
          cur.continue();
        };
        curReq.onerror = () => {
          db.close();
          resolve(map);
        };
      };
      req.onerror = () => resolve(map);
    });

    const migratedRoster: CreatureSpecimen[] = [];
    for (const mon of parsed.roster) {
      if (!mon || typeof mon.uid !== 'string') continue;
      const blob = legacyBlobs.get(mon.uid);
      if (mon.isAiForged && blob) {
        const dataUrl = await blobToDataUrl(blob);
        creatureImageRamCache.set(mon.uid, dataUrl);
        await putBlobInArchiveStore(STORE_CREATURE_IMAGES, mon.uid, blob);
        migratedRoster.push({
          ...mon,
          primaryRace: normalizeLegacyRace(mon.primaryRace),
          secondaryRace: mon.secondaryRace
            ? normalizeLegacyRace(mon.secondaryRace)
            : undefined,
          isAiForged: true,
          aiModel: mon.aiModel || 'local-2d-layer-fusion',
          imageUrl: dataUrl,
        });
      }
    }

    const fresh = createCleanFreshArchiveState(
      Math.max(
        15,
        typeof parsed.ashScrolls === 'number'
          ? Math.floor(parsed.ashScrolls)
          : 15
      )
    );
    const validUids = new Set(migratedRoster.map((m) => m.uid));
    const migratedTeam = (parsed.teamUids ?? []).filter((id) =>
      validUids.has(id)
    );

    return {
      ...fresh,
      gameSave: {
        ...fresh.gameSave,
        roster: migratedRoster,
        teamUids:
          migratedTeam.length > 0
            ? migratedTeam.slice(0, 3)
            : migratedRoster.slice(0, 3).map((m) => m.uid),
        essence:
          typeof parsed.essence === 'number'
            ? Math.max(0, Math.floor(parsed.essence))
            : 1500,
        relayMaxStage:
          typeof parsed.relayMaxStage === 'number'
            ? Math.max(1, parsed.relayMaxStage)
            : 1,
        factionStages: normalizeFactionStages(
          parsed.factionStages as Partial<Record<string, number>> | undefined
        ),
        trainerClass: parsed.trainerClass ?? fresh.gameSave.trainerClass,
        trainerTalents: {
          ...fresh.gameSave.trainerTalents,
          ...(parsed.trainerTalents ?? {}),
        },
      },
    };
  } catch {
    return null;
  }
}

/**
 * Startup Auto-Hydration (100% Lokal, 0 Live-API-Calls):
 * 1. Lädt parallel `public/assets/spielstand-daten.json` sowie `SchmiedeArchiveDB`.
 * 2. Bindet alle 256 transparenten PNGs aus `public/assets/parts/` & 23 Kreaturen aus
 *    `public/assets/creatures/` sofort in den RAM-Cache ein.
 * 3. Stellt gespeicherten IndexedDB-Stand wieder her oder initialisiert beim Erststart
 *    direkt aus `public/assets/spielstand-daten.json`.
 */
export async function hydrateArchiveOnStartup(): Promise<FullArchiveState> {
  const [bundledDoc, db] = await Promise.all([
    loadBundledSpielstandData(),
    openArchiveDB(),
  ]);

  // One-time non-destructive sprite cache invalidation when bundled part cutouts upgrade (e.g. IS-Net v2),
  // so stale pre-cutout IndexedDB blobs never shadow crisp `public/assets/parts/*.png` files.
  // Player savegame (`STORE_GAME_STATE`: roster, unlocked parts, scrolls, wishlist) stays 100% untouched!
  const SPRITE_VER_STORAGE_KEY = 'aschenwald_part_sprite_version';
  let spriteCacheUpgraded = false;
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(SPRITE_VER_STORAGE_KEY) !==
        PART_SPRITE_ASSET_VERSION
    ) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(
          [STORE_PART_IMAGES, STORE_CHIMERA_IMAGES, STORE_CREATURE_IMAGES],
          'readwrite'
        );
        tx.objectStore(STORE_PART_IMAGES).clear();
        tx.objectStore(STORE_CHIMERA_IMAGES).clear();
        tx.objectStore(STORE_CREATURE_IMAGES).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      window.localStorage.setItem(
        SPRITE_VER_STORAGE_KEY,
        PART_SPRITE_ASSET_VERSION
      );
      spriteCacheUpgraded = true;
    }
  } catch {
    // Ignore storage errors in private/sandboxed browsing
  }

  const [savedRecord, partEntries, chimeraEntries, creatureEntries] =
    await Promise.all([
      new Promise<FullArchiveState | null>((resolve) => {
        const tx = db.transaction(STORE_GAME_STATE, 'readonly');
        const req = tx.objectStore(STORE_GAME_STATE).get(PRIMARY_SAVE_KEY);
        req.onsuccess = () => {
          const val = req.result as FullArchiveState | undefined;
          resolve(val && typeof val === 'object' && val.gameSave ? val : null);
        };
        req.onerror = () => resolve(null);
      }),
      spriteCacheUpgraded
        ? Promise.resolve([])
        : readAllBlobEntriesFromStore(db, STORE_PART_IMAGES),
      spriteCacheUpgraded
        ? Promise.resolve([])
        : readAllBlobEntriesFromStore(db, STORE_CHIMERA_IMAGES),
      spriteCacheUpgraded
        ? Promise.resolve([])
        : readAllBlobEntriesFromStore(db, STORE_CREATURE_IMAGES),
    ]);

  db.close();

  partImageRamCache.clear();
  chimeraImageRamCache.clear();
  creatureImageRamCache.clear();

  const partAliasesToPersist: Array<{ key: string; blob: Blob }> = [];
  const chimeraAliasesToPersist: Array<{ key: string; blob: Blob }> = [];

  await Promise.all([
    ...partEntries.map(async ({ key, blob }) => {
      const url = await blobToDataUrl(blob);
      partImageRamCache.set(key, url);
      const canonical = remapLegacyPartId(key);
      if (canonical !== key && !partImageRamCache.has(canonical)) {
        partImageRamCache.set(canonical, url);
        partAliasesToPersist.push({ key: canonical, blob });
      }
    }),
    ...chimeraEntries.map(async ({ key, blob }) => {
      const url = await blobToDataUrl(blob);
      chimeraImageRamCache.set(key, url);
      const canonical = remapLegacyChimeraComboKey(key);
      if (canonical !== key && !chimeraImageRamCache.has(canonical)) {
        chimeraImageRamCache.set(canonical, url);
        chimeraAliasesToPersist.push({ key: canonical, blob });
      }
    }),
    ...creatureEntries.map(async ({ key, blob }) => {
      const url = await blobToDataUrl(blob);
      creatureImageRamCache.set(key, url);
    }),
  ]);

  // Seed all 256 local PNGs from public/assets/parts/ & bundled creatures from public/assets/creatures/
  seedBundledPartUrlsIntoRamCache();
  if (bundledDoc?.creatureFiles) {
    for (const uid of Object.keys(bundledDoc.creatureFiles)) {
      if (!creatureImageRamCache.has(uid)) {
        const bundledUrl = getBundledCreatureAssetUrl(uid);
        if (bundledUrl) {
          creatureImageRamCache.set(uid, bundledUrl);
        }
      }
    }
  }

  // Persist canonical aliases non-destructively so future lookups are direct
  if (partAliasesToPersist.length > 0 || chimeraAliasesToPersist.length > 0) {
    try {
      for (const item of partAliasesToPersist) {
        await putBlobInArchiveStore(STORE_PART_IMAGES, item.key, item.blob);
      }
      for (const item of chimeraAliasesToPersist) {
        await putBlobInArchiveStore(STORE_CHIMERA_IMAGES, item.key, item.blob);
      }
    } catch {
      // Non-fatal; RAM cache already holds canonical aliases
    }
  }

  const normalizeArchiveRecord = (record: FullArchiveState): FullArchiveState => {
    const ownedParts = normalizeOwnedPartsMap(record.ownedParts);

    // Keep ONLY creatures whose 4 forgedPartIds belong to active Hero-First catalog parts
    const hydratedRoster: CreatureSpecimen[] = [];
    for (const mon of record.gameSave.roster ?? []) {
      if (!mon || !mon.forgedPartIds) continue;
      const remappedForgedPartIds: Record<BodyZoneId, string> = {
        head: remapLegacyPartId(mon.forgedPartIds.head),
        torso: remapLegacyPartId(mon.forgedPartIds.torso),
        arms: remapLegacyPartId(mon.forgedPartIds.arms),
        legs: remapLegacyPartId(mon.forgedPartIds.legs),
      };
      if (
        !BASE_PARTS_BY_ID.has(remappedForgedPartIds.head) ||
        !BASE_PARTS_BY_ID.has(remappedForgedPartIds.torso) ||
        !BASE_PARTS_BY_ID.has(remappedForgedPartIds.arms) ||
        !BASE_PARTS_BY_ID.has(remappedForgedPartIds.legs)
      ) {
        continue;
      }

      const directUrl =
        creatureImageRamCache.get(mon.uid) ??
        getBundledCreatureAssetUrl(mon.uid) ??
        undefined;
      let comboUrl: string | undefined;
      if (!directUrl) {
        const ck = buildChimeraComboKey(remappedForgedPartIds);
        comboUrl = getCachedChimeraImageUrl(ck) ?? undefined;
      }

      hydratedRoster.push({
        ...mon,
        primaryRace: normalizeLegacyRace(mon.primaryRace),
        secondaryRace: mon.secondaryRace
          ? normalizeLegacyRace(mon.secondaryRace)
          : undefined,
        forgedPartIds: remappedForgedPartIds,
        hp: mon.maxHp,
        imageUrl: directUrl ?? comboUrl ?? '',
      });
    }

    const validRosterUids = new Set(hydratedRoster.map((m) => m.uid));
    const filteredTeamUids = (record.gameSave.teamUids ?? []).filter((uid) =>
      validRosterUids.has(uid)
    );
    const cleanTeamUids =
      filteredTeamUids.length > 0
        ? filteredTeamUids.slice(0, 3)
        : hydratedRoster.slice(0, 3).map((m) => m.uid);

    const cleanEquipped: Record<BodyZoneId, string | null> = {
      head: null,
      torso: null,
      arms: null,
      legs: null,
    };

    for (const z of ALL_BODY_ZONES) {
      const rawEqId: string | null = record.equippedByZone?.[z] ?? null;
      const eqId: string | null = rawEqId ? remapLegacyPartId(rawEqId) : null;
      if (
        eqId &&
        ownedParts[eqId]?.unlocked &&
        BASE_PARTS_BY_ID.get(eqId)?.zone === z &&
        isBundledMasterRigV2PartAvailable(eqId)
      ) {
        cleanEquipped[z] = eqId;
      } else {
        const firstV2OwnedInZone = Object.values(ownedParts).find(
          (entry) =>
            entry.unlocked &&
            BASE_PARTS_BY_ID.get(entry.partId)?.zone === z &&
            isBundledMasterRigV2PartAvailable(entry.partId)
        );
        const firstOwnedInZone =
          firstV2OwnedInZone ??
          Object.values(ownedParts).find(
            (entry) =>
              entry.unlocked &&
              BASE_PARTS_BY_ID.get(entry.partId)?.zone === z &&
              Boolean(getCachedPartImageUrl(entry.partId))
          );
        cleanEquipped[z] = firstOwnedInZone?.partId ?? null;
      }
    }

    const remappedWishlist = Array.isArray(record.wishlistPartIds)
      ? Array.from(
          new Set(
            record.wishlistPartIds
              .map((id) => remapLegacyPartId(id))
              .filter((id) => BASE_PARTS_BY_ID.has(id))
          )
        )
      : [];

    const baseTemplate = createInitialGameSave();

    return {
      version: 1,
      gameSave: {
        ...baseTemplate,
        ...record.gameSave,
        factionStages: normalizeFactionStages(
          record.gameSave.factionStages as
            | Partial<Record<string, number>>
            | undefined
        ),
        roster: hydratedRoster,
        teamUids: cleanTeamUids,
      },
      ownedParts,
      wishlistPartIds: remappedWishlist,
      equippedByZone: cleanEquipped,
      selectedFactionRace: normalizeActiveFactionRace(record.selectedFactionRace),
      updatedAt: record.updatedAt ?? Date.now(),
    };
  };

  const HERO_FIRST_SCHEMA_KEY = 'ashfall_live_catalog_schema';
  const HERO_FIRST_SCHEMA_VER = 'hero_first_22heroes_rigv7_webp_v1';

  if (savedRecord) {
    const rawOwnedCount = Object.keys(savedRecord.ownedParts ?? {}).length;
    const rawRosterCount = Array.isArray(savedRecord.gameSave?.roster)
      ? savedRecord.gameSave.roster.length
      : 0;
    let normalized = normalizeArchiveRecord(savedRecord);
    const validOwnedCount = Object.keys(normalized.ownedParts).length;
    const prunedOwnedCount = Math.max(0, rawOwnedCount - validOwnedCount);
    const prunedRosterCount = Math.max(
      0,
      rawRosterCount - normalized.gameSave.roster.length
    );

    let schemaNeedsUpgrade = false;
    try {
      if (
        typeof window !== 'undefined' &&
        window.localStorage.getItem(HERO_FIRST_SCHEMA_KEY) !== HERO_FIRST_SCHEMA_VER
      ) {
        schemaNeedsUpgrade = true;
      }
    } catch {
      // Ignore private-mode storage restrictions
    }

    if (schemaNeedsUpgrade || prunedOwnedCount > 0 || prunedRosterCount > 0) {
      const nextOwned: OwnedPartsMap = { ...normalized.ownedParts };
      const starterIds = getPartIdsForCharacter('loewe');
      if (starterIds && Object.keys(nextOwned).length === 0) {
        const now = Date.now();
        for (const z of ALL_BODY_ZONES) {
          const pid = starterIds[z];
          nextOwned[pid] = {
            partId: pid,
            unlocked: true,
            copies: 1,
            stars: 5,
            level: 0,
            isAiGenerated: true,
            updatedAt: now,
          };
        }
      }

      const nextEquipped = { ...normalized.equippedByZone };
      for (const z of ALL_BODY_ZONES) {
        if (!nextEquipped[z] || !nextOwned[nextEquipped[z]!]?.unlocked) {
          const firstValid = Object.values(nextOwned).find(
            (e) => e.unlocked && BASE_PARTS_BY_ID.get(e.partId)?.zone === z
          );
          nextEquipped[z] = firstValid?.partId ?? null;
        }
      }

      normalized = {
        ...normalized,
        gameSave: {
          ...normalized.gameSave,
          ashScrolls: schemaNeedsUpgrade
            ? Math.max(120, normalized.gameSave.ashScrolls + prunedOwnedCount)
            : normalized.gameSave.ashScrolls,
        },
        ownedParts: nextOwned,
        equippedByZone: nextEquipped,
        updatedAt: Date.now(),
      };

      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(HERO_FIRST_SCHEMA_KEY, HERO_FIRST_SCHEMA_VER);
          window.localStorage.removeItem('aschenwald_gacha_rpg_v2');
        }
      } catch {
        // Ignore storage errors
      }
      await persistArchiveStateToIndexedDB(normalized);
    }

    return normalized;
  }

  // First boot: hydrate from bundled public/assets/spielstand-daten.json if present
  if (bundledDoc?.state?.gameSave) {
    const hydratedBundled = normalizeArchiveRecord(
      bundledDoc.state as FullArchiveState
    );
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(HERO_FIRST_SCHEMA_KEY, HERO_FIRST_SCHEMA_VER);
      }
    } catch {
      // Ignore storage errors
    }
    await persistArchiveStateToIndexedDB(hydratedBundled);
    return hydratedBundled;
  }

  // Fallback: migrate legacy creatures or start clean with 120 scrolls
  const migrated = await tryMigrateLegacyAiCreaturesOnce();
  const initialState = migrated
    ? normalizeArchiveRecord(migrated)
    : createCleanFreshArchiveState(120);
  await persistArchiveStateToIndexedDB(initialState);
  try {
    window.localStorage.setItem(HERO_FIRST_SCHEMA_KEY, HERO_FIRST_SCHEMA_VER);
    window.localStorage.removeItem('aschenwald_gacha_rpg_v2');
  } catch {
    // Ignore private-mode restrictions
  }
  return initialState;
}

// ============================================================================
// UR-KODEX LOCAL ASSET RESOLVER (0 LIVE-API-CALLS — USES public/assets/parts/)
// ============================================================================

export async function resolveUrCharacterLocalParts(archetypeId: string): Promise<{
  archetypeId: string;
  fromCache: boolean;
  partUrls: Record<BodyZoneId, string>;
}> {
  const arch = UR_CHARACTERS_BY_ID.get(archetypeId);
  const partIds = getPartIdsForCharacter(archetypeId);
  if (!arch || !partIds) {
    throw new Error(`Unbekannter Ur-Charakter „${archetypeId}“.`);
  }

  const head = getCachedPartImageUrl(partIds.head);
  const torso = getCachedPartImageUrl(partIds.torso);
  const arms = getCachedPartImageUrl(partIds.arms);
  const legs = getCachedPartImageUrl(partIds.legs);

  if (!head || !torso || !arms || !legs) {
    throw new Error(
      `Lokale PNG-Dateien für „${arch.archetypeName}“ wurden nicht gefunden.`
    );
  }

  return {
    archetypeId,
    fromCache: true,
    partUrls: { head, torso, arms, legs },
  };
}

// ============================================================================
// KNOCKOUT-POOL (ZERO DUPLICATES UNTIL 256/256) & SCROLL PULL ENGINE
// (EXCLUSIVE PLACE WHERE PARTS ARE UNLOCKED & UPGRADED IN `ownedParts`!)
// ============================================================================

export interface RaceKnockoutStats {
  race: RaceId;
  unlocked: number;
  total: number;
  remaining: number;
  isComplete: boolean;
}

export interface KnockoutPoolStats {
  totalUnlockedGlobal: number;
  totalCatalogGlobal: number;
  remainingGlobal: number;
  all256Complete: boolean;
  byRace: Record<RaceId, RaceKnockoutStats>;
}

export function getKnockoutPoolStats(
  ownedParts: OwnedPartsMap
): KnockoutPoolStats {
  const byRace = {} as Record<RaceId, RaceKnockoutStats>;
  for (const r of ALL_RACES) {
    byRace[r] = {
      race: r,
      unlocked: 0,
      total: 0,
      remaining: 0,
      isComplete: false,
    };
  }

  let totalUnlockedGlobal = 0;
  for (const part of BASE_PART_CATALOG) {
    const rStat = byRace[part.race];
    rStat.total += 1;
    if (ownedParts[part.partId]?.unlocked) {
      rStat.unlocked += 1;
      totalUnlockedGlobal += 1;
    }
  }

  for (const r of ALL_RACES) {
    const rStat = byRace[r];
    rStat.remaining = Math.max(0, rStat.total - rStat.unlocked);
    rStat.isComplete = rStat.remaining === 0 && rStat.total > 0;
  }

  const totalCatalogGlobal = BASE_PART_CATALOG.length;
  const remainingGlobal = Math.max(0, totalCatalogGlobal - totalUnlockedGlobal);

  return {
    totalUnlockedGlobal,
    totalCatalogGlobal,
    remainingGlobal,
    all256Complete: remainingGlobal === 0,
    byRace,
  };
}

export interface UnusedOwnedPartsStats {
  usedPartIds: Set<string>;
  unusedPartIds: Set<string>;
  unusedCount: number;
  totalOwnedCount: number;
  unusedByZone: Record<BodyZoneId, number>;
}

export function getUnusedOwnedPartsStats(
  ownedParts: OwnedPartsMap,
  roster: CreatureSpecimen[]
): UnusedOwnedPartsStats {
  const usedPartIds = new Set<string>();
  for (const mon of roster) {
    if (!mon.forgedPartIds) continue;
    for (const z of ALL_BODY_ZONES) {
      const pid = mon.forgedPartIds[z];
      if (pid) usedPartIds.add(remapLegacyPartId(pid));
    }
  }

  const unusedPartIds = new Set<string>();
  const unusedByZone: Record<BodyZoneId, number> = {
    head: 0,
    torso: 0,
    arms: 0,
    legs: 0,
  };
  let totalOwnedCount = 0;

  for (const def of BASE_PART_CATALOG) {
    if (!ownedParts[def.partId]?.unlocked) continue;
    if (!partImageRamCache.has(def.partId)) continue;
    totalOwnedCount += 1;
    if (!usedPartIds.has(def.partId)) {
      unusedPartIds.add(def.partId);
      unusedByZone[def.zone] += 1;
    }
  }

  return {
    usedPartIds,
    unusedPartIds,
    unusedCount: unusedPartIds.size,
    totalOwnedCount,
    unusedByZone,
  };
}

export function planSmartChimeraCombinations(options: {
  ownedParts: OwnedPartsMap;
  roster: CreatureSpecimen[];
  count: number;
  preferUnusedParts: boolean;
  excludeComboKeys?: Set<string>;
}): Array<Record<BodyZoneId, string>> {
  const {
    ownedParts,
    roster,
    count,
    preferUnusedParts,
    excludeComboKeys,
  } = options;

  const ownedByZone: Record<BodyZoneId, BasePartDefinition[]> = {
    head: [],
    torso: [],
    arms: [],
    legs: [],
  };

  for (const def of BASE_PART_CATALOG) {
    if (!ownedParts[def.partId]?.unlocked) continue;
    if (!partImageRamCache.has(def.partId)) continue;
    ownedByZone[def.zone].push(def);
  }

  // Prioritize finished Master-Rig v2 sprites for Zufalls-Mix & Auto-Schmiede!
  const v2Head = ownedByZone.head.filter((d) => isBundledMasterRigV2PartAvailable(d.partId));
  const v2Torso = ownedByZone.torso.filter((d) => isBundledMasterRigV2PartAvailable(d.partId));
  const v2Arms = ownedByZone.arms.filter((d) => isBundledMasterRigV2PartAvailable(d.partId));
  const v2Legs = ownedByZone.legs.filter((d) => isBundledMasterRigV2PartAvailable(d.partId));
  if (v2Head.length > 0 && v2Torso.length > 0 && v2Arms.length > 0 && v2Legs.length > 0) {
    ownedByZone.head = v2Head;
    ownedByZone.torso = v2Torso;
    ownedByZone.arms = v2Arms;
    ownedByZone.legs = v2Legs;
  }

  if (
    ownedByZone.head.length === 0 ||
    ownedByZone.torso.length === 0 ||
    ownedByZone.arms.length === 0 ||
    ownedByZone.legs.length === 0
  ) {
    return [];
  }

  const existingComboKeys = new Set<string>();
  const usageCount = new Map<string, number>();

  for (const mon of roster) {
    if (!mon.forgedPartIds) continue;
    const canonical: Record<BodyZoneId, string> = {
      head: remapLegacyPartId(mon.forgedPartIds.head),
      torso: remapLegacyPartId(mon.forgedPartIds.torso),
      arms: remapLegacyPartId(mon.forgedPartIds.arms),
      legs: remapLegacyPartId(mon.forgedPartIds.legs),
    };
    existingComboKeys.add(buildChimeraComboKey(canonical));
    for (const z of ALL_BODY_ZONES) {
      const pid = canonical[z];
      usageCount.set(pid, (usageCount.get(pid) ?? 0) + 1);
    }
  }

  const totalSpace =
    ownedByZone.head.length *
    ownedByZone.torso.length *
    ownedByZone.arms.length *
    ownedByZone.legs.length;

  const pickLeastUsedFromZone = (zone: BodyZoneId): BasePartDefinition => {
    const list = ownedByZone[zone];
    let minUse = Infinity;
    for (const item of list) {
      const u = usageCount.get(item.partId) ?? 0;
      if (u < minUse) minUse = u;
    }
    const best = list.filter((item) => (usageCount.get(item.partId) ?? 0) === minUse);
    return best[Math.floor(Math.random() * best.length)];
  };

  const pickRandomFromZone = (zone: BodyZoneId): BasePartDefinition => {
    const list = ownedByZone[zone];
    return list[Math.floor(Math.random() * list.length)];
  };

  const planned: Array<Record<BodyZoneId, string>> = [];

  for (let step = 0; step < count; step++) {
    type CandidateTuple = {
      h: BasePartDefinition;
      t: BasePartDefinition;
      a: BasePartDefinition;
      l: BasePartDefinition;
      ck: string;
    };

    const candidateMap = new Map<string, CandidateTuple>();

    if (totalSpace <= 640) {
      for (const h of ownedByZone.head) {
        for (const t of ownedByZone.torso) {
          for (const a of ownedByZone.arms) {
            for (const l of ownedByZone.legs) {
              const ck = `${h.partId}_${t.partId}_${a.partId}_${l.partId}`;
              if (existingComboKeys.has(ck)) continue;
              candidateMap.set(ck, { h, t, a, l, ck });
            }
          }
        }
      }
    } else {
      for (let attempt = 0; attempt < 180; attempt++) {
        const h = preferUnusedParts
          ? pickLeastUsedFromZone('head')
          : pickRandomFromZone('head');
        const t = preferUnusedParts
          ? pickLeastUsedFromZone('torso')
          : pickRandomFromZone('torso');
        const a = preferUnusedParts
          ? pickLeastUsedFromZone('arms')
          : pickRandomFromZone('arms');
        const l = preferUnusedParts
          ? pickLeastUsedFromZone('legs')
          : pickRandomFromZone('legs');
        const ck = `${h.partId}_${t.partId}_${a.partId}_${l.partId}`;
        if (!existingComboKeys.has(ck)) {
          candidateMap.set(ck, { h, t, a, l, ck });
        }
      }
      for (let attempt = 0; attempt < 220; attempt++) {
        const h = pickRandomFromZone('head');
        const t = pickRandomFromZone('torso');
        const a = pickRandomFromZone('arms');
        const l = pickRandomFromZone('legs');
        const ck = `${h.partId}_${t.partId}_${a.partId}_${l.partId}`;
        if (!existingComboKeys.has(ck)) {
          candidateMap.set(ck, { h, t, a, l, ck });
        }
      }
    }

    let candidates = Array.from(candidateMap.values());
    if (excludeComboKeys && excludeComboKeys.size > 0) {
      const nonExcluded = candidates.filter((c) => !excludeComboKeys.has(c.ck));
      if (nonExcluded.length > 0) {
        candidates = nonExcluded;
      }
    }

    if (candidates.length === 0) {
      break;
    }

    let bestCandidate = candidates[0];
    let bestScore = -Infinity;

    for (const c of candidates) {
      const uH = usageCount.get(c.h.partId) ?? 0;
      const uT = usageCount.get(c.t.partId) ?? 0;
      const uA = usageCount.get(c.a.partId) ?? 0;
      const uL = usageCount.get(c.l.partId) ?? 0;

      const unusedSlots =
        (uH === 0 ? 1 : 0) +
        (uT === 0 ? 1 : 0) +
        (uA === 0 ? 1 : 0) +
        (uL === 0 ? 1 : 0);
      const totalUses = uH + uT + uA + uL;
      const distinctRaces = new Set([
        c.h.race,
        c.t.race,
        c.a.race,
        c.l.race,
      ]).size;
      const distinctArchetypes = new Set([
        c.h.archetypeId,
        c.t.archetypeId,
        c.a.archetypeId,
        c.l.archetypeId,
      ]).size;

      const score = preferUnusedParts
        ? unusedSlots * 1200 -
          totalUses * 95 +
          distinctRaces * 165 +
          distinctArchetypes * 45 +
          Math.random() * 140
        : distinctRaces * 165 +
          distinctArchetypes * 45 +
          Math.random() * 420;

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = c;
      }
    }

    const chosenCombo: Record<BodyZoneId, string> = {
      head: bestCandidate.h.partId,
      torso: bestCandidate.t.partId,
      arms: bestCandidate.a.partId,
      legs: bestCandidate.l.partId,
    };

    planned.push(chosenCombo);
    existingComboKeys.add(bestCandidate.ck);
    for (const z of ALL_BODY_ZONES) {
      const pid = chosenCombo[z];
      usageCount.set(pid, (usageCount.get(pid) ?? 0) + 1);
    }
  }

  return planned;
}

function pickWeightedPart(
  pool: BasePartDefinition[],
  wishlistSet: Set<string>,
  zoneCounts: Record<BodyZoneId, number>
): BasePartDefinition {
  const minZoneCount = Math.min(
    zoneCounts.head,
    zoneCounts.torso,
    zoneCounts.arms,
    zoneCounts.legs
  );

  const weights = pool.map((part) => {
    let w = part.baseStars === 5 ? 20 : part.baseStars === 4 ? 28 : 34;

    // Wishlist bonus: 3.6x drop probability for marked desired parts!
    if (wishlistSet.has(part.partId)) {
      w *= 3.6;
    }

    // Underrepresented slot preference (Kopf / Rumpf / Arme / Beine)
    const countInZone = zoneCounts[part.zone];
    if (countInZone === 0) {
      w *= 2.85;
    } else if (countInZone === minZoneCount) {
      w *= 1.65;
    }

    return w;
  });

  const total = weights.reduce((sum, val) => sum + val, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export interface ExecuteScrollPullOptions {
  count: 1 | 4 | 10;
  factionRace?: RaceId | null; // null/undefined = All 256 Parts across all 8 Races; RaceId = 32 Parts of chosen Race
  currentState: FullArchiveState;
  onStatusUpdate?: (statusText: string) => void;
}

export async function executeLocalScrollPull(
  options: ExecuteScrollPullOptions
): Promise<{
  nextState: FullArchiveState;
  cards: PulledPartRevealCard[];
  apiCallMade: boolean;
  gridUsed: 0;
}> {
  const { count, factionRace, currentState, onStatusUpdate } = options;

  seedBundledPartUrlsIntoRamCache();

  const candidatePool = factionRace
    ? BASE_PART_CATALOG.filter((p) => p.race === factionRace)
    : [...BASE_PART_CATALOG];

  if (candidatePool.length === 0) {
    throw new Error('Keine Basis-Teile für diese Auswahl im Katalog gefunden.');
  }

  // STRICT KNOCKOUT-POOL TRACKER:
  // Every already-pulled part is removed from the active scroll pool until all 256/256 base parts are owned!
  const unlockedGlobalSet = new Set<string>();
  const runningZoneCounts: Record<BodyZoneId, number> = {
    head: 0,
    torso: 0,
    arms: 0,
    legs: 0,
  };

  for (const part of BASE_PART_CATALOG) {
    if (currentState.ownedParts[part.partId]?.unlocked) {
      unlockedGlobalSet.add(part.partId);
      runningZoneCounts[part.zone] += 1;
    }
  }

  let effectivePullCount: number = count;
  if (unlockedGlobalSet.size < BASE_PART_CATALOG.length) {
    const remainingInScope = candidatePool.filter(
      (p) => !unlockedGlobalSet.has(p.partId)
    );
    if (factionRace && remainingInScope.length === 0) {
      const fTotal = candidatePool.length;
      const gTotal = BASE_PART_CATALOG.length;
      throw new Error(
        `${factionRace}: ${fTotal}/${fTotal} Komplett! Alle Teile dieser Rasse wurden bereits gezogen (Duplikat-Upgrades starten erst ab ${gTotal}/${gTotal} Gesamt-Teilen).`
      );
    }
    effectivePullCount = Math.min(count, remainingInScope.length);
  }

  if (currentState.gameSave.ashScrolls < effectivePullCount) {
    throw new Error(
      `Nicht genug Schriftrollen vorhanden (${currentState.gameSave.ashScrolls}/${effectivePullCount}).`
    );
  }

  onStatusUpdate?.(
    `Ziehe Teile aus dem lokalen ${BASE_PART_CATALOG.length}-Teile-Archiv…`
  );

  const wishlistSet = new Set(currentState.wishlistPartIds);
  const rolledDefs: BasePartDefinition[] = [];
  let hasFourStarPlus = false;

  for (let i = 0; i < count; i++) {
    const all256OwnedNow = unlockedGlobalSet.size >= BASE_PART_CATALOG.length;
    let allowedPool: BasePartDefinition[];

    if (!all256OwnedNow) {
      // STRICT KNOCKOUT RULE: 100% missing new parts only — ZERO duplicates allowed before 256/256!
      const missingInCandidatePool = candidatePool.filter(
        (p) => !unlockedGlobalSet.has(p.partId)
      );
      if (missingInCandidatePool.length === 0) {
        break;
      }
      allowedPool = missingInCandidatePool;
    } else {
      // All 256/256 base parts are owned! Duplicate pulls for +1/+2 upgrades & star promotions are now active.
      allowedPool = candidatePool;
    }

    const isLastOfTen = count === 10 && i === 9;
    if (isLastOfTen && !hasFourStarPlus) {
      const highStars = allowedPool.filter((p) => p.baseStars >= 4);
      if (highStars.length > 0) {
        allowedPool = highStars;
      }
    }

    const chosen = pickWeightedPart(allowedPool, wishlistSet, runningZoneCounts);
    rolledDefs.push(chosen);
    unlockedGlobalSet.add(chosen.partId);
    runningZoneCounts[chosen.zone] += 1;
    if (chosen.baseStars >= 4) {
      hasFourStarPlus = true;
    }
  }

  const scrollsSpent = rolledDefs.length;

  // Exclusively unlock & upgrade parts via Schriftrollen pulls
  const nextOwnedParts: OwnedPartsMap = { ...currentState.ownedParts };
  const nextEquipped: Record<BodyZoneId, string | null> = {
    ...currentState.equippedByZone,
  };
  const cards: PulledPartRevealCard[] = [];

  rolledDefs.forEach((def, idx) => {
    const prev = nextOwnedParts[def.partId];
    const isNew = !prev || !prev.unlocked;
    const prevStars = prev?.stars ?? def.baseStars;
    const nextCopies = isNew ? 1 : prev.copies + 1;
    const nextLevel = isNew ? 0 : Math.min(MAX_PART_LEVEL, prev.level + 1);
    const nextStars = computePromotedStars(def.baseStars, nextLevel);

    nextOwnedParts[def.partId] = {
      partId: def.partId,
      unlocked: true,
      copies: nextCopies,
      stars: nextStars,
      level: nextLevel,
      isAiGenerated: false,
      updatedAt: Date.now(),
    };

    if (!nextEquipped[def.zone]) {
      nextEquipped[def.zone] = def.partId;
    }

    const imgUrl = getCachedPartThumbnailUrl(def.partId);
    if (!imgUrl) {
      throw new Error(
        `Lokale WebP-Datei für gezogenes Teil „${def.partId}“ nicht gefunden.`
      );
    }

    cards.push({
      pullIndex: idx,
      partId: def.partId,
      partName: def.partName,
      archetypeName: def.archetypeName,
      race: def.race,
      zone: def.zone,
      stars: nextStars,
      previousStars: prevStars,
      starPromoted: !isNew && nextStars > prevStars,
      level: nextLevel,
      isNew,
      wasCachedBeforePull: true,
      wishlisted: wishlistSet.has(def.partId),
      imageUrl: imgUrl,
    });
  });

  const nextState: FullArchiveState = {
    ...currentState,
    gameSave: {
      ...currentState.gameSave,
      ashScrolls: Math.max(0, currentState.gameSave.ashScrolls - scrollsSpent),
      totalPulls: currentState.gameSave.totalPulls + scrollsSpent,
    },
    ownedParts: nextOwnedParts,
    equippedByZone: nextEquipped,
    selectedFactionRace: factionRace ?? currentState.selectedFactionRace,
    updatedAt: Date.now(),
  };

  await persistArchiveStateToIndexedDB(nextState);

  return {
    nextState,
    cards,
    apiCallMade: false,
    gridUsed: 0,
  };
}

// ============================================================================
// 100% LOCAL 2D LAYER CHIMERA FUSION (`${kopfId}_${rumpfId}_${armeId}_${beineId}`)
// Zero live API calls — composites 4 transparent PNGs from `public/assets/parts/`
// ============================================================================

export interface FuseChimeraOptions {
  specimenUid: string;
  equipped: Record<BodyZoneId, string>;
  partLevels: Record<BodyZoneId, number>;
  partStars: Record<BodyZoneId, 3 | 4 | 5>;
  creatureName: string;
  synergyLabel: string;
  primaryRace?: RaceId;
  hasHighSetBonus?: boolean;
  spd: number;
  critChance: number;
  forceRegenerate?: boolean;
}

export async function fuseLocalChimera(
  options: FuseChimeraOptions
): Promise<{
  comboKey: string;
  dataUrl: string;
  fromCache: boolean;
  usedLocalFusion: true;
  generatedAt: number;
}> {
  const { specimenUid, equipped, forceRegenerate = false } = options;

  const canonicalEquipped: Record<BodyZoneId, string> = {
    head: remapLegacyPartId(equipped.head),
    torso: remapLegacyPartId(equipped.torso),
    arms: remapLegacyPartId(equipped.arms),
    legs: remapLegacyPartId(equipped.legs),
  };

  const comboKey = buildChimeraComboKey(canonicalEquipped);

  if (!forceRegenerate) {
    const cachedDataUrl = getCachedChimeraImageUrl(comboKey);
    if (cachedDataUrl) {
      if (cachedDataUrl.startsWith('data:image/')) {
        const cachedBlob = dataUrlToBlob(cachedDataUrl);
        await putBlobInArchiveStore(
          STORE_CREATURE_IMAGES,
          specimenUid,
          cachedBlob
        );
      }
      creatureImageRamCache.set(specimenUid, cachedDataUrl);
      return {
        comboKey,
        dataUrl: cachedDataUrl,
        fromCache: true,
        usedLocalFusion: true,
        generatedAt: Date.now(),
      };
    }
  }

  const headDef = BASE_PARTS_BY_ID.get(canonicalEquipped.head);
  const torsoDef = BASE_PARTS_BY_ID.get(canonicalEquipped.torso);
  const armsDef = BASE_PARTS_BY_ID.get(canonicalEquipped.arms);
  const legsDef = BASE_PARTS_BY_ID.get(canonicalEquipped.legs);

  if (!headDef || !torsoDef || !armsDef || !legsDef) {
    throw new Error(
      'Ungültige Körperteil-IDs für die lokale Chimären-Verschmelzung.'
    );
  }

  const nowTs = Date.now();
  const { blob, dataUrl } = await composeLocalChimeraPng({
    partIds: {
      head: headDef.partId,
      torso: torsoDef.partId,
      arms: armsDef.partId,
      legs: legsDef.partId,
    },
    preferredUrls: {
      head: getCachedPartImageUrl(headDef.partId),
      torso: getCachedPartImageUrl(torsoDef.partId),
      arms: getCachedPartImageUrl(armsDef.partId),
      legs: getCachedPartImageUrl(legsDef.partId),
    },
    accentRace: options.primaryRace ?? torsoDef.race,
    hasHighSetBonus: options.hasHighSetBonus,
    includeFrame: false,
    variationSeed: forceRegenerate ? nowTs % 17 : 0,
  });

  await Promise.all([
    putBlobInArchiveStore(STORE_CHIMERA_IMAGES, comboKey, blob),
    putBlobInArchiveStore(STORE_CREATURE_IMAGES, specimenUid, blob),
  ]);

  chimeraImageRamCache.set(comboKey, dataUrl);
  creatureImageRamCache.set(specimenUid, dataUrl);

  return {
    comboKey,
    dataUrl,
    fromCache: false,
    usedLocalFusion: true,
    generatedAt: nowTs,
  };
}

// ============================================================================
// 1-CLICK COMPLETE BACKUP (`chimera-spielstand.json`), INSTANT RESTORE & RESET
// ============================================================================

export async function exportFullArchiveAsJsonDownload(
  currentState: FullArchiveState
): Promise<{
  unlockedPartCount: number;
  partCount: number;
  fusionCount: number;
  chimeraCount: number;
}> {
  // 1. Persist complete state + any runtime fusion images into IndexedDB first
  await persistArchiveStateToIndexedDB(currentState);

  // 2. Also pull all raw IndexedDB Blobs so even unpulled cached parts & chimeras are 100% included
  const db = await openArchiveDB();
  const [dbPartEntries, dbChimeraEntries, dbCreatureEntries] = await Promise.all(
    [
      readAllBlobEntriesFromStore(db, STORE_PART_IMAGES),
      readAllBlobEntriesFromStore(db, STORE_CHIMERA_IMAGES),
      readAllBlobEntriesFromStore(db, STORE_CREATURE_IMAGES),
    ]
  );
  db.close();

  const partImages: Record<string, string> = {};
  for (const [key, dataUrl] of partImageRamCache.entries()) {
    partImages[remapLegacyPartId(key)] = dataUrl;
  }
  for (const { key, blob } of dbPartEntries) {
    const canonical = remapLegacyPartId(key);
    if (!partImages[canonical]) {
      const url = await blobToDataUrl(blob);
      partImages[canonical] = url;
      partImageRamCache.set(canonical, url);
    }
  }

  const chimeraImages: Record<string, string> = {};
  for (const [key, dataUrl] of chimeraImageRamCache.entries()) {
    chimeraImages[remapLegacyChimeraComboKey(key)] = dataUrl;
  }
  for (const { key, blob } of dbChimeraEntries) {
    const canonical = remapLegacyChimeraComboKey(key);
    if (!chimeraImages[canonical]) {
      const url = await blobToDataUrl(blob);
      chimeraImages[canonical] = url;
      chimeraImageRamCache.set(canonical, url);
    }
  }

  const creatureImages: Record<string, string> = {};
  for (const [key, dataUrl] of creatureImageRamCache.entries()) {
    creatureImages[key] = dataUrl;
  }
  for (const { key, blob } of dbCreatureEntries) {
    if (!creatureImages[key]) {
      const url = await blobToDataUrl(blob);
      creatureImages[key] = url;
      creatureImageRamCache.set(key, url);
    }
  }
  // Guarantee every roster creature's artwork is included in `creatureImages`
  for (const mon of currentState.gameSave.roster) {
    if (!creatureImages[mon.uid]) {
      if (mon.imageUrl && mon.imageUrl.startsWith('data:image/')) {
        creatureImages[mon.uid] = mon.imageUrl;
      } else if (mon.forgedPartIds) {
        const ck = buildChimeraComboKey({
          head: remapLegacyPartId(mon.forgedPartIds.head),
          torso: remapLegacyPartId(mon.forgedPartIds.torso),
          arms: remapLegacyPartId(mon.forgedPartIds.arms),
          legs: remapLegacyPartId(mon.forgedPartIds.legs),
        });
        const comboImg = chimeraImages[ck];
        if (comboImg) creatureImages[mon.uid] = comboImg;
      }
    }
  }

  const sanitizedState: FullArchiveState = {
    ...currentState,
    gameSave: {
      ...currentState.gameSave,
      roster: currentState.gameSave.roster.map((m) => ({
        ...m,
        hp: m.maxHp,
        imageUrl: '',
      })),
    },
  };

  const backup: BackupJsonSchema = {
    schema: 'chimera_spielstand_v1',
    exportedAt: new Date().toISOString(),
    state: sanitizedState,
    partImages,
    chimeraImages,
    creatureImages,
  };

  const jsonBlob = new Blob([JSON.stringify(backup)], {
    type: 'application/json;charset=utf-8',
  });
  const downloadUrl = URL.createObjectURL(jsonBlob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = 'chimera-spielstand.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 2500);

  const unlockedPartCount = Object.values(currentState.ownedParts).filter(
    (entry) => entry.unlocked
  ).length;
  const fusionCount = currentState.gameSave.roster.length;

  return {
    unlockedPartCount,
    partCount: Object.keys(partImages).length,
    fusionCount,
    chimeraCount:
      Object.keys(chimeraImages).length + Object.keys(creatureImages).length,
  };
}

function readTextViaFileReader(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const totalMb = (file.size / (1024 * 1024)).toFixed(1);

    reader.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100));
        const loadedMb = (ev.loaded / (1024 * 1024)).toFixed(1);
        onProgress?.(
          `Lese JSON über FileReader: ${loadedMb} / ${totalMb} MB (${pct} %)…`
        );
      }
    };

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('FileReader konnte keinen Text aus der Datei lesen.'));
      }
    };

    reader.onerror = () => {
      reject(
        reader.error ??
          new Error('Fehler beim Einlesen der JSON-Datei über FileReader.')
      );
    };

    reader.readAsText(file, 'utf-8');
  });
}

async function writeBlobsToStoreInChunks(
  db: IDBDatabase,
  storeName: string,
  entries: Array<{ key: string; blob: Blob }>,
  clearFirst: boolean,
  onChunkProgress?: (done: number, total: number) => void
): Promise<void> {
  if (clearFirst) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error(`Leeren von ${storeName} fehlgeschlagen.`));
    });
  }

  const chunkSize = 24;
  for (let start = 0; start < entries.length; start += chunkSize) {
    const slice = entries.slice(start, start + chunkSize);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const item of slice) {
        store.put(item.blob, item.key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          tx.error ??
            new Error(`Chunk-Schreiben in ${storeName} fehlgeschlagen.`)
        );
    });
    onChunkProgress?.(Math.min(entries.length, start + slice.length), entries.length);
    await new Promise<void>((r) => window.setTimeout(r, 0));
  }
}

export async function importFullArchiveFromJsonFile(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<{
  restoredState: FullArchiveState;
  unlockedPartCount: number;
  partCount: number;
  creatureCount: number;
}> {
  // 1. Smoothly stream large JSON files (e.g. 256 Base64 PNGs, 50-150+ MB) via FileReader — NEVER touches localStorage!
  onProgress?.(
    `Öffne Datei „${file.name}“ (${(file.size / (1024 * 1024)).toFixed(1)} MB) über FileReader…`
  );
  const text = await readTextViaFileReader(file, onProgress);

  onProgress?.('Analysiere JSON-Struktur…');
  await new Promise<void>((r) => window.setTimeout(r, 0));

  let rawParsed: Record<string, unknown>;
  try {
    const candidate = JSON.parse(text) as unknown;
    if (!candidate || typeof candidate !== 'object') {
      throw new Error('Root ist kein JSON-Objekt.');
    }
    rawParsed = candidate as Record<string, unknown>;
  } catch {
    throw new Error(
      'Die gewählte Datei ist keine gültige JSON-Spielstand-Datei.'
    );
  }

  // 2. Flexibly extract state, ownedParts & Base64 image dictionaries across standard and custom 256-part JSON formats
  const rawPartUrlMap = new Map<string, string>();
  const rawChimeraUrlMap = new Map<string, string>();
  const rawCreatureUrlMap = new Map<string, string>();

  const harvestDict = (
    dict: unknown,
    target: Map<string, string>,
    remapFn?: (k: string) => string
  ) => {
    if (!dict || typeof dict !== 'object' || Array.isArray(dict)) return;
    for (const [k, v] of Object.entries(dict as Record<string, unknown>)) {
      if (typeof v === 'string') {
        const norm = normalizeImageDataUrl(v);
        if (norm) {
          target.set(remapFn ? remapFn(k) : k, norm);
        }
      } else if (v && typeof v === 'object') {
        const obj = v as Record<string, unknown>;
        const inlineImg =
          obj.imageUrl ?? obj.dataUrl ?? obj.image ?? obj.base64 ?? obj.png;
        if (typeof inlineImg === 'string') {
          const norm = normalizeImageDataUrl(inlineImg);
          if (norm) {
            target.set(remapFn ? remapFn(k) : k, norm);
          }
        }
      }
    }
  };

  harvestDict(rawParsed.partImages, rawPartUrlMap, remapLegacyPartId);
  harvestDict(rawParsed.partsImages, rawPartUrlMap, remapLegacyPartId);
  harvestDict(rawParsed.images, rawPartUrlMap, remapLegacyPartId);
  harvestDict(
    rawParsed.chimeraImages,
    rawChimeraUrlMap,
    remapLegacyChimeraComboKey
  );
  harvestDict(rawParsed.creatureImages, rawCreatureUrlMap);

  // Also check if top-level keys themselves are partIds -> base64 strings
  for (const [topKey, topVal] of Object.entries(rawParsed)) {
    const canonical = remapLegacyPartId(topKey);
    if (BASE_PARTS_BY_ID.has(canonical) && typeof topVal === 'string') {
      const norm = normalizeImageDataUrl(topVal);
      if (norm && !rawPartUrlMap.has(canonical)) {
        rawPartUrlMap.set(canonical, norm);
      }
    }
  }

  // Also support `parts: Array<{ partId, imageUrl/dataUrl, stars, level, unlocked }>`
  const arrayUnlockedParts: OwnedPartsMap = {};
  if (Array.isArray(rawParsed.parts)) {
    for (const item of rawParsed.parts) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const rawId =
        typeof obj.partId === 'string'
          ? obj.partId
          : typeof obj.id === 'string'
            ? obj.id
            : null;
      if (!rawId) continue;
      const canonical = remapLegacyPartId(rawId);
      const def = BASE_PARTS_BY_ID.get(canonical);
      const inlineImg =
        obj.imageUrl ?? obj.dataUrl ?? obj.image ?? obj.base64 ?? obj.png;
      if (typeof inlineImg === 'string') {
        const norm = normalizeImageDataUrl(inlineImg);
        if (norm) rawPartUrlMap.set(canonical, norm);
      }
      if (def) {
        const lvl =
          typeof obj.level === 'number'
            ? clamp(Math.floor(obj.level), 0, MAX_PART_LEVEL)
            : 0;
        const starsRaw =
          obj.stars === 3 || obj.stars === 4 || obj.stars === 5
            ? obj.stars
            : computePromotedStars(def.baseStars, lvl);
        arrayUnlockedParts[canonical] = {
          partId: canonical,
          unlocked: obj.unlocked !== false,
          copies:
            typeof obj.copies === 'number'
              ? Math.max(1, Math.floor(obj.copies))
              : lvl + 1,
          stars: starsRaw,
          level: lvl,
          isAiGenerated: obj.isAiGenerated !== false,
          updatedAt:
            typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
        };
      }
    }
  }

  // Resolve base FullArchiveState (`parsed.state` or top-level `gameSave`/`ownedParts` or clean template)
  const freshFallback = createCleanFreshArchiveState(15);
  const candidateState =
    rawParsed.state && typeof rawParsed.state === 'object'
      ? (rawParsed.state as Partial<FullArchiveState> & Record<string, unknown>)
      : (rawParsed as Partial<FullArchiveState> & Record<string, unknown>);

  // Harvest any inline image URLs inside `ownedParts`
  const rawOwnedSource =
    candidateState.ownedParts && typeof candidateState.ownedParts === 'object'
      ? (candidateState.ownedParts as Record<string, unknown>)
      : rawParsed.ownedParts && typeof rawParsed.ownedParts === 'object'
        ? (rawParsed.ownedParts as Record<string, unknown>)
        : {};

  harvestDict(rawOwnedSource, rawPartUrlMap, remapLegacyPartId);

  const normalizedOwnedParts: OwnedPartsMap = { ...arrayUnlockedParts };
  for (const [rawKey, val] of Object.entries(rawOwnedSource)) {
    const canonical = remapLegacyPartId(rawKey);
    const def = BASE_PARTS_BY_ID.get(canonical);
    if (!def || !val || typeof val !== 'object') continue;
    const entry = val as Partial<OwnedPartEntry>;
    const lvl =
      typeof entry.level === 'number'
        ? clamp(Math.floor(entry.level), 0, MAX_PART_LEVEL)
        : 0;
    const stars: 3 | 4 | 5 =
      entry.stars === 3 || entry.stars === 4 || entry.stars === 5
        ? entry.stars
        : computePromotedStars(def.baseStars, lvl);
    normalizedOwnedParts[canonical] = {
      partId: canonical,
      unlocked: entry.unlocked !== false,
      copies:
        typeof entry.copies === 'number'
          ? Math.max(1, Math.floor(entry.copies))
          : lvl + 1,
      stars,
      level: lvl,
      isAiGenerated: entry.isAiGenerated !== false,
      updatedAt:
        typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now(),
    };
  }

  // If the JSON had no explicit `ownedParts` metadata at all, but supplied catalog part images (e.g. a 256-part bundle),
  // unlock the supplied catalog parts so they are immediately inspectable and fusable offline!
  const hasExplicitStateSave = Boolean(
    (rawParsed.state && typeof rawParsed.state === 'object') ||
      (rawParsed.gameSave && typeof rawParsed.gameSave === 'object')
  );
  if (
    Object.keys(normalizedOwnedParts).length === 0 &&
    !hasExplicitStateSave &&
    rawPartUrlMap.size > 0
  ) {
    for (const partId of rawPartUrlMap.keys()) {
      const def = BASE_PARTS_BY_ID.get(partId);
      if (def) {
        normalizedOwnedParts[partId] = {
          partId,
          unlocked: true,
          copies: 1,
          stars: def.baseStars,
          level: 0,
          isAiGenerated: true,
          updatedAt: Date.now(),
        };
      }
    }
  }

  const hasValidPayload =
    hasExplicitStateSave ||
    Object.keys(normalizedOwnedParts).length > 0 ||
    rawPartUrlMap.size > 0 ||
    rawChimeraUrlMap.size > 0 ||
    rawCreatureUrlMap.size > 0;

  if (!hasValidPayload) {
    throw new Error(
      'Unbekanntes Dateiformat: Keine Spielstand-Daten oder Körperteil-Bilder in der JSON-Datei gefunden.'
    );
  }

  const incomingGameSave =
    candidateState.gameSave && typeof candidateState.gameSave === 'object'
      ? (candidateState.gameSave as Partial<GameSaveData>)
      : {};
  const incomingRoster = Array.isArray(incomingGameSave.roster)
    ? (incomingGameSave.roster as CreatureSpecimen[])
    : [];

  // Harvest any inline `imageUrl` data URLs from imported roster specimens
  for (const mon of incomingRoster) {
    if (
      mon &&
      typeof mon.uid === 'string' &&
      typeof mon.imageUrl === 'string' &&
      !rawCreatureUrlMap.has(mon.uid)
    ) {
      const norm = normalizeImageDataUrl(mon.imageUrl);
      if (norm) {
        rawCreatureUrlMap.set(mon.uid, norm);
      }
    }
  }

  // 3. Convert Base64 strings to binary Blobs in yielded batches of 16 so large 256-image saves never freeze the UI!
  const convertMapInBatches = async (
    srcMap: Map<string, string>,
    label: string
  ): Promise<Array<{ key: string; blob: Blob }>> => {
    const items = Array.from(srcMap.entries());
    const out: Array<{ key: string; blob: Blob }> = [];
    for (let i = 0; i < items.length; i++) {
      const [key, dataUrl] = items[i];
      try {
        out.push({ key, blob: dataUrlToBlob(dataUrl) });
      } catch {
        // Skip malformed single entry without aborting entire 256-part import
      }
      if ((i + 1) % 16 === 0 || i === items.length - 1) {
        onProgress?.(
          `Entpacke ${label}: ${i + 1} / ${items.length} Bilder…`
        );
        await new Promise<void>((r) => window.setTimeout(r, 0));
      }
    }
    return out;
  };

  const partBlobEntries = await convertMapInBatches(
    rawPartUrlMap,
    'Körperteil-PNGs'
  );
  const chimeraBlobEntries = await convertMapInBatches(
    rawChimeraUrlMap,
    'Chimären-Cache'
  );
  const creatureBlobEntries = await convertMapInBatches(
    rawCreatureUrlMap,
    'Kreaturen-Bilder'
  );

  const incomingEquipped =
    candidateState.equippedByZone &&
    typeof candidateState.equippedByZone === 'object'
      ? (candidateState.equippedByZone as Partial<
          Record<BodyZoneId, string | null>
        >)
      : {};

  const sanitizedImportedState: FullArchiveState = {
    version: 1,
    gameSave: {
      ...freshFallback.gameSave,
      ...incomingGameSave,
      roster: incomingRoster.map((m) => ({
        ...m,
        primaryRace: normalizeLegacyRace(m.primaryRace),
        secondaryRace: m.secondaryRace
          ? normalizeLegacyRace(m.secondaryRace)
          : undefined,
        hp: m.maxHp,
        imageUrl: '',
      })),
    },
    ownedParts: normalizedOwnedParts,
    wishlistPartIds: Array.isArray(candidateState.wishlistPartIds)
      ? candidateState.wishlistPartIds
          .filter((x): x is string => typeof x === 'string')
          .map((id) => remapLegacyPartId(id))
      : [],
    equippedByZone: {
      head:
        typeof incomingEquipped.head === 'string'
          ? remapLegacyPartId(incomingEquipped.head)
          : null,
      torso:
        typeof incomingEquipped.torso === 'string'
          ? remapLegacyPartId(incomingEquipped.torso)
          : null,
      arms:
        typeof incomingEquipped.arms === 'string'
          ? remapLegacyPartId(incomingEquipped.arms)
          : null,
      legs:
        typeof incomingEquipped.legs === 'string'
          ? remapLegacyPartId(incomingEquipped.legs)
          : null,
    },
    selectedFactionRace:
      typeof candidateState.selectedFactionRace === 'string'
        ? normalizeLegacyRace(candidateState.selectedFactionRace as RaceId)
        : freshFallback.selectedFactionRace,
    updatedAt: Date.now(),
  };

  // 4. Write all binary PNG Blobs exclusively into IndexedDB in chunked transactions (0 bytes in localStorage!)
  const db = await openArchiveDB();
  try {
    // Only clear existing part images if the imported JSON actually carries part images
    // (so importing a slim Base64-free `spielstand-daten.json` keeps already-cached IndexedDB part images intact!)
    if (partBlobEntries.length > 0) {
      await writeBlobsToStoreInChunks(
        db,
        STORE_PART_IMAGES,
        partBlobEntries,
        true,
        (done, total) => {
          onProgress?.(
            `Speichere Teile in IndexedDB: ${done} / ${total}…`
          );
        }
      );
    }

    if (chimeraBlobEntries.length > 0) {
      await writeBlobsToStoreInChunks(
        db,
        STORE_CHIMERA_IMAGES,
        chimeraBlobEntries,
        true
      );
    }

    if (creatureBlobEntries.length > 0) {
      await writeBlobsToStoreInChunks(
        db,
        STORE_CREATURE_IMAGES,
        creatureBlobEntries,
        true
      );
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAME_STATE, 'readwrite');
      tx.objectStore(STORE_GAME_STATE).put(
        sanitizedImportedState,
        PRIMARY_SAVE_KEY
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          tx.error ??
            new Error(
              'Spielstand konnte nicht in IndexedDB eingespielt werden.'
            )
        );
    });
  } finally {
    db.close();
  }

  onProgress?.('Aktualisiere RAM-Cache aus IndexedDB…');
  const restoredState = await hydrateArchiveOnStartup();
  const unlockedPartCount = Object.values(restoredState.ownedParts).filter(
    (entry) => entry.unlocked
  ).length;

  return {
    restoredState,
    unlockedPartCount,
    partCount: partImageRamCache.size,
    creatureCount: restoredState.gameSave.roster.length,
  };
}

export async function performFreshSchmiedeReset(
  keepPaidAiPartCache = false
): Promise<FullArchiveState> {
  if (typeof window !== 'undefined') {
    const keysToRemove = [
      'aschenwald_gacha_rpg_v2',
      'kreaturen_schmiede_custom_sets_v3',
      'kreaturen_schmiede_parts_v3',
      'kreaturen_schmiede_starter_v3',
      'kreaturen_schmiede_pull_pool_v2',
      'kreaturen_schmiede_sets_v2',
      'kreaturen_schmiede_inv_v2',
      'kreaturen_schmiede_scrolls_v2',
    ];
    for (const k of keysToRemove) {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // Ignore storage errors
      }
    }
  }

  const freshState = createCleanFreshArchiveState(120);

  const db = await openArchiveDB();
  await new Promise<void>((resolve, reject) => {
    const stores = keepPaidAiPartCache
      ? [STORE_GAME_STATE, STORE_CREATURE_IMAGES]
      : [
          STORE_GAME_STATE,
          STORE_PART_IMAGES,
          STORE_CHIMERA_IMAGES,
          STORE_CREATURE_IMAGES,
        ];
    const tx = db.transaction(stores, 'readwrite');
    tx.objectStore(STORE_CREATURE_IMAGES).clear();
    if (!keepPaidAiPartCache) {
      tx.objectStore(STORE_PART_IMAGES).clear();
      tx.objectStore(STORE_CHIMERA_IMAGES).clear();
    }
    tx.objectStore(STORE_GAME_STATE).put(freshState, PRIMARY_SAVE_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Frischer Schmiede-Start fehlgeschlagen.'));
    };
  });

  creatureImageRamCache.clear();
  if (!keepPaidAiPartCache) {
    partImageRamCache.clear();
    chimeraImageRamCache.clear();
  }
  seedBundledPartUrlsIntoRamCache();

  return freshState;
}
