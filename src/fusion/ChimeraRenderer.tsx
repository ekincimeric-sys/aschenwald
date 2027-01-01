import { MouseEvent, useCallback, useEffect, useState } from 'react';
import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import { ZONE_SHORT_LABELS } from './partCatalog';
import {
  ChimeraFacingDirection,
  ChimeraShaderOverlay,
  CHIMERA_LAYER_SLOTS,
  computePure1to1StagePresentation,
  FUSION_CANVAS_SIZE,
  getDecodedPartSpriteSync,
  LoadedPartSprite,
  preloadPartSprite,
  Pure1to1DomLayer,
} from './localFusionRenderer';

export interface ChimeraRendererProps {
  partIds: Record<BodyZoneId, string | null>;
  preferredUrls?: Partial<Record<BodyZoneId, string | null>>;
  activeZone?: BodyZoneId | null;
  accentRace?: RaceId;
  hasHighSetBonus?: boolean;
  includeBackdrop?: boolean;
  includeFrame?: boolean;
  variationSeed?: number;
  /** Pure CSS/GPU socket-anchored idle breathing (0 Canvas-2D, default true) */
  animated?: boolean;
  /** 3/4 orientation: 'right' (player default) or 'left' (enemy mirrored via scaleX(-1)) */
  facing?: ChimeraFacingDirection;
  /** Optional combat/rarity indicator */
  shaderOverlay?: ChimeraShaderOverlay;
  className?: string;
  ariaLabel?: string;
  onSelectZone?: (zone: BodyZoneId) => void;
}

export type ChimeraLayerCanvasProps = ChimeraRendererProps;

const MISSING_ZONE_ORDER: readonly BodyZoneId[] = ['legs', 'arms', 'torso', 'head'];

const LAYER_GPU_DEPTH_FILTERS: Record<Pure1to1DomLayer['id'], string> = {
  arm_back: 'brightness(0.88) drop-shadow(0 3px 5px rgba(0, 0, 0, 0.46))',
  lower_body: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.48))',
  torso: 'drop-shadow(0 5px 7px rgba(0, 0, 0, 0.52))',
  head: 'drop-shadow(0 4px 5px rgba(0, 0, 0, 0.48))',
  arm_front: 'drop-shadow(0 5px 7px rgba(0, 0, 0, 0.54))',
};

const LAYER_IDLE_CLASS: Record<Pure1to1DomLayer['id'], string> = {
  arm_back: 'ashfall-idle-arm-back',
  lower_body: '',
  torso: '',
  head: '',
  arm_front: 'ashfall-idle-arm-front',
};

const UPPER_LAYER_Z_INDEX: Record<Pure1to1DomLayer['id'], number> = {
  lower_body: 1,
  arm_back: 1,
  torso: 3,
  head: 4,
  arm_front: 5,
};

/**
 * Pure HiDPI WebP Ashfall Hero Renderer (`ChimeraRenderer` Rig-v7.1):
 * - Parent-child DOM hierarchy (`lower_body` stationary at 0px movement + unified `upperBodyGroup`
 *   containing `arm_back -> torso -> head -> arm_front` pivoting at `waistSocket`, with 0px head
 *   translation and +-0.75deg rotation-only shoulder swing — ZERO seam separation during breathing!).
 * - Subtle dark radial spotlight (`#1e232d` -> `#07080b`), CSS ground shadow oval, and GPU depth filters.
 */
