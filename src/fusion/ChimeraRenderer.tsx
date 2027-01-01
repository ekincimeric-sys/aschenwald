import { MouseEvent, useCallback, useEffect, useState } from 'react';
import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import { ZONE_SHORT_LABELS } from './partCatalog';
import {
  ChimeraFacingDirection,
  ChimeraShaderOverlay,
  CHIMERA_LAYER_SLOTS,
  computePure1to1DomLayers,
  FUSION_CANVAS_SIZE,
  getDecodedPartSpriteSync,
  LoadedPartSprite,
  preloadPartSprite,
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
  /** Kept for prop compatibility; live Altar renders pure static 1:1 PNG layers without distortion */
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

/**
 * Pure 1:1 PNG-Layer Ashfall Hero Renderer (`ChimeraRenderer`):
 * Stacks the 5 transparent PNG cutouts (`1_arm_back` -> `2_lower_body` -> `3_torso` -> `4_head` -> `5_arm_front`)
 * directly as unadulterated `<img>` layers using Rig-v6 anchor coordinates —
 * ZERO Canvas-2D filters, ZERO blend effects, ZERO procedural drawing, ZERO live distortions!
 */
export function ChimeraRenderer({
  partIds,
  preferredUrls,
  activeZone = null,
  hasHighSetBonus = false,
  includeBackdrop = true,
  includeFrame = true,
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

  const domLayers = computePure1to1DomLayers(sprites);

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
        includeBackdrop ? 'bg-[#080a0f]' : 'bg-transparent'
      } ${className}`}
    >
      {/* Pure 1:1 PNG Layer Stack (`1_arm_back -> 2_lower_body -> 3_torso -> 4_head -> 5_arm_front`) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={facing === 'left' ? { transform: 'scaleX(-1)' } : undefined}
      >
        {domLayers.map((layer, idx) => (
          <img
            key={`${layer.id}-${layer.src}`}
            src={layer.src}
            alt=""
            draggable={false}
            data-layer={layer.id}
            style={{
              position: 'absolute',
              left: `${layer.leftPct.toFixed(3)}%`,
              top: `${layer.topPct.toFixed(3)}%`,
              width: `${layer.sizePct.toFixed(3)}%`,
              height: `${layer.sizePct.toFixed(3)}%`,
              maxWidth: 'none',
              zIndex: idx + 1,
            }}
          />
        ))}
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

      {/* Ornate border frame (CSS border only, zero pixel manipulation over the PNGs) */}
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
