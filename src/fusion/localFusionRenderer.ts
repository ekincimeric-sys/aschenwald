import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import {
  getBundled5LayerAssetUrl,
  getBundledPartAssetUrl,
  isBundledMasterRigV2PartAvailable,
} from './gameAssetsLoader';
import rigSockets34Config from './rigSockets34Config.json';

export const FUSION_CANVAS_SIZE = 512;

export type ChimeraFacingDirection = 'right' | 'left';

export type ChimeraShaderOverlay =
  | 'none'
  | 'rarity_4star'
  | 'rarity_5star'
  | 'status_poison'
  | 'status_burn'
  | 'status_aegis';

export interface OpaqueBounds {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface StageBoxRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export type LegLocomotionType =
  | 'biped'
  | 'biped_34'
  | 'arachnid_insect'
  | 'arachnid_walker_34'
  | 'hover_insect'
  | 'hover_rings_smoke_34'
  | 'quadruped_centaur'
  | 'quadruped_centaur_34'
  | 'tracked_mech'
  | 'tracked_crawler_34'
  | 'serpentine_tailed'
  | 'serpentine_naga_34'
  | 'root_canopy_34'
  | 'tentacle_mantle_34';

export interface LegRigConfig {
  locomotion: LegLocomotionType;
  rimTopY?: number;
  bowlBottomY?: number;
  waistSocketX?: number;
  waistSocketY?: number;
  waistSocketWidth?: number;
  hipSocketX: number;
  hipSocketY: number;
  cupOuterWidth: number;
  naturalHipStageWidth?: number;
  legHeightBelowHip?: number;
  massMultiplier: number;
  stageScale: number;
  collarTaper?: number;
  isHovering?: boolean;
}

export interface TorsoHeadMountSocket34 {
  x: number;
  y: number;
  backRimY: number;
  frontLipY: number;
  holeWidth: number;
  rimWidth: number;
}

export interface TorsoSocketConfig34 {
  stageScale: number;
  stageBox?: StageBoxRect;
  anatomicalSpineH512?: number;
  coreShoulderWidth512?: number;
  neckCollarSocket: { x: number; y: number; width?: number };
  headMountSocket?: TorsoHeadMountSocket34;
  frontShoulderSocket: { x: number; y: number; radius?: number };
  backShoulderSocket: { x: number; y: number };
  waistPlug: { x: number; seatY: number; tipY: number; width: number };
}

export interface HeadSocketConfig34 {
  neckPlugX: number;
  neckPlugY: number;
  neckBaseWidth?: number;
  skullCoreH512?: number;
  skullCoreW512?: number;
  stageScale?: number;
  stageBox?: StageBoxRect;
  isFloating?: boolean;
  drapingFront?: boolean;
}

export interface ArmSocketConfig34 {
  shoulderSocketX: number;
  shoulderSocketY: number;
  stageScale: number;
}

export interface LoadedPartSprite {
  partId: string;
  zone: BodyZoneId;
  src: string;
  img: HTMLImageElement;
  bounds: OpaqueBounds;
  opaqueBounds: OpaqueBounds;
  isMasterRig: boolean;
  legRigConfig?: LegRigConfig;
  headSocketConfig?: HeadSocketConfig34;
  torsoSocketConfig?: TorsoSocketConfig34;
  armFrontSocketConfig?: ArmSocketConfig34;
  armBackSocketConfig?: ArmSocketConfig34;
  stageBoxOverride?: StageBoxRect;
  isFloatingHead?: boolean;
  isHeroFirstPure1to1?: boolean;
  armFrontPlacement?: StageBoxRect;
  backArmSrc?: string;
  backArmImg?: HTMLImageElement;
  backArmOpaqueBounds?: OpaqueBounds;
  armBackPlacement?: StageBoxRect;
}

interface ArchetypeSocketEntry34 {
  raceSlug: string;
  mood?: string;
  locomotion?: LegLocomotionType;
  isHeroFirstPure1to1?: boolean;
  head?: HeadSocketConfig34;
  torso?: Partial<TorsoSocketConfig34> & { stageBox?: StageBoxRect };
  arm_back?: ArmSocketConfig34;
  arm_front?: ArmSocketConfig34;
  lower_body?: {
    locomotion: LegLocomotionType;
    rimTopY?: number;
    bowlBottomY?: number;
    waistSocketX?: number;
    waistSocketY?: number;
    waistSocketWidth?: number;
    hipSocketX: number;
    hipSocketY: number;
    cupOuterWidth: number;
    naturalHipStageWidth?: number;
    legHeightBelowHip?: number;
    massMultiplier: number;
    collarTaper?: number;
    isHovering?: boolean;
  };
}

const ACTIVE_34_ARCHETYPES = rigSockets34Config.active5LayerArchetypes as unknown as Record<
  string,
  ArchetypeSocketEntry34
>;

export const MASTER_RIG_ARCHETYPES: ReadonlySet<string> = new Set(
  Object.keys(ACTIVE_34_ARCHETYPES)
);

export const CANONICAL_COLLAR_STAGE_X = 256;
export const CANONICAL_COLLAR_STAGE_Y = 174;
export const TARGET_HIP_SOCKET_STAGE_X = rigSockets34Config.stageReceivers34.hipPelvis.x;
export const TARGET_HIP_SOCKET_STAGE_Y = rigSockets34Config.stageReceivers34.hipPelvis.y;

const BASE_PELVIS_COLLAR_STAGE_WIDTH =
  rigSockets34Config.stageReceivers34.basePelvisCollarStageWidth;

function computeCollarNormalizedLegScale(
  waistSocketWidth512: number,
  massMultiplier: number,
  targetWaistStageWidth = BASE_PELVIS_COLLAR_STAGE_WIDTH
): number {
  return (targetWaistStageWidth / Math.max(54, waistSocketWidth512)) * massMultiplier;
}

export function getArchetypeSocketEntry34(
  partId: string
): ArchetypeSocketEntry34 | undefined {
  const slug = partId.split('_').pop() ?? '';
  return ACTIVE_34_ARCHETYPES[slug];
}

export function getMasterRigLegConfig(partId: string): LegRigConfig | undefined {
  const entry = getArchetypeSocketEntry34(partId);
  if (entry?.lower_body) {
    const lb = entry.lower_body;
    const sockX = lb.waistSocketX ?? lb.hipSocketX;
    const sockY = lb.waistSocketY ?? lb.hipSocketY;
    const sockW = lb.waistSocketWidth ?? lb.cupOuterWidth;
    return {
      locomotion: lb.locomotion,
      rimTopY: lb.rimTopY,
      bowlBottomY: lb.bowlBottomY,
      waistSocketX: sockX,
      waistSocketY: sockY,
      waistSocketWidth: sockW,
      hipSocketX: sockX,
      hipSocketY: sockY,
      cupOuterWidth: sockW,
      naturalHipStageWidth: lb.naturalHipStageWidth,
      legHeightBelowHip: lb.legHeightBelowHip,
      massMultiplier: lb.massMultiplier,
      stageScale: computeCollarNormalizedLegScale(sockW, lb.massMultiplier),
      collarTaper: lb.collarTaper,
      isHovering: Boolean(lb.isHovering),
    };
  }
  const fallbackScale =
    rigSockets34Config.stageBoxes34.lower_body_biped.dw / FUSION_CANVAS_SIZE;
  return {
    locomotion: 'biped_34',
    waistSocketX: 254,
    waistSocketY: 116,
    waistSocketWidth: 164,
    hipSocketX: 254,
    hipSocketY: 116,
    cupOuterWidth: 164,
    naturalHipStageWidth: BASE_PELVIS_COLLAR_STAGE_WIDTH,
    massMultiplier: 1.0,
    stageScale: fallbackScale,
  };
}

export function computeLegRigPlacement(
  cfg: LegRigConfig,
  waistReceiver?: { x: number; seatY: number; width: number },
  upperArmSpanStageW?: number
): StageBoxRect {
  const isCentaurQuad =
    cfg.locomotion === 'quadruped_centaur_34' ||
    cfg.locomotion === 'quadruped_centaur';
  const isQuadOrWideMount =
    isCentaurQuad ||
    cfg.locomotion === 'arachnid_walker_34' ||
    cfg.locomotion === 'arachnid_insect' ||
    cfg.locomotion === 'tracked_crawler_34' ||
    cfg.locomotion === 'tracked_mech';

  const socketW512 = Math.max(54, cfg.waistSocketWidth ?? cfg.cupOuterWidth);

  let targetWaistW = waistReceiver
    ? isQuadOrWideMount
      ? 0.62 * waistReceiver.width + 0.38 * BASE_PELVIS_COLLAR_STAGE_WIDTH
      : 0.45 * waistReceiver.width + 0.55 * BASE_PELVIS_COLLAR_STAGE_WIDTH
    : BASE_PELVIS_COLLAR_STAGE_WIDTH;

  // When massive wide arms (e.g. Silberrücken Korgath) sit on a narrower torso, couple up to +14%
  // extra centaur/walker stance mass so quadrupeds never shrink into ponies beneath giant arms.
  if (isQuadOrWideMount && upperArmSpanStageW && upperArmSpanStageW > 235) {
    const armMassBoost = Math.max(
      1.0,
      Math.min(1.15, Math.pow(upperArmSpanStageW / 235, 0.42))
    );
    targetWaistW *= armMassBoost;
  }

  let scale = waistReceiver
    ? computeCollarNormalizedLegScale(socketW512, cfg.massMultiplier, targetWaistW)
    : cfg.stageScale;

  if (isCentaurQuad && cfg.legHeightBelowHip && cfg.legHeightBelowHip > 80) {
    const minQuadStandH = waistReceiver
      ? Math.max(244, 2.12 * targetWaistW)
      : 244;
    const maxQuadStandH = 372;
    const minScaleByH = minQuadStandH / cfg.legHeightBelowHip;
    const maxScaleByH = maxQuadStandH / cfg.legHeightBelowHip;
    scale = Math.max(scale, Math.min(minScaleByH, scale * 1.34));
    scale = Math.min(scale, maxScaleByH);
  }

  const sockX = cfg.waistSocketX ?? cfg.hipSocketX;
  const sockY = cfg.waistSocketY ?? cfg.hipSocketY;
  const rx = waistReceiver ? waistReceiver.x : TARGET_HIP_SOCKET_STAGE_X;
  // Subtle +3.5 stage-unit Y immersion seats the torso belt cleanly past the darkened socket rim
  const ry = (waistReceiver ? waistReceiver.seatY : TARGET_HIP_SOCKET_STAGE_Y) + 3.5;
  const dw = Math.round(FUSION_CANVAS_SIZE * scale);
  const dh = dw;
  const dx = Math.round(rx - sockX * scale);
  const dy = Math.round(ry - sockY * scale);
  return { dx, dy, dw, dh };
}

export function computeArmSocketPlacement34(
  partId: string,
  layer: 'arm_back' | 'arm_front',
  shoulderReceiverOverride?: { x: number; y: number },
  upperBodyScale = 1.0
): StageBoxRect {
  const entry = getArchetypeSocketEntry34(partId);
  const armCfg = entry?.[layer];
  const receiver =
    shoulderReceiverOverride ??
    (layer === 'arm_back'
      ? rigSockets34Config.stageReceivers34.backShoulder
      : rigSockets34Config.stageReceivers34.frontShoulder);

  if (armCfg) {
    const s = armCfg.stageScale * upperBodyScale;
    const dw = Math.round(FUSION_CANVAS_SIZE * s);
    const dh = dw;
    const dx = Math.round(receiver.x - armCfg.shoulderSocketX * s);
    const dy = Math.round(receiver.y - armCfg.shoulderSocketY * s);
    return { dx, dy, dw, dh };
  }

  return layer === 'arm_back'
    ? rigSockets34Config.stageBoxes34.arm_back
    : rigSockets34Config.stageBoxes34.arm_front;
}

export function isMasterRigPartId(_partId: string, _zone?: BodyZoneId): boolean {
  return true;
}

export const MASTER_RIG_STAGE_BOXES: Record<BodyZoneId, StageBoxRect> = {
  legs: rigSockets34Config.stageBoxes34.lower_body_biped,
  torso: rigSockets34Config.stageBoxes34.torso,
  arms: rigSockets34Config.stageBoxes34.arm_front,
  head: rigSockets34Config.stageBoxes34.head,
};

const decodedSpriteCache = new Map<string, LoadedPartSprite>();
const inflightDecodeCache = new Map<string, Promise<LoadedPartSprite | null>>();

function inferZoneFromPartId(partId: string): BodyZoneId {
  if (partId.includes('_head_')) return 'head';
  if (partId.includes('_torso_')) return 'torso';
  if (partId.includes('_arms_')) return 'arms';
  if (partId.includes('_legs_')) return 'legs';
  return 'torso';
}

/** Measures tight alpha > 20 bounding box on a 512x512 PNG once at decode time for Auto-Fit centering. */
function measureImageTightBounds(img: HTMLImageElement): OpaqueBounds {
  const w = FUSION_CANVAS_SIZE;
  const h = FUSION_CANVAS_SIZE;
  if (typeof document === 'undefined') {
    return { sx: 18, sy: 18, sw: 476, sh: 476 };
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { sx: 18, sy: 18, sw: 476, sh: 476 };
  }
  try {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      const rowOffset = y * w;
      for (let x = 0; x < w; x++) {
        if (data[(rowOffset + x) * 4 + 3] > 20) {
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
      return { sx: 18, sy: 18, sw: 476, sh: 476 };
    }
    return {
      sx: minX,
      sy: minY,
      sw: Math.max(8, maxX - minX + 1),
      sh: Math.max(8, maxY - minY + 1),
    };
  } catch {
    c.width = 1;
    c.height = 1;
    return { sx: 18, sy: 18, sw: 476, sh: 476 };
  }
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

export async function preloadPartSprite(
  partId: string,
  preferredUrl?: string | null,
  explicitZone?: BodyZoneId
): Promise<LoadedPartSprite | null> {
  const zone = explicitZone ?? inferZoneFromPartId(partId);
  const hasNative5Layer = isBundledMasterRigV2PartAvailable(partId);
  const src =
    hasNative5Layer || !preferredUrl
      ? zone === 'arms'
        ? getBundled5LayerAssetUrl(partId, 'arm_front')
        : zone === 'legs'
          ? getBundled5LayerAssetUrl(partId, 'lower_body')
          : getBundledPartAssetUrl(partId)
      : preferredUrl;

  const legRigConfig = zone === 'legs' ? getMasterRigLegConfig(partId) : undefined;
  const socketEntry = getArchetypeSocketEntry34(partId);
  const cacheKey =
    hasNative5Layer || !preferredUrl ? partId : `${partId}::${preferredUrl.slice(0, 64)}`;

  const existing = decodedSpriteCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const inflight = inflightDecodeCache.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const buildEntry = (
    img: HTMLImageElement,
    finalSrc: string,
    backArmImg?: HTMLImageElement | null,
    backArmUrl?: string
  ): LoadedPartSprite => {
    const isFloatingHead = Boolean(zone === 'head' && socketEntry?.head?.isFloating);
    const isHeroFirstPure1to1 = Boolean(socketEntry?.isHeroFirstPure1to1);
    const headSocketConfig = zone === 'head' ? socketEntry?.head : undefined;
    const rawTorso = zone === 'torso' ? socketEntry?.torso : undefined;
    const torsoSocketConfig: TorsoSocketConfig34 | undefined =
      rawTorso &&
      typeof rawTorso.stageScale === 'number' &&
      rawTorso.neckCollarSocket &&
      rawTorso.frontShoulderSocket &&
      rawTorso.backShoulderSocket &&
      rawTorso.waistPlug
        ? {
            stageScale: rawTorso.stageScale,
            stageBox: rawTorso.stageBox,
            anatomicalSpineH512: rawTorso.anatomicalSpineH512,
            coreShoulderWidth512: rawTorso.coreShoulderWidth512,
            neckCollarSocket: rawTorso.neckCollarSocket,
            headMountSocket: (
              rawTorso as { headMountSocket?: TorsoHeadMountSocket34 }
            ).headMountSocket,
            frontShoulderSocket: rawTorso.frontShoulderSocket,
            backShoulderSocket: rawTorso.backShoulderSocket,
            waistPlug: rawTorso.waistPlug,
          }
        : undefined;

    const stageBoxOverride =
      zone === 'head'
        ? socketEntry?.head?.stageBox
        : zone === 'torso'
          ? socketEntry?.torso?.stageBox
          : undefined;

    let backArmOpaqueBounds: OpaqueBounds | undefined;
    let armBackPlacement: StageBoxRect | undefined;
    let armFrontPlacement: StageBoxRect | undefined;
    let armFrontSocketConfig: ArmSocketConfig34 | undefined;
    let armBackSocketConfig: ArmSocketConfig34 | undefined;

    if (zone === 'arms') {
      armFrontSocketConfig = socketEntry?.arm_front;
      armBackSocketConfig = socketEntry?.arm_back;
      armFrontPlacement = computeArmSocketPlacement34(partId, 'arm_front');
      armBackPlacement = computeArmSocketPlacement34(partId, 'arm_back');
      if (backArmImg) {
        backArmOpaqueBounds = measureImageTightBounds(backArmImg);
      }
    }

    return {
      partId,
      zone,
      src: finalSrc,
      img,
      bounds: { sx: 0, sy: 0, sw: FUSION_CANVAS_SIZE, sh: FUSION_CANVAS_SIZE },
      opaqueBounds:
        (zone === 'head'
          ? (socketEntry?.head as { opaqueBounds512?: OpaqueBounds } | undefined)?.opaqueBounds512
          : zone === 'torso'
            ? (socketEntry?.torso as { opaqueBounds512?: OpaqueBounds } | undefined)?.opaqueBounds512
            : zone === 'arms'
              ? (socketEntry?.arm_front as { opaqueBounds512?: OpaqueBounds } | undefined)?.opaqueBounds512
              : (socketEntry?.lower_body as { opaqueBounds512?: OpaqueBounds } | undefined)?.opaqueBounds512) ??
        measureImageTightBounds(img),
      isMasterRig: true,
      legRigConfig,
      headSocketConfig,
      torsoSocketConfig,
      armFrontSocketConfig,
      armBackSocketConfig,
      stageBoxOverride,
      isFloatingHead,
      isHeroFirstPure1to1,
      armFrontPlacement,
      backArmSrc: backArmImg ? backArmUrl : undefined,
      backArmImg: backArmImg ?? undefined,
      backArmOpaqueBounds:
        (zone === 'arms'
          ? (socketEntry?.arm_back as { opaqueBounds512?: OpaqueBounds } | undefined)?.opaqueBounds512
          : undefined) ?? backArmOpaqueBounds,
      armBackPlacement,
    };
  };

  const backArmTargetUrl =
    zone === 'arms' ? getBundled5LayerAssetUrl(partId, 'arm_back') : undefined;

  const promise = (async (): Promise<LoadedPartSprite | null> => {
    try {
      const [img, backArmImg] = await Promise.all([
        loadHtmlImage(src),
        backArmTargetUrl
          ? loadHtmlImage(backArmTargetUrl).catch(() => null)
          : Promise.resolve(null),
      ]);
      const entry = buildEntry(img, src, backArmImg, backArmTargetUrl);
      decodedSpriteCache.set(cacheKey, entry);
      decodedSpriteCache.set(partId, entry);
      return entry;
    } catch {
      return null;
    } finally {
      inflightDecodeCache.delete(cacheKey);
    }
  })();

  inflightDecodeCache.set(cacheKey, promise);
  return promise;
}

interface AutoFitTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  minLeft?: number;
  maxRight?: number;
  maxBottom?: number;
}

const autoFitCache = new Map<string, AutoFitTransform>();

export function clearDecodedPartSpriteCache(): void {
  decodedSpriteCache.clear();
  inflightDecodeCache.clear();
  autoFitCache.clear();
}

export const CHIMERA_LAYER_SLOTS: Record<
  BodyZoneId,
  { x: number; y: number; w: number; h: number }
> = {
  legs: { x: 120, y: 274, w: 272, h: 204 },
  arms: { x: 26, y: 146, w: 460, h: 214 },
  torso: { x: 132, y: 144, w: 248, h: 198 },
  head: { x: 162, y: 34, w: 188, h: 158 },
};

export const CHIMERA_DRAW_ORDER: readonly BodyZoneId[] = [
  'legs',
  'arms',
  'torso',
  'head',
];

export interface Pure1to1DomLayer {
  id: 'arm_back' | 'lower_body' | 'torso' | 'head' | 'arm_front';
  src: string;
  leftPct: number;
  topPct: number;
  sizePct: number;
  originXPct: number;
  originYPct: number;
}

export interface Pure1to1GroundShadow {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  opacity: number;
}

export interface Pure1to1StagePresentation {
  layers: Pure1to1DomLayer[];
  lowerBodyLayer: Pure1to1DomLayer | null;
  upperBodyLayers: Pure1to1DomLayer[];
  upperBodyOrigin: { xPct: number; yPct: number };
  groundShadow: Pure1to1GroundShadow | null;
}

interface ResolvedPureLayerPlacement {
  id: Pure1to1DomLayer['id'];
  src: string;
  img: HTMLImageElement;
  opaqueBounds: OpaqueBounds;
  dx: number;
  dy: number;
  dw: number;
  originXPct: number;
  originYPct: number;
}

interface ResolvedPureStageAssembly {
  layers: ResolvedPureLayerPlacement[];
  autoFit: AutoFitTransform;
  isHovering: boolean;
  waistWorld: { x: number; seatY: number; width: number };
}

/**
 * Rig-v7.1 Hard 1:7.8 Head-to-Torso Proportion Clamp:
 * Guarantees the anatomical skull/face core sits strictly within 38%..44.5% of pure torso spine height
 * and <= 61% of pure torso shoulder width (excluding armor wings/smoke), eliminating all Bobbleheads!
 */
function computeClampedHeadScaleV71(
  hCfg: HeadSocketConfig34,
  tCfg?: TorsoSocketConfig34
): number {
  const rawScale = hCfg.stageScale ?? 0.285;
  if (!tCfg) return rawScale;

  const baseTs = tCfg.stageScale;
  const spineH512 =
    tCfg.anatomicalSpineH512 ??
    Math.max(120, tCfg.waistPlug.seatY - tCfg.neckCollarSocket.y);
  const coreShW512 = tCfg.coreShoulderWidth512 ?? 240;

  const baseSpineH = Math.max(88, spineH512 * baseTs);
  const baseCoreShW = Math.max(84, coreShW512 * baseTs);
  const skullH = Math.max(85, hCfg.skullCoreH512 ?? 160);
  const skullW = Math.max(80, hCfg.skullCoreW512 ?? 150);

  const minHs = (0.38 * baseSpineH) / skullH;
  const maxHsH = (0.445 * baseSpineH) / skullH;
  const maxHsW = (0.61 * baseCoreShW) / skullW;
  const maxHs = Math.max(minHs, Math.min(maxHsH, maxHsW));
  return Math.max(minHs, Math.min(rawScale, maxHs));
}

/**
 * Rig-v7.1 Harmonious Hip-Coupled upperBodyGroup Scale (`0.88x .. 1.15x`):
 * Uniformly scales `torso + head + arm_front + arm_back` to match the equipped lower body's natural hip width!
 */
function computeHipCoupledUpperScaleV71(
  tCfg?: TorsoSocketConfig34,
  lCfg?: LegRigConfig
): number {
  if (!tCfg || !lCfg) return 1.0;
  const baseTorsoWaistW = Math.max(52, tCfg.waistPlug.width * tCfg.stageScale);
  const legNatHipW = lCfg.naturalHipStageWidth ?? BASE_PELVIS_COLLAR_STAGE_WIDTH;
  const coupled = Math.pow(legNatHipW / baseTorsoWaistW, 0.65);
  return Math.max(0.88, Math.min(1.15, coupled));
}

function resolvePure1to1StageAssembly(
  sprites: Record<BodyZoneId, LoadedPartSprite | null>
): ResolvedPureStageAssembly {
  const equippedTorsoCfg = sprites.torso?.torsoSocketConfig;
  const equippedLegCfg = sprites.legs?.legRigConfig;
  const upperBodyScale = computeHipCoupledUpperScaleV71(
    equippedTorsoCfg,
    equippedLegCfg
  );

  let torsoWorldBox: StageBoxRect | undefined;
  let headMountWorld = {
    x: CANONICAL_COLLAR_STAGE_X,
    y: CANONICAL_COLLAR_STAGE_Y,
    backRimY: CANONICAL_COLLAR_STAGE_Y - 5.5,
    frontLipY: CANONICAL_COLLAR_STAGE_Y + 6.5,
  };
  let frontShoulderWorld = {
    x: rigSockets34Config.stageReceivers34.frontShoulder.x,
    y: rigSockets34Config.stageReceivers34.frontShoulder.y,
  };
  let backShoulderWorld = {
    x: rigSockets34Config.stageReceivers34.backShoulder.x,
    y: rigSockets34Config.stageReceivers34.backShoulder.y,
  };
  let waistWorld = {
    x: TARGET_HIP_SOCKET_STAGE_X,
    seatY: TARGET_HIP_SOCKET_STAGE_Y,
    width: BASE_PELVIS_COLLAR_STAGE_WIDTH,
  };

  if (equippedTorsoCfg) {
    const ts = equippedTorsoCfg.stageScale * upperBodyScale;
    const tDw = Math.round(FUSION_CANVAS_SIZE * ts);
    const tDx = Math.round(
      CANONICAL_COLLAR_STAGE_X - equippedTorsoCfg.neckCollarSocket.x * ts
    );
    const tDy = Math.round(
      CANONICAL_COLLAR_STAGE_Y - equippedTorsoCfg.neckCollarSocket.y * ts
    );
    torsoWorldBox = { dx: tDx, dy: tDy, dw: tDw, dh: tDw };
    const collarX = tDx + equippedTorsoCfg.neckCollarSocket.x * ts;
    const collarY = tDy + equippedTorsoCfg.neckCollarSocket.y * ts;
    const hm = equippedTorsoCfg.headMountSocket;
    if (hm) {
      headMountWorld = {
        x: tDx + hm.x * ts,
        y: tDy + hm.y * ts,
        backRimY: tDy + hm.backRimY * ts,
        frontLipY: tDy + hm.frontLipY * ts,
      };
    } else {
      headMountWorld = {
        x: collarX,
        y: collarY,
        backRimY: collarY - 5.5,
        frontLipY: collarY + 6.5,
      };
    }
    frontShoulderWorld = {
      x: tDx + equippedTorsoCfg.frontShoulderSocket.x * ts,
      y: tDy + equippedTorsoCfg.frontShoulderSocket.y * ts,
    };
    backShoulderWorld = {
      x: tDx + equippedTorsoCfg.backShoulderSocket.x * ts,
      y: tDy + equippedTorsoCfg.backShoulderSocket.y * ts,
    };
    waistWorld = {
      x: tDx + equippedTorsoCfg.waistPlug.x * ts,
      seatY: tDy + equippedTorsoCfg.waistPlug.seatY * ts,
      width: equippedTorsoCfg.waistPlug.width * ts,
    };
  }

  let upperArmSpanStageW: number | undefined;
  if (sprites.arms) {
    const afBox = computeArmSocketPlacement34(
      sprites.arms.partId,
      'arm_front',
      equippedTorsoCfg ? frontShoulderWorld : undefined,
      upperBodyScale
    );
    const afS = afBox.dw / FUSION_CANVAS_SIZE;
    let armLeft = afBox.dx + sprites.arms.opaqueBounds.sx * afS;
    let armRight =
      afBox.dx + (sprites.arms.opaqueBounds.sx + sprites.arms.opaqueBounds.sw) * afS;
    if (sprites.arms.backArmOpaqueBounds) {
      const abBox = computeArmSocketPlacement34(
        sprites.arms.partId,
        'arm_back',
        equippedTorsoCfg ? backShoulderWorld : undefined,
        upperBodyScale
      );
      const abS = abBox.dw / FUSION_CANVAS_SIZE;
      const abL = abBox.dx + sprites.arms.backArmOpaqueBounds.sx * abS;
      const abR =
        abBox.dx +
        (sprites.arms.backArmOpaqueBounds.sx + sprites.arms.backArmOpaqueBounds.sw) * abS;
      if (abL < armLeft) armLeft = abL;
      if (abR > armRight) armRight = abR;
    }
    upperArmSpanStageW = armRight - armLeft;
  }

  const byZone: Partial<Record<BodyZoneId, ResolvedPureLayerPlacement>> = {};
  let backArmLayer: ResolvedPureLayerPlacement | null = null;

  for (const zone of CHIMERA_DRAW_ORDER) {
    const sprite = sprites[zone];
    if (!sprite) continue;

    let box: StageBoxRect;
    let originXPct = 50;
    let originYPct = 50;

    if (zone === 'torso' && torsoWorldBox) {
      box = torsoWorldBox;
      if (equippedTorsoCfg) {
        originXPct = (equippedTorsoCfg.waistPlug.x / FUSION_CANVAS_SIZE) * 100;
        originYPct = (equippedTorsoCfg.waistPlug.seatY / FUSION_CANVAS_SIZE) * 100;
      }
    } else if (
      zone === 'head' &&
      sprite.headSocketConfig &&
      typeof sprite.headSocketConfig.stageScale === 'number'
    ) {
      const hCfg = sprite.headSocketConfig;
      const baseHs = computeClampedHeadScaleV71(hCfg, equippedTorsoCfg);
      const hs = baseHs * upperBodyScale;
      const hDw = Math.round(FUSION_CANVAS_SIZE * hs);
      const targetNeckWy = sprite.isHeroFirstPure1to1
        ? headMountWorld.y
        : hCfg.isFloating
          ? headMountWorld.frontLipY + 1.5
          : Math.max(headMountWorld.backRimY + 3.8, headMountWorld.frontLipY - 4.2);
      box = {
        dx: Math.round(headMountWorld.x - hCfg.neckPlugX * hs),
        dy: Math.round(targetNeckWy - hCfg.neckPlugY * hs),
        dw: hDw,
        dh: hDw,
      };
      originXPct = (hCfg.neckPlugX / FUSION_CANVAS_SIZE) * 100;
      originYPct = (hCfg.neckPlugY / FUSION_CANVAS_SIZE) * 100;
    } else if (zone === 'legs' && sprite.legRigConfig) {
      box = computeLegRigPlacement(
        sprite.legRigConfig,
        equippedTorsoCfg ? waistWorld : undefined,
        upperArmSpanStageW
      );
      const sockX = sprite.legRigConfig.waistSocketX ?? sprite.legRigConfig.hipSocketX;
      originXPct = (sockX / FUSION_CANVAS_SIZE) * 100;
      originYPct = 96;
    } else if (zone === 'arms') {
      box = computeArmSocketPlacement34(
        sprite.partId,
        'arm_front',
        equippedTorsoCfg ? frontShoulderWorld : undefined,
        upperBodyScale
      );
      if (sprite.armFrontSocketConfig) {
        originXPct =
          (sprite.armFrontSocketConfig.shoulderSocketX / FUSION_CANVAS_SIZE) * 100;
        originYPct =
          (sprite.armFrontSocketConfig.shoulderSocketY / FUSION_CANVAS_SIZE) * 100;
      }
    } else if (sprite.stageBoxOverride) {
      box = sprite.stageBoxOverride;
    } else {
      box = MASTER_RIG_STAGE_BOXES[zone];
    }

    const layerId: Pure1to1DomLayer['id'] =
      zone === 'legs'
        ? 'lower_body'
        : zone === 'torso'
          ? 'torso'
          : zone === 'head'
            ? 'head'
            : 'arm_front';

    byZone[zone] = {
      id: layerId,
      src: sprite.src,
      img: sprite.img,
      opaqueBounds: sprite.opaqueBounds,
      dx: box.dx,
      dy: box.dy,
      dw: box.dw,
      originXPct,
      originYPct,
    };

    if (
      zone === 'arms' &&
      sprite.backArmImg &&
      sprite.backArmOpaqueBounds &&
      sprite.backArmSrc
    ) {
      const bBox = computeArmSocketPlacement34(
        sprite.partId,
        'arm_back',
        equippedTorsoCfg ? backShoulderWorld : undefined,
        upperBodyScale
      );
      const bOriginX = sprite.armBackSocketConfig
        ? (sprite.armBackSocketConfig.shoulderSocketX / FUSION_CANVAS_SIZE) * 100
        : 32;
      const bOriginY = sprite.armBackSocketConfig
        ? (sprite.armBackSocketConfig.shoulderSocketY / FUSION_CANVAS_SIZE) * 100
        : 22;
      backArmLayer = {
        id: 'arm_back',
        src: sprite.backArmSrc,
        img: sprite.backArmImg,
        opaqueBounds: sprite.backArmOpaqueBounds,
        dx: bBox.dx,
        dy: bBox.dy,
        dw: bBox.dw,
        originXPct: bOriginX,
        originYPct: bOriginY,
      };
    }
  }

  // Deterministic Rig-v7.1 parent-child paint order:
  // Stationary `lower_body` underneath unified `upperBodyGroup` (`arm_back` -> `torso` -> `head` -> `arm_front`)
  const ordered: ResolvedPureLayerPlacement[] = [];
  if (byZone.legs) ordered.push(byZone.legs);
  if (backArmLayer) ordered.push(backArmLayer);
  if (byZone.torso) ordered.push(byZone.torso);
  if (byZone.head) ordered.push(byZone.head);
  if (byZone.arms) ordered.push(byZone.arms);

  const isHovering = Boolean(sprites.legs?.legRigConfig?.isHovering);
  const comboKey = `pure1to1_v71_sock2|${sprites.head?.partId ?? '-'}|${sprites.torso?.partId ?? '-'}|${sprites.arms?.partId ?? '-'}|${sprites.legs?.partId ?? '-'}`;
  let autoFit = autoFitCache.get(comboKey);
  if (!autoFit) {
    if (ordered.length === 0) {
      autoFit = { scale: 1, offsetX: 0, offsetY: 0 };
    } else {
      let minLeft = Infinity;
      let minTop = Infinity;
      let maxRight = -Infinity;
      let maxBottom = -Infinity;

      for (const p of ordered) {
        const ob = p.opaqueBounds;
        const s = p.dw / FUSION_CANVAS_SIZE;
        const zl = p.dx + ob.sx * s;
        const zt = p.dy + ob.sy * s;
        const zr = p.dx + (ob.sx + ob.sw) * s;
        const zb = p.dy + (ob.sy + ob.sh) * s;
        if (zl < minLeft) minLeft = zl;
        if (zt < minTop) minTop = zt;
        if (zr > maxRight) maxRight = zr;
        if (zb > maxBottom) maxBottom = zb;
      }

      const SAFE_LEFT = 16;
      const SAFE_RIGHT = 496;
      const SAFE_TOP = 18;
      const SAFE_BOTTOM = isHovering ? 456 : 488;
      const SAFE_W = SAFE_RIGHT - SAFE_LEFT;
      const SAFE_H = SAFE_BOTTOM - SAFE_TOP;

      const uw = Math.max(80, maxRight - minLeft);
      const uh = Math.max(80, maxBottom - minTop);
      const fitScale = Math.min(1.0, SAFE_W / uw, SAFE_H / uh);

      const silMidX = 0.5 * (minLeft + maxRight);
      let offsetX = 256 - silMidX * fitScale;
      if (minLeft * fitScale + offsetX < SAFE_LEFT) {
        offsetX = SAFE_LEFT - minLeft * fitScale;
      } else if (maxRight * fitScale + offsetX > SAFE_RIGHT) {
        offsetX = SAFE_RIGHT - maxRight * fitScale;
      }

      let offsetY = 0;
      if (byZone.legs) {
        offsetY = SAFE_BOTTOM - maxBottom * fitScale;
        if (minTop * fitScale + offsetY < SAFE_TOP) {
          offsetY = SAFE_TOP - minTop * fitScale;
        }
      } else if (minTop * fitScale < SAFE_TOP) {
        offsetY = SAFE_TOP - minTop * fitScale;
      } else if (maxBottom * fitScale > 486) {
        offsetY = 486 - maxBottom * fitScale;
      }

      autoFit = {
        scale: fitScale,
        offsetX,
        offsetY,
        minLeft: minLeft * fitScale + offsetX,
        maxRight: maxRight * fitScale + offsetX,
        maxBottom: maxBottom * fitScale + offsetY,
      };
    }
    autoFitCache.set(comboKey, autoFit);
  }

  return { layers: ordered, autoFit, isHovering, waistWorld };
}

/**
 * Computes pure 1:1 percentage coordinates, unified `upperBodyGroup` waist pivot,
 * arm shoulder transform-origins, and ground-shadow geometry for Rig-v7.1 DOM rendering.
 */
export function computePure1to1StagePresentation(
  sprites: Record<BodyZoneId, LoadedPartSprite | null>
): Pure1to1StagePresentation {
  const { layers, autoFit, isHovering, waistWorld } =
    resolvePure1to1StageAssembly(sprites);

  const domLayers = layers.map((p) => {
    const finalDx = p.dx * autoFit.scale + autoFit.offsetX;
    const finalDy = p.dy * autoFit.scale + autoFit.offsetY;
    const finalDw = p.dw * autoFit.scale;
    return {
      id: p.id,
      src: p.src,
      leftPct: (finalDx / FUSION_CANVAS_SIZE) * 100,
      topPct: (finalDy / FUSION_CANVAS_SIZE) * 100,
      sizePct: (finalDw / FUSION_CANVAS_SIZE) * 100,
      originXPct: p.originXPct,
      originYPct: p.originYPct,
    };
  });

  const lowerBodyLayer =
    domLayers.find((l) => l.id === 'lower_body') ?? null;
  const upperBodyLayers = domLayers.filter((l) => l.id !== 'lower_body');

  const finalWaistX = waistWorld.x * autoFit.scale + autoFit.offsetX;
  const finalWaistY = waistWorld.seatY * autoFit.scale + autoFit.offsetY;
  const upperBodyOrigin = {
    xPct: (finalWaistX / FUSION_CANVAS_SIZE) * 100,
    yPct: (finalWaistY / FUSION_CANVAS_SIZE) * 100,
  };

  let groundShadow: Pure1to1GroundShadow | null = null;
  if (
    domLayers.length > 0 &&
    typeof autoFit.minLeft === 'number' &&
    typeof autoFit.maxRight === 'number' &&
    typeof autoFit.maxBottom === 'number'
  ) {
    const silW = Math.max(110, autoFit.maxRight - autoFit.minLeft);
    const shW = Math.min(430, Math.max(175, silW * 0.82));
    const shH = isHovering ? 34 : 52;
    const cx = 0.5 * (autoFit.minLeft + autoFit.maxRight);
    const cy = isHovering ? Math.min(492, autoFit.maxBottom + 20) : autoFit.maxBottom - 4;
    groundShadow = {
      leftPct: ((cx - shW * 0.5) / FUSION_CANVAS_SIZE) * 100,
      topPct: ((cy - shH * 0.5) / FUSION_CANVAS_SIZE) * 100,
      widthPct: (shW / FUSION_CANVAS_SIZE) * 100,
      heightPct: (shH / FUSION_CANVAS_SIZE) * 100,
      opacity: isHovering ? 0.44 : 0.68,
    };
  }

  return {
    layers: domLayers,
    lowerBodyLayer,
    upperBodyLayers,
    upperBodyOrigin,
    groundShadow,
  };
}

export function computePure1to1DomLayers(
  sprites: Record<BodyZoneId, LoadedPartSprite | null>
): Pure1to1DomLayer[] {
  return computePure1to1StagePresentation(sprites).layers;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG-Snapshot-Export fehlgeschlagen.'));
    }, 'image/png');
  });
}

/**
 * Exports a transparent 512x512 PNG snapshot for backup/archive persistence by stacking
 * the 5 raw Rig-v6.5 PNGs 1:1 with ZERO filters, ZERO backdrop painting, and ZERO procedural strokes.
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
    throw new Error('PNG-Export-Kontext nicht verfügbar.');
  }

  ctx.clearRect(0, 0, FUSION_CANVAS_SIZE, FUSION_CANVAS_SIZE);
  const { layers, autoFit } = resolvePure1to1StageAssembly({
    head,
    torso,
    arms,
    legs,
  });

  for (const p of layers) {
    const destX = p.dx * autoFit.scale + autoFit.offsetX;
    const destY = p.dy * autoFit.scale + autoFit.offsetY;
    const destW = p.dw * autoFit.scale;
    ctx.drawImage(p.img, destX, destY, destW, destW);
  }

  const blob = await canvasToPngBlob(canvas);
  const dataUrl = canvas.toDataURL('image/png');
  canvas.width = 1;
  canvas.height = 1;

  return { blob, dataUrl };
}
