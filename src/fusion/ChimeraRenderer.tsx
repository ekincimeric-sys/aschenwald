import { MouseEvent, useCallback, useEffect, useRef, useState } from 'react';
import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import {
  ChimeraFacingDirection,
  ChimeraShaderOverlay,
  FUSION_CANVAS_SIZE,
  getDecodedPartSpriteSync,
  LoadedPartSprite,
  preloadPartSprite,
  renderChimeraLayersToCanvas,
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
  /** Enables smooth 60fps idle breathing & race-aura pulse animation (default: true) */
  animated?: boolean;
  /** 3/4 orientation: 'right' (player default) or 'left' (enemy mirrored via scaleX(-1)) */
  facing?: ChimeraFacingDirection;
  /** Zero-asset code/shader rarity & status overlay */
  shaderOverlay?: ChimeraShaderOverlay;
  className?: string;
  ariaLabel?: string;
  onSelectZone?: (zone: BodyZoneId) => void;
}

export type ChimeraLayerCanvasProps = ChimeraRendererProps;

/**
 * Deterministic 5-Layer 3/4-Right Ashfall Monster Renderer (`ChimeraRenderer`)
 * for The Sanctum Altar, Bestiary & Combat (`1_arm_back -> 2_lower_body -> 3_torso -> 4_head -> 5_arm_front`).
 */
export function ChimeraRenderer({
  partIds,
  preferredUrls,
  activeZone = null,
  accentRace,
  hasHighSetBonus = false,
  includeBackdrop = true,
  includeFrame = true,
  variationSeed = 0,
  animated = true,
  facing = 'right',
  shaderOverlay = 'none',
  className = '',
  ariaLabel = 'Ashfall 5-Ebenen-3/4-Chimären-Vorschau',
  onSelectZone,
}: ChimeraRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawTick, setDrawTick] = useState<number>(0);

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
      if (active) setDrawTick((t) => t + 1);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getSprites = (): Record<BodyZoneId, LoadedPartSprite | null> => ({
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
    });

    const renderFrame = (animPhase: number) => {
      renderChimeraLayersToCanvas(ctx, {
        sprites: getSprites(),
        size: FUSION_CANVAS_SIZE,
        activeZone,
        accentRace,
        hasHighSetBonus,
        includeBackdrop,
        includeFrame,
        variationSeed,
        animPhase,
        facing,
        shaderOverlay,
      });
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!animated || prefersReducedMotion) {
      renderFrame(0);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();

    const loop = (now: number) => {
      const elapsedSec = (now - startTs) / 1000;
      const phase = elapsedSec * 2.35;
      renderFrame(phase);
      rafId = window.requestAnimationFrame(loop);
    };

    renderFrame(0);
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    activeZone,
    accentRace,
    animated,
    drawTick,
    facing,
    hasHighSetBonus,
    includeBackdrop,
    includeFrame,
    partIds.head,
    partIds.torso,
    partIds.arms,
    partIds.legs,
    preferredUrls?.head,
    preferredUrls?.torso,
    preferredUrls?.arms,
    preferredUrls?.legs,
    shaderOverlay,
    variationSeed,
  ]);

  const handleClick = useCallback(
    (e: MouseEvent<HTMLCanvasElement>) => {
      if (!onSelectZone) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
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
    <canvas
      ref={canvasRef}
      width={FUSION_CANVAS_SIZE}
      height={FUSION_CANVAS_SIZE}
      onClick={onSelectZone ? handleClick : undefined}
      aria-label={ariaLabel}
      className={className}
    />
  );
}

/** Backwards-compatible alias for `ChimeraRenderer` */
export const ChimeraLayerCanvas = ChimeraRenderer;
