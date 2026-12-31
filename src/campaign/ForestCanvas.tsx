import { useEffect, useRef, useState } from 'react';
import { PoiId, WORLD_IMAGES, WORLD_POIS } from '../shared/gameData';

interface ForestCanvasProps {
  onSelectPoi: (poi: PoiId) => void;
  paused: boolean;
}

interface Mote {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  kind: 'cyan' | 'amber';
}

interface MapViewportBox {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  screenW: number;
  screenH: number;
}

export function ForestCanvas({ onSelectPoi, paused }: ForestCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;

  const [viewport, setViewport] = useState<MapViewportBox>({
    drawX: 0,
    drawY: 0,
    drawW: 390,
    drawH: 690,
    screenW: 390,
    screenH: 690,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mapImg = new Image();
    mapImg.src = WORLD_IMAGES.overworldMap;

    const motes: Mote[] = Array.from({ length: 28 }, (_, idx) => ({
      nx: 0.08 + ((idx * 37) % 84) / 100,
      ny: 0.08 + ((idx * 53) % 84) / 100,
      vx: ((idx % 5) - 2) * 0.0045,
      vy: -0.008 - (idx % 4) * 0.003,
      size: 1.4 + (idx % 3) * 0.85,
      phase: idx * 0.85,
      kind: idx % 3 === 0 ? 'amber' : 'cyan',
    }));

    let width = window.innerWidth;
    let height = window.innerHeight;

    const computeViewport = () => {
      const imgAspect =
        mapImg.complete && mapImg.naturalHeight > 0
          ? mapImg.naturalWidth / mapImg.naturalHeight
          : 9 / 16;
      const screenAspect = width / Math.max(1, height);

      let drawW: number;
      let drawH: number;
      if (screenAspect <= 0.78) {
        const scale = Math.max(width / imgAspect, height);
        drawH = scale;
        drawW = scale * imgAspect;
      } else {
        const scale = Math.max(Math.min(width, 640) / imgAspect, height);
        drawH = scale;
        drawW = scale * imgAspect;
      }

      const drawX = (width - drawW) * 0.5;
      const drawY = (height - drawH) * 0.5;
      setViewport({ drawX, drawY, drawW, drawH, screenW: width, screenH: height });
      return { drawX, drawY, drawW, drawH };
    };

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, window.innerWidth);
      height = Math.max(420, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      computeViewport();
    };

    mapImg.onload = () => {
      computeViewport();
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    let rafId = 0;
    let lastTime = performance.now();
    let currentBox = computeViewport();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      if (!pausedRef.current) {
        ctx.fillStyle = '#090c0a';
        ctx.fillRect(0, 0, width, height);

        if (mapImg.complete && mapImg.naturalWidth > 0) {
          ctx.drawImage(
            mapImg,
            currentBox.drawX,
            currentBox.drawY,
            currentBox.drawW,
            currentBox.drawH
          );
        }

        // Floating cyan spores & amber lantern sparks (no artificial icon circles!)
        ctx.save();
        for (const m of motes) {
          m.nx += m.vx * dt;
          m.ny += m.vy * dt;
          if (m.ny < 0.06) m.ny = 0.92;
          if (m.nx < 0.06) m.nx = 0.92;
          if (m.nx > 0.94) m.nx = 0.08;

          const mx = currentBox.drawX + m.nx * currentBox.drawW;
          const my = currentBox.drawY + m.ny * currentBox.drawH;
          const alpha = 0.28 + 0.44 * (0.5 + 0.5 * Math.sin(t * 2.3 + m.phase));
          ctx.shadowBlur = 6;
          if (m.kind === 'cyan') {
            ctx.shadowColor = '#38bdf8';
            ctx.fillStyle = `rgba(125, 211, 252, ${alpha})`;
          } else {
            ctx.shadowColor = '#d6b87c';
            ctx.fillStyle = `rgba(232, 200, 136, ${alpha})`;
          }
          ctx.beginPath();
          ctx.arc(mx, my, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Subtle outer dark vignette
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.36,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.74
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(5,7,6,0.65)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const onResizeUpdateBox = () => {
      currentBox = computeViewport();
    };
    window.addEventListener('resize', onResizeUpdateBox);

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('resize', onResizeUpdateBox);
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full select-none"
        aria-label="Illustrierte Aschenwald-Oberweltkarte"
      />

      {/* All 6 Landmarks: Pure Engraved Cinzel Champagne-Gold Typography Directly Under Each Building */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {WORLD_POIS.map((poi) => {
          const rawX = viewport.drawX + poi.labelNx * viewport.drawW;
          const rawY = viewport.drawY + poi.labelNy * viewport.drawH;
          // Safe screen margin clamping so engraved typography never clips at left/right/top/bottom edges
          const safeX = Math.max(84, Math.min(viewport.screenW - 84, rawX));
          const safeY = Math.max(68, Math.min(viewport.screenH - 44, rawY));

          return (
            <div
              key={poi.id}
              style={{
                transform: `translate3d(${Math.round(safeX)}px, ${Math.round(safeY)}px, 0)`,
              }}
              className="pointer-events-auto absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2"
            >
              <button
                type="button"
                onClick={() => onSelectPoi(poi.id)}
                aria-label={poi.title}
                className="group relative flex min-h-[54px] flex-col items-center justify-end pb-1 pt-6 transition-transform duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#d6b87c]"
              >
                {/* Whisper-thin Smoke Shadow Band Fading Transparent Left/Right + Antique-Bronze Hairlines */}
                <span className="relative flex flex-col items-center px-4 py-1">
                  {/* Fading Dark Smoke Band */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#080a09]/88 to-transparent transition-opacity duration-150 group-hover:via-[#0b0e0c]/95"
                  />
                  {/* Top Fine Antique-Bronze Hairline */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1.5 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#a68652]/65 to-transparent transition-opacity duration-150 group-hover:via-[#d6b87c]/95"
                  />
                  {/* Bottom Fine Antique-Bronze Hairline */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1.5 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#a68652]/65 to-transparent transition-opacity duration-150 group-hover:via-[#d6b87c]/95"
                  />

                  {/* Engraved Cinzel Serif Typography in Champagne / Antique Gold #d6b87c */}
                  <span className="relative z-10 font-display text-[10.5px] font-bold tracking-[0.11em] text-[#d6b87c] whitespace-nowrap drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] transition-colors duration-150 group-hover:text-[#f2ddb0] sm:text-[11.5px]">
                    {poi.title}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
