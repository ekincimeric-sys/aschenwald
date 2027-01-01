import {
  CreatureSpecimen,
  GameSaveData,
  normalizeLegacyRace,
  RaceId,
  resolvePublicAssetUrl,
} from '../shared/gameData';
import type { BodyZoneId, OwnedPartsMap } from './partCatalog';
import rigSockets34Config from './rigSockets34Config.json';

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

let cachedDocument: BundledSpielstandDocument | null = null;
let loadPromise: Promise<BundledSpielstandDocument | null> | null = null;

/**
 * Loads and caches `assets/spielstand-daten.json` (active Hero-First parts, stats,
 * and clean initial save state), respecting Vite `BASE_URL` for GitHub Pages (`/aschenwald/`).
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
      const url = resolvePublicAssetUrl('assets/spielstand-daten.json');
      const res = await fetch(`${url}?v=${PART_SPRITE_ASSET_VERSION}`, {
        cache: 'no-cache',
      });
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

export type RenderLayer5Id =
  | 'arm_back'
  | 'lower_body'
  | 'torso'
  | 'head'
  | 'arm_front';

/** Version tag for Ashfall Hero-First Rig-v7 Crisp HiDPI WebP Catalog (1024x1024 WebP + 160x160 Thumbnails, 0 Canvas). */
export const PART_SPRITE_ASSET_VERSION = 'ashfall-hero-first-rigv7-crisp-webp-22heroes-v2';

export const MASTER_RIG_V2_COMPLETE_ARCHETYPES: ReadonlySet<string> = new Set(
  Object.keys(rigSockets34Config.active5LayerArchetypes)
);

export function parseCanonicalPartId(
  partId: string
): { raceSlug: string; zone: BodyZoneId; archetypeId: string } | null {
  const m = partId.match(/^part_([a-z0-9]+)_(head|torso|arms|legs)_([a-z0-9]+)$/);
  if (!m) return null;
  return {
    raceSlug: m[1],
    zone: m[2] as BodyZoneId,
    archetypeId: m[3],
  };
}

export function isBundledMasterRigV2PartAvailable(partId: string): boolean {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed) return false;
  return MASTER_RIG_V2_COMPLETE_ARCHETYPES.has(parsed.archetypeId);
}

function zoneToDefaultLayer5(zone: BodyZoneId): RenderLayer5Id {
  if (zone === 'head') return 'head';
  if (zone === 'torso') return 'torso';
  if (zone === 'arms') return 'arm_front';
  return 'lower_body';
}

/**
 * Resolves the full-resolution 1024x1024 HiDPI Nano-Banana Rig-v7 5-layer 3/4-Right WebP URL
 * (`arm_back`, `lower_body`, `torso`, `head`, `arm_front`) with ZERO procedural SVG/Canvas fallbacks.
 */
export function getBundled5LayerAssetUrl(
  partId: string,
  layer: RenderLayer5Id
): string {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed || !MASTER_RIG_V2_COMPLETE_ARCHETYPES.has(parsed.archetypeId)) {
    return '';
  }
  const fileName = `part_${parsed.raceSlug}_${layer}_${parsed.archetypeId}.webp`;
  const basePath = resolvePublicAssetUrl(`assets/parts/${fileName}`);
  return `${basePath}?v=${PART_SPRITE_ASSET_VERSION}`;
}

/**
 * Returns the full-resolution 1024x1024 HiDPI WebP URL in `public/assets/parts/` for Altar & Bestiary
 * (`head` -> `head`, `torso` -> `torso`, `arms` -> `arm_front`, `legs` -> `lower_body`).
 */
export function getBundledPartAssetUrl(partId: string): string {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed || !MASTER_RIG_V2_COMPLETE_ARCHETYPES.has(parsed.archetypeId)) {
    return '';
  }
  const layer = zoneToDefaultLayer5(parsed.zone);
  return getBundled5LayerAssetUrl(partId, layer);
}

/**
 * Returns the dedicated lightweight 160x160 WebP thumbnail URL (`_thumb.webp`) exclusively
 * for small UI selection cards, slot buttons, pull reveal grids, and wishlist tiles.
 */
export function getBundledPartThumbnailUrl(partId: string): string {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed || !MASTER_RIG_V2_COMPLETE_ARCHETYPES.has(parsed.archetypeId)) {
    return '';
  }
  const layer = zoneToDefaultLayer5(parsed.zone);
  const fileName = `part_${parsed.raceSlug}_${layer}_${parsed.archetypeId}_thumb.webp`;
  const basePath = resolvePublicAssetUrl(`assets/parts/${fileName}`);
  return `${basePath}?v=${PART_SPRITE_ASSET_VERSION}`;
}

export function getBundledCreatureAssetUrl(_uid: string): string | null {
  return null;
}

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

export function getBundledRosterSpecimens(): CreatureSpecimen[] {
  const roster = cachedDocument?.state?.gameSave?.roster;
  if (!Array.isArray(roster)) return [];
  return roster.map((mon) => ({
    ...mon,
    primaryRace: normalizeLegacyRace(mon.primaryRace),
    secondaryRace: mon.secondaryRace
      ? normalizeLegacyRace(mon.secondaryRace)
      : undefined,
    imageUrl: '',
  }));
}
