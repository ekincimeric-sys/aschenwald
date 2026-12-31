import {
  CreatureSpecimen,
  GameSaveData,
  normalizeLegacyRace,
  RaceId,
} from '../shared/gameData';
import type { BodyZoneId, OwnedPartsMap } from './partCatalog';

export interface BundledPartFileEntry {
  file: string;
  partName: string;
  archetypeName: string;
  race: string;
  zone: BodyZoneId;
  stars: 3 | 4 | 5;
}

export interface BundledArchiveStateSnapshot {
  version: 1;
  gameSave: GameSaveData;
  ownedParts: OwnedPartsMap;
  wishlistPartIds: string[];
  equippedByZone: Record<BodyZoneId, string | null>;
  selectedFactionRace: RaceId;
  updatedAt: number;
}

export interface BundledSpielstandDocument {
  schema: string;
  exportedAt: string;
  totalCatalogParts: number;
  exportedPartPngCount: number;
  autoCutoutAppliedCount: number;
  state: BundledArchiveStateSnapshot;
  partFiles: Record<string, BundledPartFileEntry>;
  creatureFiles: Record<string, string>;
}

const SPIELSTAND_JSON_URL = '/assets/spielstand-daten.json';

let cachedDocument: BundledSpielstandDocument | null = null;
let loadPromise: Promise<BundledSpielstandDocument | null> | null = null;

function normalizeAssetPath(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return clean.startsWith('assets/') ? `/${clean}` : `/assets/${clean}`;
}

/**
 * Loads and caches `/assets/spielstand-daten.json` (races, base stats, abilities,
 * 256 part file paths, 23 pre-forged creatures, and default save state).
 * Runs 100% locally against bundled static assets with 0 external API calls.
 */
export async function loadBundledSpielstandData(): Promise<BundledSpielstandDocument | null> {
  if (cachedDocument) {
    return cachedDocument;
  }
  if (loadPromise) {
    return loadPromise;
  }
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return null;
  }

  loadPromise = (async () => {
    try {
      const res = await fetch(SPIELSTAND_JSON_URL, { cache: 'default' });
      if (!res.ok) {
        return null;
      }
      const doc = (await res.json()) as BundledSpielstandDocument;
      if (!doc || typeof doc !== 'object') {
        return null;
      }
      cachedDocument = doc;
      return doc;
    } catch {
      return null;
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

export function getLoadedSpielstandData(): BundledSpielstandDocument | null {
  return cachedDocument;
}

/** Version tag for Aschenwald Master-Rig v3 modular cutouts & mount proportions (busts stale browser/IndexedDB caches). */
export const PART_SPRITE_ASSET_VERSION = 'master-rig-v3';

/**
 * Returns the static local PNG URL in `public/assets/parts/` for a given `partId`.
 * Uses `spielstand-daten.json` manifest when loaded, with deterministic fallback.
 */
export function getBundledPartAssetUrl(partId: string): string {
  const manifestEntry = cachedDocument?.partFiles?.[partId];
  const basePath = manifestEntry?.file
    ? normalizeAssetPath(manifestEntry.file)
    : `/assets/parts/${partId}.png`;
  return `${basePath}?v=${PART_SPRITE_ASSET_VERSION}`;
}

/**
 * Returns the static local PNG URL in `public/assets/creatures/` for a saved creature UID, if present.
 */
export function getBundledCreatureAssetUrl(uid: string): string | null {
  const rel = cachedDocument?.creatureFiles?.[uid];
  if (rel) {
    return normalizeAssetPath(rel);
  }
  return null;
}

/**
 * Returns manifest metadata (race, zone, stars, partName, archetypeName) from
 * `public/assets/spielstand-daten.json` for a given part ID.
 */
export function getBundledPartManifestEntry(
  partId: string
): (BundledPartFileEntry & { normalizedRace: RaceId }) | null {
  const entry = cachedDocument?.partFiles?.[partId];
  if (!entry) return null;
  return {
    ...entry,
    normalizedRace: normalizeLegacyRace(entry.race),
  };
}

/**
 * Returns all bundled roster creatures from `public/assets/spielstand-daten.json`
 * with their static `/assets/creatures/<uid>.png` URLs attached.
 */
export function getBundledRosterSpecimens(): CreatureSpecimen[] {
  const roster = cachedDocument?.state?.gameSave?.roster;
  if (!Array.isArray(roster)) return [];
  return roster.map((mon) => ({
    ...mon,
    primaryRace: normalizeLegacyRace(mon.primaryRace),
    secondaryRace: mon.secondaryRace
      ? normalizeLegacyRace(mon.secondaryRace)
      : undefined,
    imageUrl: mon.imageUrl || getBundledCreatureAssetUrl(mon.uid) || '',
  }));
}
