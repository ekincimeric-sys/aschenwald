import {
  CreatureSpecimen,
  GameSaveData,
  normalizeLegacyRace,
  RaceId,
  resolvePublicAssetUrl,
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

let cachedDocument: BundledSpielstandDocument | null = null;
let loadPromise: Promise<BundledSpielstandDocument | null> | null = null;

function normalizeAssetPath(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const withAssetsPrefix = clean.startsWith('assets/')
    ? clean
    : `assets/${clean}`;
  return resolvePublicAssetUrl(withAssetsPrefix);
}

/**
 * Loads and caches `assets/spielstand-daten.json` (races, base stats, abilities,
 * 256 part metadata entries, and default save state), respecting Vite `BASE_URL`
 * so GitHub Pages (`/aschenwald/`) and local dev (`/`) work identically.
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
      const res = await fetch(url, { cache: 'default' });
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

/** Version tag for Aschenwald Master-Rig v2 Etappe 2 (136 slim-compressed v2 parts across 4 full factions). */
export const PART_SPRITE_ASSET_VERSION = 'master-rig-etappe2-v6';

/**
 * Complete 4/4 archetypes already generated & rigged on Master-Rig v2 (`#C8D0D8` studio pipeline):
 * - Fraktion 1 (`Natürlich`): all 8 species (32 parts)
 * - Fraktion 2 (`Insekt`): all 8 species (32 parts)
 * - Fraktion 3 (`Pflanzlich`): all 8 species (32 parts)
 * - Fraktion 4 (`Mechanisch`): all 8 species (32 parts)
 * - Flagships from Factions 6 & 8: `vampirfuerst`, `wyverndrache` (8 parts)
 */
export const MASTER_RIG_V2_COMPLETE_ARCHETYPES: ReadonlySet<string> = new Set([
  // 1. Natürlich (8/8)
  'fuchs',
  'zebra',
  'giraffe',
  'schlange',
  'nashorn',
  'gorilla',
  'loewe',
  'elefant',
  // 2. Insekt (8/8)
  'nachtmotte',
  'ameisenloewe',
  'tausendfuessler',
  'hornisse',
  'hirschkaefer',
  'vogelspinne',
  'gottesanbeterin',
  'skorpion',
  // 3. Pflanzlich (8/8)
  'sporenpilz',
  'wuestenkaktus',
  'wurzeldorn',
  'trauerweide',
  'lianenwuerger',
  'blutrose',
  'venusfliegenfalle',
  'dorneneiche',
  // 4. Mechanisch (8/8)
  'schweissbrennerdrohne',
  'kettenpanzerlaeufer',
  'uhrwerkassassine',
  'kreissaegenautomaton',
  'geschuetzzenturio',
  'lichtbogenwaechter',
  'dampfkolbenkoloss',
  'hochofengolem',
  // Flagships (2)
  'vampirfuerst',
  'wyverndrache',
]);

/** Standalone Master-Rig v2 parts (all current standalone parts are now full 4/4 kits!) */
export const MASTER_RIG_V2_STANDALONE_PARTS: ReadonlySet<string> = new Set([]);

export function isBundledMasterRigV2PartAvailable(partId: string): boolean {
  if (MASTER_RIG_V2_STANDALONE_PARTS.has(partId)) {
    return true;
  }
  const slug = partId.split('_').pop() ?? '';
  return MASTER_RIG_V2_COMPLETE_ARCHETYPES.has(slug);
}

const blueprintSvgCache = new Map<BodyZoneId, string>();

function inferZone(partId: string): BodyZoneId {
  if (partId.includes('_head_')) return 'head';
  if (partId.includes('_torso_')) return 'torso';
  if (partId.includes('_arms_')) return 'arms';
  if (partId.includes('_legs_')) return 'legs';
  return 'torso';
}

/**
 * Generates a 0-404 transparent 512x512 Dark-Iron Master-Rig Blueprint SVG data-URI
 * for pending Etappe 2-4 parts after purging all legacy cutout PNGs.
 */
export function getMasterRigBlueprintPlaceholderUrl(partId: string): string {
  const zone = inferZone(partId);
  const cached = blueprintSvgCache.get(zone);
  if (cached) return cached;

  let shapeSvg = '';
  if (zone === 'head') {
    shapeSvg =
      '<polygon points="256,118 340,178 326,336 256,386 186,336 172,178" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<ellipse cx="256" cy="396" rx="44" ry="26" fill="#120d09" stroke="#9b7a45" stroke-width="4"/>' +
      '<text x="256" y="256" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="28">V2 KOPF</text>' +
      '<text x="256" y="290" text-anchor="middle" fill="#b99a64" font-family="sans-serif" font-size="18">IN SCHMIEDE</text>';
  } else if (zone === 'torso') {
    shapeSvg =
      '<polygon points="204,96 308,96 392,164 342,418 256,476 170,418 120,164" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<ellipse cx="256" cy="108" rx="52" ry="20" fill="#100b08" stroke="#9b7a45" stroke-width="4"/>' +
      '<text x="256" y="266" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="28">V2 RUMPF</text>' +
      '<text x="256" y="300" text-anchor="middle" fill="#b99a64" font-family="sans-serif" font-size="18">IN SCHMIEDE</text>';
  } else if (zone === 'arms') {
    shapeSvg =
      '<circle cx="118" cy="122" r="42" fill="#140f0b" stroke="#c89f53" stroke-width="4" stroke-dasharray="10 6"/>' +
      '<polygon points="94,148 152,162 124,412 64,394" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<circle cx="394" cy="122" r="42" fill="#140f0b" stroke="#c89f53" stroke-width="4" stroke-dasharray="10 6"/>' +
      '<polygon points="418,148 360,162 388,412 448,394" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<text x="256" y="274" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="24">V2 ARME</text>';
  } else {
    shapeSvg =
      '<polygon points="174,80 338,80 326,154 256,192 186,154" fill="#140f0b" stroke="#c89f53" stroke-width="5" stroke-dasharray="10 6"/>' +
      '<polygon points="184,158 242,188 214,454 136,454" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<polygon points="328,158 270,188 298,454 376,454" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<text x="256" y="138" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="24">V2 BEINE</text>';
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${shapeSvg}</svg>`;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  blueprintSvgCache.set(zone, uri);
  return uri;
}

/**
 * Returns the static local Master-Rig v2 PNG URL in `public/assets/parts/` for ready parts,
 * or a zero-404 Dark-Iron Master-Rig Blueprint SVG data-URI for parts queued in Etappen 2-4.
 */
export function getBundledPartAssetUrl(partId: string): string {
  if (!isBundledMasterRigV2PartAvailable(partId)) {
    return getMasterRigBlueprintPlaceholderUrl(partId);
  }
  const manifestEntry = cachedDocument?.partFiles?.[partId];
  const basePath = manifestEntry?.file
    ? normalizeAssetPath(manifestEntry.file)
    : resolvePublicAssetUrl(`assets/parts/${partId}.png`);
  return `${basePath}?v=${PART_SPRITE_ASSET_VERSION}`;
}

/**
 * Legacy pre-baked static creature cards (`public/assets/creatures/*.png`) were purged;
 * all creatures now composite live on the Master-Rig v2 ChimeraRenderer stage.
 */
export function getBundledCreatureAssetUrl(_uid: string): string | null {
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
 * (rendered dynamically via their `forgedPartIds` in `ChimeraRenderer`).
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
    imageUrl: '',
  }));
}
