import { MouseEvent, useCallback, useEffect, useRef, useState } from 'react';
import { RaceId } from '../shared/gameData';
import type { BodyZoneId } from './partCatalog';
import {
  FUSION_CANVAS_SIZE,
  getDecodedPartSpriteSync,
  LoadedPartSprite,
  preloadPartSprite,
  renderChimeraLayersToCanvas,
} from './localFusionRenderer';

export interface ChimeraLayerCanvasProps {
  partIds: Record<BodyZoneId, string | null>;
  preferredUrls?: Partial<Record<BodyZoneId, string | null>>;
  activeZone?: BodyZoneId | null;
  accentRace?: RaceId;
  hasHighSetBonus?: boolean;
  includeBackdrop?: boolean;
  includeFrame?: boolean;
  variationSeed?: number;
  className?: string;
  ariaLabel?: string;
  onSelectZone?: (zone: BodyZoneId) => void;
}

/**
 * Instant 0ms Local 2D Canvas Layer Renderer for Aschenwald Chimeras.
 * Layers `legs -> torso -> arms -> head` directly from transparent PNGs in `public/assets/parts/`.
 */
export function ChimeraLayerCanvas({
  partIds,
  preferredUrls,
  activeZone = null,
  accentRace,
  hasHighSetBonus = false,
  includeBackdrop = true,
  includeFrame = true,
  variationSeed = 0,
  className = '',
  ariaLabel = 'Lokale 2D-Chimären-Vorschau',
  onSelectZone,
}: ChimeraLayerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawTick, setDrawTick] = useState<number>(0);

  // Decode any uncached part sprites asynchronously, then trigger immediate redraw
  useEffect(() => {
    let active = true;
    const tasks: Array<Promise<LoadedPartSprite | null>> = [];
    const zones: BodyZoneId[] = ['head', 'torso', 'arms', 'legs'];

    for (const z of zones) {
      const pid = partIds[z];
      if (!pid) continue;
      const pref = preferredUrls?.[z];
      if (!getDecodedPartSpriteSync(pid, pref)) {
        tasks.push(preloadPartSprite(pid, pref));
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

  // Immediate synchronous Canvas draw whenever parts, active zone, or decoded cache updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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

    renderChimeraLayersToCanvas(ctx, {
      sprites,
      size: FUSION_CANVAS_SIZE,
      activeZone,
      accentRace,
      hasHighSetBonus,
      includeBackdrop,
      includeFrame,
      variationSeed,
    });
  }, [
    activeZone,
    accentRace,
    drawTick,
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
    variationSeed,
  ]);

  const handleClick = useCallback(
    (e: MouseEvent<HTMLCanvasElement>) => {
      if (!onSelectZone) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = Math.max(
        0,
        Math.min(
          FUSION_CANVAS_SIZE - 1,
          Math.floor(((e.clientX - rect.left) / rect.width) * FUSION_CANVAS_SIZE)
        )
      );
      const py = Math.max(
        0,
        Math.min(
          FUSION_CANVAS_SIZE - 1,
          Math.floor(((e.clientY - rect.top) / rect.height) * FUSION_CANVAS_SIZE)
        )
      );

      if (py < 170) onSelectZone('head');
      else if (py > 316) onSelectZone('legs');
      else if (px < 166 || px > 346) onSelectZone('arms');
      else onSelectZone('torso');
    },
    [onSelectZone]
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
