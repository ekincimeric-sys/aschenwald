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

import rigSockets34Config from './rigSockets34Config.json';

export type RenderLayer5Id =
  | 'arm_back'
  | 'lower_body'
  | 'torso'
  | 'head'
  | 'arm_front';

/** Version tag for Ashfall Master-Rig v6 (Lossless de-fringed sprites, seamless torso-leg seating, 3D cast shadows & neutral dark Altar). */
export const PART_SPRITE_ASSET_VERSION = 'ashfall-5layer-34-v9-crisp-seamless';

/**
 * Complete 5-Layer 3/4-Right archetypes registered in `rigSockets34Config.json`
 * (`arm_back`, `lower_body`, `torso`, `head`, `arm_front`).
 */
export const MASTER_RIG_V2_COMPLETE_ARCHETYPES: ReadonlySet<string> = new Set(
  Object.keys(rigSockets34Config.active5LayerArchetypes)
);

export const MASTER_RIG_V2_STANDALONE_PARTS: ReadonlySet<string> = new Set([]);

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
  if (MASTER_RIG_V2_STANDALONE_PARTS.has(partId)) {
    return true;
  }
  const parsed = parseCanonicalPartId(partId);
  const slug = parsed?.archetypeId ?? partId.split('_').pop() ?? '';
  return MASTER_RIG_V2_COMPLETE_ARCHETYPES.has(slug);
}

const blueprintSvgCache = new Map<RenderLayer5Id, string>();

function inferZone(partId: string): BodyZoneId {
  if (partId.includes('_head_')) return 'head';
  if (partId.includes('_torso_')) return 'torso';
  if (partId.includes('_arms_')) return 'arms';
  if (partId.includes('_legs_')) return 'legs';
  return 'torso';
}

function zoneToDefaultLayer5(zone: BodyZoneId): RenderLayer5Id {
  if (zone === 'head') return 'head';
  if (zone === 'torso') return 'torso';
  if (zone === 'arms') return 'arm_front';
  return 'lower_body';
}

/**
 * Generates a 0-404 transparent 512x512 3/4-Right Ashfall Sanctum Blueprint SVG data-URI
 * for archetypes queued in Neu-Etappe A/B/C after purging old flat-frontal PNGs.
 */
export function getMasterRigBlueprintPlaceholderUrl(
  partId: string,
  layerOverride?: RenderLayer5Id
): string {
  const layer = layerOverride ?? zoneToDefaultLayer5(inferZone(partId));
  const cached = blueprintSvgCache.get(layer);
  if (cached) return cached;

  let shapeSvg = '';
  if (layer === 'head') {
    shapeSvg =
      '<polygon points="266,114 348,172 336,334 264,390 192,338 180,178" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<ellipse cx="260" cy="402" rx="42" ry="24" fill="#120d09" stroke="#9b7a45" stroke-width="4"/>' +
      '<text x="264" y="254" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="25">3/4 KOPF</text>' +
      '<text x="264" y="286" text-anchor="middle" fill="#b99a64" font-family="sans-serif" font-size="16">ALTAR-RIG</text>';
  } else if (layer === 'torso') {
    shapeSvg =
      '<polygon points="208,96 316,102 390,168 340,418 254,474 172,414 128,162" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<ellipse cx="264" cy="110" rx="50" ry="19" fill="#100b08" stroke="#9b7a45" stroke-width="4"/>' +
      '<text x="260" y="264" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="25">3/4 RUMPF</text>' +
      '<text x="260" y="296" text-anchor="middle" fill="#b99a64" font-family="sans-serif" font-size="16">ALTAR-RIG</text>';
  } else if (layer === 'arm_back') {
    shapeSvg =
      '<circle cx="196" cy="144" r="38" fill="#120d09" stroke="#9b7a45" stroke-width="4" stroke-dasharray="9 6"/>' +
      '<polygon points="184,166 244,158 342,358 286,386" fill="#17120d" fill-opacity="0.72" stroke="#9b7a45" stroke-width="4" stroke-dasharray="10 7"/>';
  } else if (layer === 'arm_front') {
    shapeSvg =
      '<circle cx="222" cy="144" r="42" fill="#140f0b" stroke="#c89f53" stroke-width="4" stroke-dasharray="10 6"/>' +
      '<polygon points="190,168 258,174 282,406 212,414" fill="#1b1510" fill-opacity="0.84" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<text x="238" y="296" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="20">3/4 ARM</text>';
  } else {
    shapeSvg =
      '<polygon points="176,84 334,88 324,156 254,194 186,154" fill="#140f0b" stroke="#c89f53" stroke-width="5" stroke-dasharray="10 6"/>' +
      '<polygon points="182,160 242,190 226,452 152,452" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<polygon points="324,160 268,190 316,446 386,446" fill="#1b1510" fill-opacity="0.82" stroke="#c89f53" stroke-width="5" stroke-dasharray="12 7"/>' +
      '<text x="256" y="138" text-anchor="middle" fill="#ebd096" font-family="serif" font-weight="bold" font-size="22">3/4 BEINE</text>';
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${shapeSvg}</svg>`;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  blueprintSvgCache.set(layer, uri);
  return uri;
}

/**
 * Resolves the exact 5-layer 3/4-Right PNG URL (`arm_back`, `lower_body`, `torso`, `head`, `arm_front`)
 * for active Ashfall Master-Rig v3 archetypes, or a zero-404 Sanctum Blueprint SVG for queued species.
 */
export function getBundled5LayerAssetUrl(
  partId: string,
  layer: RenderLayer5Id
): string {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed || !isBundledMasterRigV2PartAvailable(partId)) {
    return getMasterRigBlueprintPlaceholderUrl(partId, layer);
  }
  const fileName = `part_${parsed.raceSlug}_${layer}_${parsed.archetypeId}.png`;
  const basePath = resolvePublicAssetUrl(`assets/parts/${fileName}`);
  return `${basePath}?v=${PART_SPRITE_ASSET_VERSION}`;
}

/**
 * Returns the static local PNG URL in `public/assets/parts/` for the 4 Altar UI slot cards
 * (`head` -> `head`, `torso` -> `torso`, `arms` -> `arm_front`, `legs` -> `lower_body`),
 * or a zero-404 Sanctum Blueprint SVG for archetypes queued in Neu-Etappe A/B/C.
 */
export function getBundledPartAssetUrl(partId: string): string {
  const parsed = parseCanonicalPartId(partId);
  if (!parsed || !isBundledMasterRigV2PartAvailable(partId)) {
    return getMasterRigBlueprintPlaceholderUrl(partId);
  }
  const layer = zoneToDefaultLayer5(parsed.zone);
  return getBundled5LayerAssetUrl(partId, layer);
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
