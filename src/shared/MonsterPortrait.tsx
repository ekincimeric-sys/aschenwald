import { useEffect, useId, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import {
  CreatureSpecimen,
  getActiveVisualRecipe,
  RaceId,
} from './gameData';
import {
  loadTransparentSpriteUrl,
  resolveSpecimenSpriteUrl,
} from './spriteUtils';
import { ChimeraRenderer } from '../fusion/ChimeraRenderer';
import { BASE_PARTS_BY_ID, remapLegacyPartId } from '../fusion/partCatalog';

// ============================================================================
// REUSABLE DARK ASHEN WASTELAND + CRACKED EMBER FLOOR & BRONZE/GOLD CARD FRAME
// ("Stylized Dark Fantasy Concept Art" global aesthetic across Forge, Pulls,
// Bestiary, Ur-Kodex, 3er-Team-Auswahl, Towers, and 3v3 Combat)
// ============================================================================

export function ConceptArtWastelandBackdrop({
  emberIntensity = 'normal',
}: {
  emberIntensity?: 'subtle' | 'normal' | 'high';
}) {
  const uid = useId().replace(/:/g, '');
  const glowOpacity =
    emberIntensity === 'high'
      ? '0.34'
      : emberIntensity === 'subtle'
        ? '0.16'
        : '0.25';

  return (
    <svg
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`ash-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d0a08" />
          <stop offset="48%" stopColor="#1b1510" />
          <stop offset="76%" stopColor="#2a1f16" />
          <stop offset="100%" stopColor="#15100c" />
        </linearGradient>
        <radialGradient id={`ember-core-${uid}`} cx="50%" cy="66%" r="54%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity={glowOpacity} />
          <stop offset="55%" stopColor="#b45309" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#090705" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`vignette-${uid}`} cx="50%" cy="50%" r="70%">
          <stop offset="58%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#050403" stopOpacity="0.68" />
        </radialGradient>
      </defs>

      {/* Dark Smoky Ashen Wasteland Atmosphere */}
      <rect width="200" height="200" fill={`url(#ash-sky-${uid})`} />
      <rect width="200" height="200" fill={`url(#ember-core-${uid})`} />

      {/* Distant Smoky Ridge Silhouette */}
      <path
        d="M 0 144 Q 34 134 68 141 T 138 138 T 200 145 L 200 200 L 0 200 Z"
        fill="#17120e"
      />

      {/* Cracked Basalt Stone Wasteland Floor */}
      <path
        d="M 0 156 L 38 151 L 82 155 L 128 150 L 172 155 L 200 152 L 200 200 L 0 200 Z"
        fill="#221913"
      />
      <path
        d="M 0 172 L 48 167 L 104 173 L 154 166 L 200 171 L 200 200 L 0 200 Z"
        fill="#19120d"
      />

      {/* Glowing Molten Ember Cracks in the Stone Floor */}
      <g
        fill="none"
        stroke="#ea580c"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.72"
      >
        <path d="M 16 188 L 46 175 L 74 182 L 96 171" />
        <path d="M 62 196 L 88 183 L 118 189 L 146 176 L 182 186" />
        <path d="M 114 172 L 132 163 L 160 168" />
      </g>
      <g
        fill="none"
        stroke="#fbbf24"
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.85"
      >
        <path d="M 22 186 L 46 175 L 71 181" />
        <path d="M 72 191 L 88 183 L 116 188 L 145 176" />
        <path d="M 118 170 L 132 163 L 152 167" />
      </g>

      {/* Floating Glowing Ember Sparks */}
      <g fill="#fb923c" opacity="0.75">
        <circle cx="26" cy="118" r="1.3" />
        <circle cx="42" cy="84" r="1.0" />
        <circle cx="164" cy="96" r="1.4" />
        <circle cx="176" cy="132" r="1.1" />
        <circle cx="148" cy="64" r="0.9" />
        <circle cx="58" cy="142" r="1.2" />
      </g>
      <g fill="#fde68a" opacity="0.85">
        <circle cx="33" cy="136" r="0.9" />
        <circle cx="158" cy="122" r="1.0" />
        <circle cx="126" cy="148" r="0.85" />
      </g>

      {/* Moody Dark Smoky Vignette */}
      <rect width="200" height="200" fill={`url(#vignette-${uid})`} />
    </svg>
  );
}

export function ConceptArtBronzeFrameSvg({
  tone = 'bronze',
}: {
  tone?: 'bronze' | 'gold' | 'cyan' | 'ember';
}) {
  const outerHex =
    tone === 'gold'
      ? '#e5c171'
      : tone === 'cyan'
        ? '#38bdf8'
        : tone === 'ember'
          ? '#f97316'
          : '#9b7a45';
  const innerHex =
    tone === 'gold'
      ? '#fde68a'
      : tone === 'cyan'
        ? '#7dd3fc'
        : tone === 'ember'
          ? '#fdba74'
          : '#d6b26a';

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
    >
      {/* Heavy Dark Iron-Bronze Outer Bevel */}
      <rect
        x="1"
        y="1"
        width="98"
        height="98"
        fill="none"
        stroke="#120d09"
        strokeWidth="2"
      />
      {/* Sculpted Bronze Frame Rim */}
      <rect
        x="2.6"
        y="2.6"
        width="94.8"
        height="94.8"
        fill="none"
        stroke={outerHex}
        strokeWidth="1.8"
      />
      {/* Antique-Gold Inner Filigree Hairline */}
      <rect
        x="5.2"
        y="5.2"
        width="89.6"
        height="89.6"
        fill="none"
        stroke={innerHex}
        strokeWidth="0.75"
        strokeOpacity="0.65"
      />
      {/* 4 Ornate Dark-Fantasy Corner Brackets & Rivets */}
      <path
        d="M 2.5 14 L 2.5 2.5 L 14 2.5 M 86 2.5 L 97.5 2.5 L 97.5 14 M 2.5 86 L 2.5 97.5 L 14 97.5 M 86 97.5 L 97.5 97.5 L 97.5 86"
        fill="none"
        stroke={innerHex}
        strokeWidth="1.6"
      />
      <circle cx="6.2" cy="6.2" r="1.3" fill={innerHex} />
      <circle cx="93.8" cy="6.2" r="1.3" fill={innerHex} />
      <circle cx="6.2" cy="93.8" r="1.3" fill={innerHex} />
      <circle cx="93.8" cy="93.8" r="1.3" fill={innerHex} />
    </svg>
  );
}

interface CutoutSpriteProps {
  imageUrl: string;
  specimen?: CreatureSpecimen;
  alt: string;
  flipHorizontal?: boolean;
  breathing?: boolean;
  shaking?: boolean;
  lungeDirection?: 'left' | 'right' | null;
  glowTone?: 'cyan' | 'amber' | 'dual' | 'none';
  framed?: boolean;
  frameTone?: 'bronze' | 'gold' | 'cyan' | 'ember';
  className?: string;
}

export function CutoutSprite({
  imageUrl,
  specimen,
  alt,
  flipHorizontal = false,
  breathing = true,
  shaking = false,
  lungeDirection = null,
  glowTone = 'none',
  framed = true,
  frameTone,
  className = '',
}: CutoutSpriteProps) {
  const [transparentSrc, setTransparentSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState<boolean>(false);

  const recipeSignature = specimen
    ? `${specimen.uid}|${specimen.isAiForged ? 'ai' : 'base'}|${specimen.aiGeneratedAt ?? 0}|${specimen.imageUrl.slice(0, 64)}|${JSON.stringify(getActiveVisualRecipe(specimen))}`
    : imageUrl;

  const pureForgedPartIds = (() => {
    const fp = specimen?.forgedPartIds;
    if (!fp) return null;
    const h = remapLegacyPartId(fp.head);
    const t = remapLegacyPartId(fp.torso);
    const a = remapLegacyPartId(fp.arms);
    const l = remapLegacyPartId(fp.legs);
    if (
      BASE_PARTS_BY_ID.has(h) &&
      BASE_PARTS_BY_ID.has(t) &&
      BASE_PARTS_BY_ID.has(a) &&
      BASE_PARTS_BY_ID.has(l)
    ) {
      return { head: h, torso: t, arms: a, legs: l };
    }
    return null;
  })();

  useEffect(() => {
    if (pureForgedPartIds) {
      setFailed(false);
      setTransparentSrc(null);
      return;
    }
    let active = true;
    setFailed(false);
    setTransparentSrc(null);
    const loader = specimen
      ? resolveSpecimenSpriteUrl(specimen)
      : loadTransparentSpriteUrl(imageUrl);

    loader
      .then((url) => {
        if (active) setTransparentSrc(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [
    imageUrl,
    recipeSignature,
    specimen,
    pureForgedPartIds?.head,
    pureForgedPartIds?.torso,
    pureForgedPartIds?.arms,
    pureForgedPartIds?.legs,
  ]);

  const lungeClass =
    lungeDirection === 'right'
      ? 'animate-lunge-right'
      : lungeDirection === 'left'
        ? 'animate-lunge-left'
        : '';

  const resolvedFrameTone: 'bronze' | 'gold' | 'cyan' | 'ember' =
    frameTone ??
    (glowTone === 'cyan'
      ? 'cyan'
      : glowTone === 'amber' || glowTone === 'dual'
        ? 'gold'
        : 'bronze');

  const isFullBleedAiArt = Boolean(
    specimen?.isAiForged || imageUrl.startsWith('data:image/')
  );

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden select-none ${
        framed ? 'bg-[#090b10] shadow-[0_6px_18px_rgba(0,0,0,0.82)]' : ''
      } ${shaking ? 'animate-hit-shake' : lungeClass} ${className}`}
    >
      {framed && (
        <ConceptArtWastelandBackdrop
          emberIntensity={
            glowTone === 'amber' || glowTone === 'dual' ? 'high' : 'normal'
          }
        />
      )}

      {glowTone !== 'none' && (
        <svg
          viewBox="0 0 160 36"
          className="pointer-events-none absolute bottom-1 left-1/2 z-10 h-[20%] w-[82%] -translate-x-1/2 overflow-visible"
          aria-hidden="true"
        >
          <ellipse
            cx="80"
            cy="18"
            rx="60"
            ry="10"
            fill="none"
            stroke={
              glowTone === 'amber'
                ? 'rgba(251, 191, 36, 0.72)'
                : 'rgba(56, 189, 248, 0.78)'
            }
            strokeWidth="2"
          />
        </svg>
      )}

      {pureForgedPartIds ? (
        <div
          className={`relative z-10 flex h-full w-full items-center justify-center ${
            breathing ? 'origin-bottom animate-breathe' : ''
          }`}
        >
          <ChimeraRenderer
            partIds={pureForgedPartIds}
            includeBackdrop={false}
            includeFrame={false}
            facing={flipHorizontal ? 'left' : 'right'}
            ariaLabel={alt}
            className="h-full w-full"
          />
        </div>
      ) : !failed && transparentSrc ? (
        <div
          className={`relative z-10 flex h-full w-full items-center justify-center ${
            breathing && !isFullBleedAiArt ? 'origin-bottom animate-breathe' : ''
          }`}
        >
          <img
            src={transparentSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`h-full w-full ${
              isFullBleedAiArt
                ? 'object-cover object-center'
                : 'object-contain object-bottom p-1 drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]'
            } ${flipHorizontal ? '-scale-x-100' : ''}`}
          />
        </div>
      ) : (
        <div className="h-full w-full opacity-0" aria-hidden="true" />
      )}

      {framed && <ConceptArtBronzeFrameSvg tone={resolvedFrameTone} />}
    </div>
  );
}

interface HealthMeterSvgProps {
  hp: number;
  maxHp: number;
  shield?: number;
  tone?: 'ally' | 'enemy' | 'guardian';
  compact?: boolean;
  floorMarkerPct?: number;
}

export function HealthMeterSvg({
  hp,
  maxHp,
  shield = 0,
  tone = 'ally',
  compact = false,
  floorMarkerPct,
}: HealthMeterSvgProps) {
  const safeMax = Math.max(1, maxHp);
  const clampedHp = Math.max(0, Math.min(safeMax, hp));
  const hpWidth = Math.round((clampedHp / safeMax) * 196);
  const shieldWidth = Math.min(196, Math.round((shield / safeMax) * 196));
  const fillHex =
    tone === 'ally' ? '#2dd4bf' : tone === 'guardian' ? '#eab308' : '#c2410c';

  return (
    <div className="w-full">
      {!compact && (
        <div className="mb-0.5 flex items-center justify-between text-[10px] font-mono tabular-nums text-[#e6dcc8]">
          <span>
            {clampedHp}/{safeMax} LP
          </span>
          {shield > 0 ? <span className="text-[#fbbf24]">+{shield}</span> : null}
        </div>
      )}
      <svg
        viewBox="0 0 200 11"
        className={`${compact ? 'h-2' : 'h-2.5'} w-full overflow-visible`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="198"
          height="9"
          rx="2"
          fill="#111513"
          stroke="#7d6746"
          strokeWidth="1.5"
        />
        <rect x="2" y="2" width={hpWidth} height="7" rx="1" fill={fillHex} />
        {shieldWidth > 0 && (
          <rect
            x="2"
            y="2"
            width={shieldWidth}
            height="3"
            rx="1"
            fill="#38bdf8"
          />
        )}
        {typeof floorMarkerPct === 'number' && (
          <line
            x1={2 + (196 * floorMarkerPct) / 100}
            y1="0"
            x2={2 + (196 * floorMarkerPct) / 100}
            y2="11"
            stroke="#fde68a"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
}

// ============================================================================
// 8 RACE ACCENTS + UNIFIED DARK BRONZE/GOLD STYLIZED CONCEPT ART MONSTER CARD
// ============================================================================
interface RaceFrameTheme {
  bgGradTop: string;
  bgGradBottom: string;
  outerStroke: string;
  innerStroke: string;
  accentGlow: string;
  crestFill: string;
  shortCode: string;
}

export const RACE_FRAME_THEMES: Record<RaceId, RaceFrameTheme> = {
  [RaceId.Natuerlich]: {
    bgGradTop: '#241b13',
    bgGradBottom: '#120d09',
    outerStroke: '#9b7a45',
    innerStroke: '#84b876',
    accentGlow: '#86efac',
    crestFill: '#1f2d1e',
    shortCode: 'NAT',
  },
  [RaceId.Mechanisch]: {
    bgGradTop: '#261b12',
    bgGradBottom: '#120d09',
    outerStroke: '#b58647',
    innerStroke: '#f59e0b',
    accentGlow: '#fbbf24',
    crestFill: '#332213',
    shortCode: 'MEC',
  },
  [RaceId.Pflanzlich]: {
    bgGradTop: '#1f1c13',
    bgGradBottom: '#110d09',
    outerStroke: '#8f7742',
    innerStroke: '#4ade80',
    accentGlow: '#6ee7b7',
    crestFill: '#1a2f1e',
    shortCode: 'PFL',
  },
  [RaceId.Insekt]: {
    bgGradTop: '#251d12',
    bgGradBottom: '#120e09',
    outerStroke: '#a6823e',
    innerStroke: '#eab308',
    accentGlow: '#fde047',
    crestFill: '#2b2613',
    shortCode: 'INS',
  },
  [RaceId.Untot]: {
    bgGradTop: '#1f1b18',
    bgGradBottom: '#100d0b',
    outerStroke: '#938367',
    innerStroke: '#38bdf8',
    accentGlow: '#67e8f9',
    crestFill: '#182529',
    shortCode: 'UNT',
  },
  [RaceId.Aquatisch]: {
    bgGradTop: '#191e22',
    bgGradBottom: '#0e1013',
    outerStroke: '#8c784e',
    innerStroke: '#38bdf8',
    accentGlow: '#7dd3fc',
    crestFill: '#122936',
    shortCode: 'AQU',
  },
  [RaceId.Drakonisch]: {
    bgGradTop: '#291711',
    bgGradBottom: '#130b08',
    outerStroke: '#b87d3e',
    innerStroke: '#fb923c',
    accentGlow: '#fdba74',
    crestFill: '#361a11',
    shortCode: 'DRA',
  },
  [RaceId.Biohacked]: {
    bgGradTop: '#1b201c',
    bgGradBottom: '#0f110f',
    outerStroke: '#8f794b',
    innerStroke: '#2dd4bf',
    accentGlow: '#5eead4',
    crestFill: '#132d2b',
    shortCode: 'BIO',
  },
  [RaceId.Himmlisch]: {
    bgGradTop: '#242118',
    bgGradBottom: '#13110c',
    outerStroke: '#ebd08a',
    innerStroke: '#fef3c7',
    accentGlow: '#fde68a',
    crestFill: '#3b3016',
    shortCode: 'HIM',
  },
  [RaceId.Daemonisch]: {
    bgGradTop: '#241217',
    bgGradBottom: '#12080b',
    outerStroke: '#b94e63',
    innerStroke: '#fb7185',
    accentGlow: '#f43f5e',
    crestFill: '#38101a',
    shortCode: 'DÄM',
  },
};

export interface MonsterCardProps {
  specimen: CreatureSpecimen;
  size?: 'xs' | 'sm' | 'md';
  selected?: boolean;
  teamSlotIndex?: number;
  badgeText?: string;
  dimmed?: boolean;
  onClick?: () => void;
}

export function MonsterCard({
  specimen,
  size = 'sm',
  selected = false,
  teamSlotIndex,
  badgeText,
  dimmed = false,
  onClick,
}: MonsterCardProps) {
  const uid = useId().replace(/:/g, '');
  const activeVisual = getActiveVisualRecipe(specimen);
  const primaryTheme =
    RACE_FRAME_THEMES[activeVisual.primaryRace] ??
    RACE_FRAME_THEMES[RaceId.Natuerlich];
  const secondaryRace =
    activeVisual.secondaryRace &&
    activeVisual.secondaryRace !== activeVisual.primaryRace
      ? activeVisual.secondaryRace
      : undefined;
  const secondaryTheme = secondaryRace
    ? (RACE_FRAME_THEMES[secondaryRace] ?? null)
    : null;
  const isSealed = Boolean(specimen.visualLockRecipe);
  const isPureForm = Boolean(
    specimen.fieldTraits?.some((t) => t.toUpperCase().startsWith('REINFORM'))
  );

  const outerGold =
    specimen.stars >= 5 ? '#e6c06e' : specimen.stars === 4 ? '#c49d56' : '#947342';
  const innerGold = specimen.stars >= 5 ? '#fef08a' : '#d8b46c';

  const sizeClasses =
    size === 'xs'
      ? 'w-full max-w-[96px] aspect-[100/138]'
      : size === 'sm'
        ? 'w-full max-w-[128px] aspect-[100/140]'
        : 'w-full max-w-[158px] aspect-[100/140]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col justify-between overflow-hidden bg-[#120e0b] text-left shadow-[0_6px_16px_rgba(0,0,0,0.85)] transition-transform active:scale-[0.97] ${sizeClasses} ${
        dimmed ? 'opacity-45' : ''
      } ${
        selected
          ? 'ring-2 ring-[#fbbf24] ring-offset-1 ring-offset-[#120d09]'
          : ''
      }`}
      aria-label={`${specimen.name}, ${specimen.stars} Sterne, ${specimen.primaryRace}`}
    >
      {/* Full-Bleed Stylized Concept Art Window (Dark Ashen Wasteland + Creature Artwork) */}
      <div className="pointer-events-none absolute inset-x-[5%] top-[12.5%] bottom-[21.5%] overflow-hidden bg-[#110d0a]">
        <ConceptArtWastelandBackdrop
          emberIntensity={specimen.stars >= 5 ? 'high' : 'normal'}
        />
        <CutoutSprite
          imageUrl={specimen.imageUrl}
          specimen={specimen}
          alt={specimen.name}
          framed={false}
          breathing={size !== 'xs'}
          glowTone="none"
          className="h-full w-full"
        />
      </div>

      {/* Ornate Dark Bronze & Antique-Gold RPG Card Frame Architecture */}
      <svg
        viewBox="0 0 100 140"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`plate-top-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#261c12" />
            <stop offset="100%" stopColor="#140f0a" />
          </linearGradient>
          <linearGradient id={`plate-bot-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#231910" />
            <stop offset="100%" stopColor="#120d08" />
          </linearGradient>
        </defs>

        {/* Top Header Bronze Plaque & Bottom Engraved Bronze Nameplate */}
        <rect
          x="3"
          y="3"
          width="94"
          height="15"
          fill={`url(#plate-top-${uid})`}
        />
        <rect
          x="3"
          y="109"
          width="94"
          height="28"
          fill={`url(#plate-bot-${uid})`}
        />

        {/* Inner Art Window Bronze Bezel */}
        <rect
          x="5"
          y="17.5"
          width="90"
          height="92"
          fill="none"
          stroke={outerGold}
          strokeWidth="1.4"
        />

        {/* Outer Dark Iron Trench + Sculpted Bronze-Gold Card Frame */}
        <rect
          x="1.5"
          y="1.5"
          width="97"
          height="137"
          rx="3"
          fill="none"
          stroke="#0d0906"
          strokeWidth="2.4"
        />
        <rect
          x="3.2"
          y="3.2"
          width="93.6"
          height="133.6"
          rx="2"
          fill="none"
          stroke={outerGold}
          strokeWidth="2.1"
        />
        <rect
          x="5.4"
          y="5.4"
          width="89.2"
          height="129.2"
          rx="1.5"
          fill="none"
          stroke={innerGold}
          strokeWidth="0.7"
          strokeOpacity="0.55"
        />

        {/* Engraved Divider Bar Above Creature Name */}
        <line
          x1="5"
          y1="109.5"
          x2="95"
          y2="109.5"
          stroke={innerGold}
          strokeWidth="1.1"
          strokeOpacity="0.8"
        />

        {/* Corner Filigree Scrolls & Gold Rivets */}
        <path
          d="M 3 13 L 3 3 L 13 3 M 87 3 L 97 3 L 97 13 M 3 127 L 3 137 L 13 137 M 87 137 L 97 137 L 97 127"
          fill="none"
          stroke={innerGold}
          strokeWidth="1.7"
        />
        <circle cx="6.5" cy="6.5" r="1.2" fill={innerGold} />
        <circle cx="93.5" cy="6.5" r="1.2" fill={innerGold} />
        <circle cx="6.5" cy="133.5" r="1.2" fill={innerGold} />
        <circle cx="93.5" cy="133.5" r="1.2" fill={innerGold} />
      </svg>

      {/* Top Row: Rarity Stars & Faction Tag */}
      <div className="relative z-20 flex w-full items-center justify-between px-2 pt-1.5">
        <span
          className={`font-mono font-bold tracking-tighter ${
            specimen.awakening > 0
              ? 'text-[#67e8f9] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
              : 'text-[#fbbf24] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
          } ${size === 'xs' ? 'text-[8.5px]' : 'text-[10px]'}`}
        >
          {'★'.repeat(specimen.stars)}
          {specimen.awakening > 0 ? `+${specimen.awakening}` : ''}
        </span>

        <div className="flex items-center gap-0.5">
          {isSealed && (
            <ShieldCheck
              className={`${size === 'xs' ? 'h-2.5 w-2.5' : 'h-3 w-3'} text-[#fbbf24]`}
              aria-label="Urform versiegelt"
            />
          )}
          {specimen.locked && (
            <Lock
              className={`${size === 'xs' ? 'h-2.5 w-2.5' : 'h-3 w-3'} text-[#f87171]`}
              aria-label="Gesperrt"
            />
          )}
          <span
            className={`font-mono font-bold text-[#f3e3c3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
              size === 'xs' ? 'text-[7.5px]' : 'text-[8.5px]'
            }`}
          >
            {primaryTheme.shortCode}
            {secondaryTheme ? `/${secondaryTheme.shortCode}` : ''}
          </span>
        </div>
      </div>

      {/* Optional AI-Unikat / REINFORM & Team Slot Overlays docked neatly at bottom of Art Window */}
      {isPureForm ? (
        <div className="pointer-events-none absolute left-1.5 bottom-[23%] z-20 border border-[#fbbf24] bg-[#241807]/95 px-1 py-0.2 font-display text-[6.5px] font-bold tracking-wide text-[#fde68a] shadow">
          REINFORM
        </div>
      ) : specimen.isAiForged ? (
        <div className="pointer-events-none absolute left-1.5 bottom-[23%] z-20 border border-[#c9a461] bg-[#16120d]/95 px-1 py-0.2 font-display text-[7px] font-bold tracking-wide text-[#fcd34d] shadow">
          KI-Unikat
        </div>
      ) : null}

      {(teamSlotIndex || badgeText) && (
        <div className="pointer-events-none absolute right-1.5 bottom-[23%] z-20 border border-[#e5c171] bg-[#2a1d0d]/95 px-1 py-0.2 font-mono text-[7.5px] font-bold text-[#fde68a] shadow">
          {teamSlotIndex ? `T${teamSlotIndex}` : badgeText}
        </div>
      )}

      {/* Bottom Dark Bronze Engraved Name & Combat Stats */}
      <div className="relative z-20 mt-auto w-full px-2 pb-1.5 pt-0.5 text-center">
        <p
          className={`truncate font-display font-bold leading-tight text-[#f5e6c8] ${
            size === 'xs' ? 'text-[8.5px]' : 'text-[10px]'
          }`}
        >
          {specimen.name}
        </p>
        {size !== 'xs' && (
          <p className="truncate font-mono text-[8px] font-semibold tabular-nums leading-tight text-[#d4b886]">
            {specimen.atk} ATK · {specimen.speed} SPD
          </p>
        )}
      </div>
    </button>
  );
}