export function ChimeraRenderer({
  partIds,
  preferredUrls,
  activeZone = null,
  hasHighSetBonus = false,
  includeBackdrop = true,
  includeFrame = true,
  animated = true,
  facing = 'right',
  className = '',
  ariaLabel = 'Ashfall 5-Ebenen-3/4-Helden-Vorschau',
  onSelectZone,
}: ChimeraRendererProps) {
  const [, setLoadTick] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const tasks: Array<Promise<LoadedPartSprite | null>> = [];
    const zones: BodyZoneId[] = ['head', 'torso', 'arms', 'legs'];

    for (const z of zones) {
      const pid = partIds[z];
      if (!pid) continue;
      const pref = preferredUrls?.[z];
      if (!getDecodedPartSpriteSync(pid, pref)) {
        tasks.push(preloadPartSprite(pid, pref, z));
      }
    }

    if (tasks.length === 0) return;
    Promise.all(tasks).then(() => {
      if (active) setLoadTick((t) => t + 1);
    });

    return () => {
      active = false;
    };
  }, [
    partIds.head,
    partIds.torso,
    partIds.arms,
    partIds.legs,
    preferredUrls?.head,
    preferredUrls?.torso,
    preferredUrls?.arms,
    preferredUrls?.legs,
  ]);

  const sprites: Record<BodyZoneId, LoadedPartSprite | null> = {
    head: partIds.head
      ? getDecodedPartSpriteSync(partIds.head, preferredUrls?.head)
      : null,
    torso: partIds.torso
      ? getDecodedPartSpriteSync(partIds.torso, preferredUrls?.torso)
      : null,
    arms: partIds.arms
      ? getDecodedPartSpriteSync(partIds.arms, preferredUrls?.arms)
      : null,
    legs: partIds.legs
      ? getDecodedPartSpriteSync(partIds.legs, preferredUrls?.legs)
      : null,
  };

  const {
    lowerBodyLayer,
    upperBodyLayers,
    upperBodyOrigin,
    groundShadow,
  } = computePure1to1StagePresentation(sprites);

  const handleClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!onSelectZone) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const rawPx = Math.max(
        0,
        Math.min(
          FUSION_CANVAS_SIZE - 1,
          Math.floor(((e.clientX - rect.left) / rect.width) * FUSION_CANVAS_SIZE)
        )
      );
      const px = facing === 'left' ? FUSION_CANVAS_SIZE - 1 - rawPx : rawPx;
      const py = Math.max(
        0,
        Math.min(
          FUSION_CANVAS_SIZE - 1,
          Math.floor(((e.clientY - rect.top) / rect.height) * FUSION_CANVAS_SIZE)
        )
      );

      if (py < 176) onSelectZone('head');
      else if (py > 318) onSelectZone('legs');
      else if (px < 164 || px > 348) onSelectZone('arms');
      else onSelectZone('torso');
    },
    [facing, onSelectZone]
  );

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      onClick={onSelectZone ? handleClick : undefined}
      data-testid="pure-png-layer-stage"
      className={`relative aspect-square overflow-hidden select-none ${
        includeBackdrop ? 'bg-[#07080b]' : 'bg-transparent'
      } ${className}`}
      style={
        includeBackdrop
          ? {
              background:
                'radial-gradient(circle at 50% 48%, #1e232d 0%, #11151c 56%, #07080b 100%)',
            }
          : undefined
      }
    >
      {/* Rig-v7.1 Parent-Child Hierarchy: Stationary `lower_body` + unified `upperBodyGroup` */}
      <div
        className="pointer-events-none absolute inset-0"
        style={facing === 'left' ? { transform: 'scaleX(-1)' } : undefined}
      >
        {groundShadow && (
          <div
            data-testid="chimera-ground-shadow"
            style={{
              position: 'absolute',
              left: `${groundShadow.leftPct.toFixed(2)}%`,
              top: `${groundShadow.topPct.toFixed(2)}%`,
              width: `${groundShadow.widthPct.toFixed(2)}%`,
              height: `${groundShadow.heightPct.toFixed(2)}%`,
              background: `radial-gradient(ellipse at center, rgba(0, 0, 0, ${groundShadow.opacity}) 0%, rgba(0, 0, 0, ${(groundShadow.opacity * 0.46).toFixed(2)}) 52%, rgba(0, 0, 0, 0) 76%)`,
              zIndex: 0,
            }}
          />
        )}

        {/* (a) Stationary Lower Body (`legs`: 0px animation drift, firmly anchored on ground) */}
        {lowerBodyLayer && (
          <img
            key={`${lowerBodyLayer.id}-${lowerBodyLayer.src}`}
            src={lowerBodyLayer.src}
            alt=""
            draggable={false}
            decoding="async"
            data-layer="lower_body"
            style={{
              position: 'absolute',
              left: `${lowerBodyLayer.leftPct.toFixed(3)}%`,
              top: `${lowerBodyLayer.topPct.toFixed(3)}%`,
              width: `${lowerBodyLayer.sizePct.toFixed(3)}%`,
              height: `${lowerBodyLayer.sizePct.toFixed(3)}%`,
              maxWidth: 'none',
              zIndex: 1,
              filter: LAYER_GPU_DEPTH_FILTERS.lower_body,
              transformOrigin: `${lowerBodyLayer.originXPct.toFixed(2)}% ${lowerBodyLayer.originYPct.toFixed(2)}%`,
            }}
          />
        )}

        {/* (b) Unified `upperBodyGroup` (`arm_back`, `torso`, `head`, `arm_front`) pivoting at `waistSocket` */}
        {upperBodyLayers.length > 0 && (
          <div
            data-testid="upper-body-group"
            className={animated ? 'ashfall-idle-upper-body' : undefined}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              transformOrigin: `${upperBodyOrigin.xPct.toFixed(2)}% ${upperBodyOrigin.yPct.toFixed(2)}%`,
            }}
          >
            {upperBodyLayers.map((layer) => {
              const idleCls = animated ? LAYER_IDLE_CLASS[layer.id] : '';
              return (
                <img
                  key={`${layer.id}-${layer.src}`}
                  src={layer.src}
                  alt=""
                  draggable={false}
                  decoding="async"
                  data-layer={layer.id}
                  className={idleCls || undefined}
                  style={{
                    position: 'absolute',
                    left: `${layer.leftPct.toFixed(3)}%`,
                    top: `${layer.topPct.toFixed(3)}%`,
                    width: `${layer.sizePct.toFixed(3)}%`,
                    height: `${layer.sizePct.toFixed(3)}%`,
                    maxWidth: 'none',
                    zIndex: UPPER_LAYER_Z_INDEX[layer.id],
                    filter: LAYER_GPU_DEPTH_FILTERS[layer.id],
                    transformOrigin: `${layer.originXPct.toFixed(2)}% ${layer.originYPct.toFixed(2)}%`,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Empty-slot text placeholders only when a slot is unequipped */}
      {MISSING_ZONE_ORDER.map((zone) => {
        if (sprites[zone]) return null;
        const slot = CHIMERA_LAYER_SLOTS[zone];
        const isActive = activeZone === zone;
        return (
          <div
            key={`missing-${zone}`}
            className={`pointer-events-none absolute flex items-center justify-center rounded-full border border-dashed text-[11px] font-bold tracking-wider ${
              isActive
                ? 'border-amber-300/80 text-amber-200'
                : 'border-amber-600/35 text-amber-200/55'
            }`}
            style={{
              left: `${((slot.x / FUSION_CANVAS_SIZE) * 100).toFixed(1)}%`,
              top: `${((slot.y / FUSION_CANVAS_SIZE) * 100).toFixed(1)}%`,
              width: `${((slot.w / FUSION_CANVAS_SIZE) * 100).toFixed(1)}%`,
              height: `${((slot.h / FUSION_CANVAS_SIZE) * 100).toFixed(1)}%`,
            }}
          >
            {ZONE_SHORT_LABELS[zone]} fehlt
          </div>
        );
      })}

      {/* Ornate border frame (CSS border only, zero pixel manipulation over the WebPs) */}
      {includeFrame && (
        <div
          className={`pointer-events-none absolute inset-[6px] border-2 ${
            hasHighSetBonus ? 'border-[#e6c06e]' : 'border-[#9b7a45]'
          }`}
        >
          <div
            className={`absolute inset-[4px] border ${
              hasHighSetBonus ? 'border-[#fef08a]/65' : 'border-[#d8b46c]/55'
            }`}
          />
        </div>
      )}
    </div>
  );
}

/** Backwards-compatible alias for `ChimeraRenderer` */
export const ChimeraLayerCanvas = ChimeraRenderer;
