import { useCallback, useEffect, useMemo, useState } from 'react';
import { Hammer, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  ALL_RACES,
  AnatomyNote,
  BASE_SPECIES,
  CreatureSpecimen,
  normalizeLegacyRace,
  playSfx,
  RACE_LORE_CODEX,
  RaceId,
} from '../gameData';
import {
  BASE_PARTS_BY_ID,
  BodyZoneId,
  buildChimeraComboKey,
  computePromotedStars,
  createUrCodexSpecimen,
  OwnedPartsMap,
  resolveCatalogPartIdsForSpecimen,
  UR_CHARACTER_CATALOG,
  UR_CHARACTERS_BY_ID,
} from '../partCatalog';
import {
  CharacterCachedPartsStatus,
  fuseOrLoadChimeraWithNanoBanana,
  generateUrCharacterAnatomySheet,
  getCachedChimeraImageUrl,
  getCharacterCachedParts,
  isLocalOfflineFusionActive,
} from '../forgeArchiveStore';
import {
  ConceptArtBronzeFrameSvg,
  ConceptArtWastelandBackdrop,
  CutoutSprite,
} from './MonsterPortrait';

interface BestiaryModalProps {
  roster: CreatureSpecimen[];
  ownedParts?: OwnedPartsMap;
  initialUid?: string;
  extraSpecimen?: CreatureSpecimen | null;
  muted?: boolean;
  onUpdateSpecimen?: (uid: string, updates: Partial<CreatureSpecimen>) => void;
  onPartCacheGenerated?: (archetypeName: string) => void;
  onOpenSchmiede?: () => void;
  onClose: () => void;
}

function sanitizeTechniqueSummary(raw: string): string {
  let text = (raw ?? '').trim();
  while (text.endsWith('))')) {
    const openCount = (text.match(/\(/g) ?? []).length;
    const closeCount = (text.match(/\)/g) ?? []).length;
    if (closeCount > openCount) {
      text = text.slice(0, -1).trimEnd();
    } else {
      break;
    }
  }
  return text;
}

function resolveFourZoneAnatomyNotes(
  entry: CreatureSpecimen
): [AnatomyNote, AnatomyNote, AnatomyNote, AnatomyNote] {
  const notes = entry.anatomyNotes ?? [];

  if (notes.length >= 4) {
    return [notes[0], notes[1], notes[2], notes[3]];
  }

  if (entry.uid.startsWith('forged5_') && notes.length === 3) {
    const legacyTorso = notes[0];
    const legacyHead = notes[1];
    const legacyLimbs = notes[2];

    const rawLimbsLabel = legacyLimbs.title
      .replace(/^Glieder:\s*/i, '')
      .trim();
    const splitParts = rawLimbsLabel
      .split(/\s*&\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    const armPartLabel =
      entry.organSlots.arms ??
      splitParts[0] ??
      entry.organSlots.limbs ??
      entry.name;
    const legPartLabel =
      entry.organSlots.legs ?? splitParts[1] ?? splitParts[0] ?? armPartLabel;

    return [
      legacyHead,
      legacyTorso,
      {
        title: `Arme: ${armPartLabel}`,
        detail: `Schlagtechnik · ${entry.attack2.name}.`,
      },
      {
        title: `Beine: ${legPartLabel}`,
        detail: `Laufwerk · ${entry.speed} SPD & ${entry.critChance} % Krit.`,
      },
    ];
  }

  const tpl = BASE_SPECIES[entry.speciesKey];
  const headBase = notes[1] ??
    tpl?.baseTorsoNote ?? {
      title: entry.name,
      detail: entry.attack1.name,
    };
  const torsoBase = notes[0] ??
    tpl?.donorCrestNote ?? {
      title: entry.passiveCore.name,
      detail: entry.passiveCore.summary,
    };
  const legsBase = notes[2] ??
    tpl?.limbNote ?? {
      title: 'Kampflaufwerk',
      detail: `${entry.speed} SPD & ${entry.critChance} % Krit.`,
    };

  const prefixIfMissing = (prefix: string, title: string) =>
    title.toLowerCase().startsWith(`${prefix.toLowerCase()}:`)
      ? title
      : `${prefix}: ${title}`;

  return [
    {
      title: prefixIfMissing('Kopf', headBase.title),
      detail: headBase.detail,
    },
    {
      title: prefixIfMissing('Rumpf', torsoBase.title),
      detail: torsoBase.detail,
    },
    {
      title: `Arme: ${entry.attack2.name}`,
      detail: `Schlagtechnik · ${sanitizeTechniqueSummary(entry.attack2.summary)}.`,
    },
    {
      title: prefixIfMissing('Beine', legsBase.title),
      detail: `${legsBase.detail} (${entry.speed} SPD & ${entry.critChance} % Krit)`,
    },
  ];
}

function UrCodexAnatomyPreview({
  characterParts,
  creatureName,
  stars,
}: {
  characterParts: CharacterCachedPartsStatus | null;
  creatureName: string;
  stars: 3 | 4 | 5;
}) {
  const headUrl = characterParts?.urls.head ?? null;
  const torsoUrl = characterParts?.urls.torso ?? null;
  const armsUrl = characterParts?.urls.arms ?? null;
  const legsUrl = characterParts?.urls.legs ?? null;

  return (
    <div className="relative flex h-[212px] w-full flex-col items-center justify-between overflow-hidden bg-[#120e0b] p-2 shadow-[0_6px_18px_rgba(0,0,0,0.85)] sm:h-[226px]">
      <ConceptArtWastelandBackdrop
        emberIntensity={stars >= 5 ? 'high' : 'normal'}
      />

      {/* 4-Chamber Dark Bronze Reliquary Aligned with KOPF / ARME / RUMPF / BEINE Callout Arrows */}
      <div className="relative z-10 grid h-[174px] w-full grid-rows-3 gap-1 sm:h-[188px]">
        {/* Row 1: KOPF (Top Center) */}
        <div className="relative mx-auto flex h-full w-[56%] items-center justify-center overflow-hidden border border-[#9b7a45]/75 bg-[#140f0b]/90">
          <ConceptArtWastelandBackdrop emberIntensity="subtle" />
          {headUrl ? (
            <img
              src={headUrl}
              alt={`${creatureName} Kopf`}
              referrerPolicy="no-referrer"
              className="relative z-10 h-full w-full object-cover"
            />
          ) : (
            <svg
              viewBox="0 0 80 50"
              className="relative z-10 h-full w-full opacity-80"
              aria-hidden="true"
            >
              <path
                d="M 24 10 Q 40 3 56 10 L 60 34 Q 40 45 20 34 Z"
                fill="#241a12"
                stroke="#d6b26a"
                strokeWidth="1.4"
              />
              <circle cx="33" cy="24" r="2.2" fill="#f59e0b" />
              <circle cx="47" cy="24" r="2.2" fill="#f59e0b" />
            </svg>
          )}
          <span className="pointer-events-none absolute right-1 bottom-0.5 z-20 bg-[#120d09]/85 px-1 font-mono text-[7.5px] font-bold text-[#e5c171]">
            KOPF
          </span>
        </div>

        {/* Row 2: ARME (Left) & RUMPF (Right) */}
        <div className="grid grid-cols-2 gap-1">
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden border border-[#9b7a45]/75 bg-[#140f0b]/90">
            <ConceptArtWastelandBackdrop emberIntensity="subtle" />
            {armsUrl ? (
              <img
                src={armsUrl}
                alt={`${creatureName} Arme`}
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-full object-cover"
              />
            ) : (
              <svg
                viewBox="0 0 80 50"
                className="relative z-10 h-full w-full opacity-80"
                aria-hidden="true"
              >
                <path
                  d="M 26 8 L 10 26 L 16 44 L 26 38 L 24 24 L 32 16 Z M 54 8 L 70 26 L 64 44 L 54 38 L 56 24 L 48 16 Z"
                  fill="#241a12"
                  stroke="#d6b26a"
                  strokeWidth="1.3"
                />
              </svg>
            )}
            <span className="pointer-events-none absolute left-1 bottom-0.5 z-20 bg-[#120d09]/85 px-1 font-mono text-[7.5px] font-bold text-[#e5c171]">
              ARME
            </span>
          </div>

          <div className="relative flex h-full w-full items-center justify-center overflow-hidden border border-[#9b7a45]/75 bg-[#140f0b]/90">
            <ConceptArtWastelandBackdrop emberIntensity="subtle" />
            {torsoUrl ? (
              <img
                src={torsoUrl}
                alt={`${creatureName} Rumpf`}
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-full object-cover"
              />
            ) : (
              <svg
                viewBox="0 0 80 50"
                className="relative z-10 h-full w-full opacity-80"
                aria-hidden="true"
              >
                <path
                  d="M 20 8 Q 40 3 60 8 L 54 43 Q 40 47 26 43 Z"
                  fill="#241a12"
                  stroke="#d6b26a"
                  strokeWidth="1.4"
                />
              </svg>
            )}
            <span className="pointer-events-none absolute right-1 bottom-0.5 z-20 bg-[#120d09]/85 px-1 font-mono text-[7.5px] font-bold text-[#e5c171]">
              RUMPF
            </span>
          </div>
        </div>

        {/* Row 3: BEINE (Bottom Center) */}
        <div className="relative mx-auto flex h-full w-[64%] items-center justify-center overflow-hidden border border-[#9b7a45]/75 bg-[#140f0b]/90">
          <ConceptArtWastelandBackdrop emberIntensity="subtle" />
          {legsUrl ? (
            <img
              src={legsUrl}
              alt={`${creatureName} Beine`}
              referrerPolicy="no-referrer"
              className="relative z-10 h-full w-full object-cover"
            />
          ) : (
            <svg
              viewBox="0 0 80 50"
              className="relative z-10 h-full w-full opacity-80"
              aria-hidden="true"
            >
              <path
                d="M 24 6 L 16 42 L 28 45 L 36 22 L 44 22 L 52 45 L 64 42 L 56 6 Z"
                fill="#241a12"
                stroke="#d6b26a"
                strokeWidth="1.4"
              />
            </svg>
          )}
          <span className="pointer-events-none absolute right-1 bottom-0.5 z-20 bg-[#120d09]/85 px-1 font-mono text-[7.5px] font-bold text-[#e5c171]">
            BEINE
          </span>
        </div>
      </div>

      {/* 4-Slot Cache Status Bar Inside Dark Bronze Card Footer */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-1 font-mono text-[8.5px] font-bold">
        {(
          [
            ['Kopf', Boolean(headUrl)],
            ['Rumpf', Boolean(torsoUrl)],
            ['Arme', Boolean(armsUrl)],
            ['Beine', Boolean(legsUrl)],
          ] as const
        ).map(([label, ready]) => (
          <span
            key={label}
            className={`border px-1 py-0.2 ${
              ready
                ? 'border-[#c9a461] bg-[#1e170e] text-[#fde68a]'
                : 'border-[#5c482c] bg-[#140f0b] text-[#9c8663]'
            }`}
          >
            {label} {ready ? '✓' : '○'}
          </span>
        ))}
      </div>

      <ConceptArtBronzeFrameSvg tone={stars >= 5 ? 'gold' : 'bronze'} />
    </div>
  );
}

export function BestiaryModal({
  roster,
  ownedParts = {},
  initialUid,
  extraSpecimen,
  muted = false,
  onUpdateSpecimen,
  onPartCacheGenerated,
  onOpenSchmiede,
  onClose,
}: BestiaryModalProps) {
  const [viewMode, setViewMode] = useState<'roster' | 'codex'>('roster');
  const [raceFilter, setRaceFilter] = useState<RaceId | 'ALL'>('ALL');
  const [codexOverrides, setCodexOverrides] = useState<
    Record<string, Partial<CreatureSpecimen>>
  >({});
  const [cacheRefreshTick, setCacheRefreshTick] = useState<number>(0);

  const [isRegeneratingAi, setIsRegeneratingAi] = useState<boolean>(false);
  const [regenActionLabel, setRegenActionLabel] = useState<string>(
    'Nano Banana 3 verschmilzt die 4 Teile…'
  );
  const [regenElapsedMs, setRegenElapsedMs] = useState<number>(0);
  const [regenTechnicalError, setRegenTechnicalError] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!isRegeneratingAi) {
      setRegenElapsedMs(0);
      return;
    }
    const startedAt = Date.now();
    setRegenElapsedMs(0);
    const id = window.setInterval(() => {
      setRegenElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => window.clearInterval(id);
  }, [isRegeneratingAi]);

  // Build all 64 Ur-Wesen (8 Races × 8 Ur-Charaktere) for UR-KODEX (64 ARTEN)
  const codexSpecimens = useMemo(
    () =>
      UR_CHARACTER_CATALOG.map((arch) => {
        const sp = createUrCodexSpecimen(arch);
        const comboImg = sp.forgedPartIds
          ? getCachedChimeraImageUrl(buildChimeraComboKey(sp.forgedPartIds))
          : null;
        const withCombo = comboImg
          ? {
              ...sp,
              imageUrl: comboImg,
              isAiForged: true,
              aiModel: 'gemini-nano-banana-3',
            }
          : sp;
        const override = codexOverrides[sp.uid];
        return override ? { ...withCombo, ...override } : withCombo;
      }),
    [cacheRefreshTick, codexOverrides]
  );

  const ownedList = useMemo(
    () =>
      extraSpecimen && !roster.some((m) => m.uid === extraSpecimen.uid)
        ? [extraSpecimen, ...roster]
        : roster,
    [extraSpecimen, roster]
  );

  const sourceList = viewMode === 'roster' ? ownedList : codexSpecimens;
  const combinedList = useMemo(
    () =>
      raceFilter === 'ALL'
        ? sourceList
        : sourceList.filter(
            (m) =>
              normalizeLegacyRace(m.primaryRace) === raceFilter ||
              (m.secondaryRace &&
                normalizeLegacyRace(m.secondaryRace) === raceFilter)
          ),
    [raceFilter, sourceList]
  );

  const [selectedUid, setSelectedUid] = useState<string>(
    initialUid && ownedList.some((m) => m.uid === initialUid)
      ? initialUid
      : (ownedList[0]?.uid ?? '')
  );

  useEffect(() => {
    if (initialUid && ownedList.some((m) => m.uid === initialUid)) {
      setViewMode('roster');
      setRaceFilter('ALL');
      setSelectedUid(initialUid);
    }
  }, [initialUid, ownedList]);

  const activeList = combinedList.length > 0 ? combinedList : sourceList;
  const entry = activeList.find((m) => m.uid === selectedUid) ?? activeList[0];

  const activeUrArchetypeId = useMemo(() => {
    if (!entry || !entry.uid.startsWith('urcodex_')) return null;
    const archId = entry.uid.replace(/^urcodex_/, '');
    return UR_CHARACTERS_BY_ID.has(archId) ? archId : null;
  }, [entry]);

  const activeUrCachedParts = useMemo(
    () =>
      activeUrArchetypeId
        ? getCharacterCachedParts(activeUrArchetypeId)
        : null,
    [activeUrArchetypeId, cacheRefreshTick]
  );

  // 1-Call 2x2 Character Sheet Generation in UR-KODEX (64 ARTEN) — Cache-Only!
  const handleGenerateUrCodexCharacter = useCallback(async () => {
    if (!activeUrArchetypeId || isRegeneratingAi) return;
    const arch = UR_CHARACTERS_BY_ID.get(activeUrArchetypeId);
    if (!arch) return;

    setRegenTechnicalError(null);
    setRegenActionLabel(
      `Nano Banana 3 zeichnet 2×2-Anatomie für „${arch.archetypeName}“…`
    );
    setIsRegeneratingAi(true);
    playSfx('shrine', muted);

    try {
      await generateUrCharacterAnatomySheet(activeUrArchetypeId, true);
      setCacheRefreshTick((t) => t + 1);
      playSfx('capture', muted);
      onPartCacheGenerated?.(arch.archetypeName);
    } catch (err) {
      const exactTechErr = err instanceof Error ? err.message : String(err);
      setRegenTechnicalError(exactTechErr);
    } finally {
      setIsRegeneratingAi(false);
    }
  }, [activeUrArchetypeId, isRegeneratingAi, muted, onPartCacheGenerated]);

  // Re-Forge Full Fused Creature Portrait (100% Offline Local Canvas once images are loaded!)
  const handleRegenerateAiFusion = useCallback(async () => {
    if (!entry || isRegeneratingAi) return;

    setRegenTechnicalError(null);
    setRegenActionLabel(
      isLocalOfflineFusionActive()
        ? 'Lokale Offline-Fusion setzt die 4 Teile neu zusammen (0 API-Calls)…'
        : 'Nano Banana 3 verschmilzt die 4 Teile…'
    );
    setIsRegeneratingAi(true);
    playSfx('shrine', muted);

    try {
      const { equipped, partLevels } = resolveCatalogPartIdsForSpecimen(entry);

      const resolvePartStars = (zone: BodyZoneId): 3 | 4 | 5 => {
        const pid = equipped[zone];
        const own = ownedParts[pid];
        if (own?.stars) return own.stars;
        const base = BASE_PARTS_BY_ID.get(pid)?.baseStars ?? entry.stars;
        return computePromotedStars(base, partLevels[zone]);
      };

      const partStars: Record<BodyZoneId, 3 | 4 | 5> = {
        head: resolvePartStars('head'),
        torso: resolvePartStars('torso'),
        arms: resolvePartStars('arms'),
        legs: resolvePartStars('legs'),
      };

      const fused = await fuseOrLoadChimeraWithNanoBanana({
        specimenUid: entry.uid,
        equipped,
        partLevels,
        partStars,
        creatureName: entry.name,
        synergyLabel: entry.dnaLabel,
        spd: entry.speed,
        critChance: entry.critChance,
        forceRegenerate: true,
      });

      const updates: Partial<CreatureSpecimen> = {
        imageUrl: fused.dataUrl,
        isAiForged: true,
        aiModel: fused.usedLocalFusion
          ? 'local-canvas-fusion'
          : 'gemini-nano-banana-3',
        aiGeneratedAt: fused.generatedAt,
        forgedPartIds: { ...equipped },
        forgedPartLevels: { ...partLevels },
      };

      if (viewMode === 'codex' || entry.uid.startsWith('urcodex_')) {
        setCodexOverrides((prev) => ({
          ...prev,
          [entry.uid]: updates,
        }));
      } else {
        onUpdateSpecimen?.(entry.uid, updates);
      }

      playSfx('fusion', muted);
    } catch (err) {
      const exactTechErr = err instanceof Error ? err.message : String(err);
      setRegenTechnicalError(exactTechErr);
    } finally {
      setIsRegeneratingAi(false);
    }
  }, [entry, isRegeneratingAi, muted, onUpdateSpecimen, ownedParts, viewMode]);

  // Clean Parchment Empty State if Roster is Empty (e.g. right after Fresh Schmiede Start)
  if (!entry) {
    return (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/84 p-2.5 sm:p-3"
        role="dialog"
        aria-modal="true"
        aria-label="Bestiarium"
      >
        <div className="parchment-sheet relative max-h-[94dvh] w-full max-w-lg overflow-y-auto border-[3px] border-[#16110b] p-4 text-[#1d160e] sm:p-5">
          <div className="flex items-start justify-between gap-2 border-b-2 border-[#231a10] pb-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#140f0a] sm:text-base">
                Bestiarium · Schmiede-Archiv
              </h2>
              <p className="mt-0.5 text-xs italic text-[#3b2e1e]">
                Deine erweckten KI-Chimären (0 erweckt)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bestiarium schließen"
              className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1d160e] bg-[#b59f79] text-[#140f0a] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('roster')}
              className="border border-[#231a10] bg-[#221a12] px-2.5 py-1 font-display text-[10.5px] font-bold uppercase text-[#fde68a]"
            >
              MEINE WESEN (0)
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('codex');
                setSelectedUid(codexSpecimens[0]?.uid ?? '');
              }}
              className="border border-[#231a10] bg-[#b7a17b] px-2.5 py-1 font-display text-[10.5px] font-bold uppercase text-[#261c11]"
            >
              UR-KODEX ({codexSpecimens.length} ARTEN)
            </button>
          </div>

          <div className="my-8 flex flex-col items-center justify-center border border-dashed border-[#3b2e1e]/60 bg-[#c9b48e]/60 p-5 text-center">
            <Sparkles className="h-8 w-8 text-[#5c3d14]" />
            <p className="mt-2 font-display text-sm font-bold text-[#140f0a]">
              Noch keine Chimären unter „MEINE WESEN“ erweckt
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#382b1c]">
              Ziehe Körperteile aus den 256 Teilen über Schriftrollen, schmiede
              deine erste Chimäre oder wechsle oben auf{' '}
              <strong>UR-KODEX (64 ARTEN)</strong>, um alle 64 Ur-Wesen der 8
              Rassen einzusehen!
            </p>
            {onOpenSchmiede && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSchmiede();
                }}
                className="mt-3.5 flex min-h-[42px] items-center justify-center gap-2 border-2 border-[#140f0a] bg-[#221a12] px-4 py-2 font-display text-xs font-bold tracking-wide text-[#fde68a] active:scale-95"
              >
                <Hammer className="h-3.5 w-3.5 text-[#fbbf24]" />
                <span>Jetzt zur Kreaturen-Schmiede</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-center border-2 border-[#140f0a] bg-[#221a12] px-4 py-2 font-display text-xs font-bold tracking-wide text-[#efe3c8]"
          >
            Bestiarium schließen
          </button>
        </div>
      </div>
    );
  }

  const primaryRaceClean = normalizeLegacyRace(entry.primaryRace);
  const secondaryRaceClean = entry.secondaryRace
    ? normalizeLegacyRace(entry.secondaryRace)
    : undefined;

  const isPurebloodEntry =
    entry.dnaLabel?.includes('REINFORM') ||
    Boolean(entry.fieldTraits?.some((t) => t.includes('REINFORM')));

  const starLabel = `${'★'.repeat(entry.stars)}${entry.awakening > 0 ? ` +${entry.awakening} Erweckt` : ''}`;
  const genTitle = activeUrArchetypeId
    ? `Ur-Kodex (${primaryRaceClean}) · ${starLabel}`
    : entry.uid.startsWith('forged5_') || entry.isAiForged
      ? `Kreaturen-Schmiede · ${starLabel}`
      : `Grundrasse: ${primaryRaceClean} · ${starLabel}`;

  const headOrigin =
    BASE_SPECIES[entry.organSlots.head]?.name ??
    entry.organSlots.head ??
    entry.name;
  const dorsalOrigin =
    BASE_SPECIES[entry.organSlots.dorsal]?.name ??
    entry.organSlots.dorsal ??
    entry.name;
  const rawArmsSlot =
    entry.organSlots.arms ??
    entry.organSlots.limbs?.split(/\s*&\s*/)[0] ??
    entry.name;
  const armsOrigin =
    BASE_SPECIES[rawArmsSlot]?.name ?? rawArmsSlot ?? entry.name;
  const rawLegsSlot =
    entry.organSlots.legs ??
    entry.organSlots.limbs?.split(/\s*&\s*/)[1] ??
    rawArmsSlot;
  const legsOrigin =
    BASE_SPECIES[rawLegsSlot]?.name ?? rawLegsSlot ?? entry.name;

  const fourZoneNotes = resolveFourZoneAnatomyNotes(entry);
  const distinctPartOrigins = Array.from(
    new Set([headOrigin, dorsalOrigin, armsOrigin, legsOrigin].filter(Boolean))
  );

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/84 p-2.5 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Bestiarium"
    >
      <div className="parchment-sheet relative max-h-[94dvh] w-full max-w-lg overflow-y-auto overscroll-contain border-[3px] border-[#16110b] p-3.5 pb-5 text-[#1d160e] touch-pan-y sm:p-5">
        {/* Header + Close Button */}
        <div className="mb-2 border-b-2 border-[#231a10] pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate font-display text-sm font-bold leading-tight text-[#140f0a] sm:text-base">
                  {genTitle}
                </h2>
                {isPurebloodEntry && (
                  <span className="border border-[#5c3d14] bg-[#221a12] px-1.5 py-0.2 font-display text-[9px] font-bold tracking-wide text-[#fde047]">
                    REINFORM (+15 % Alle Werte)
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs italic text-[#3b2e1e]">
                Bestiarium-Studie: {entry.name} · {entry.dnaLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bestiarium schließen"
              className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1d160e] bg-[#b59f79] text-[#140f0a] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* MEINE WESEN vs UR-KODEX (64 ARTEN) Switch */}
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              disabled={isRegeneratingAi}
              onClick={() => {
                setRegenTechnicalError(null);
                setViewMode('roster');
                setSelectedUid(ownedList[0]?.uid ?? '');
              }}
              className={`border border-[#231a10] px-2.5 py-1 font-display text-[10.5px] font-bold uppercase whitespace-nowrap ${
                viewMode === 'roster'
                  ? 'bg-[#221a12] text-[#fde68a]'
                  : 'bg-[#b7a17b] text-[#261c11]'
              }`}
            >
              MEINE WESEN ({ownedList.length})
            </button>
            <button
              type="button"
              disabled={isRegeneratingAi}
              onClick={() => {
                setRegenTechnicalError(null);
                setViewMode('codex');
                const firstInFilter =
                  raceFilter === 'ALL'
                    ? codexSpecimens[0]
                    : (codexSpecimens.find((m) => m.primaryRace === raceFilter) ??
                      codexSpecimens[0]);
                setSelectedUid(firstInFilter?.uid ?? '');
              }}
              className={`border border-[#231a10] px-2.5 py-1 font-display text-[10.5px] font-bold uppercase whitespace-nowrap ${
                viewMode === 'codex'
                  ? 'bg-[#221a12] text-[#fde68a]'
                  : 'bg-[#b7a17b] text-[#261c11]'
              }`}
            >
              UR-KODEX ({codexSpecimens.length} ARTEN)
            </button>
          </div>

          {/* 8-Race Filter Strip */}
          <div className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              disabled={isRegeneratingAi}
              onClick={() => setRaceFilter('ALL')}
              className={`shrink-0 border border-[#231a10] px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                raceFilter === 'ALL'
                  ? 'bg-[#3b2310] text-[#fde68a]'
                  : 'bg-[#bfa982] text-[#261c11]'
              }`}
            >
              Alle ({sourceList.length})
            </button>
            {ALL_RACES.map((r) => (
              <button
                key={r}
                type="button"
                disabled={isRegeneratingAi}
                onClick={() => setRaceFilter(r)}
                className={`shrink-0 border border-[#231a10] px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                  raceFilter === r
                    ? 'bg-[#3b2310] text-[#fde68a]'
                    : 'bg-[#bfa982] text-[#261c11]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Horizontally Scrollable Specimen Tabs */}
          <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
            {activeList.map((mon) => {
              const urId = mon.uid.startsWith('urcodex_')
                ? mon.uid.replace(/^urcodex_/, '')
                : null;
              const urCache = urId ? getCharacterCachedParts(urId) : null;
              return (
                <button
                  key={mon.uid}
                  type="button"
                  disabled={isRegeneratingAi}
                  onClick={() => {
                    setRegenTechnicalError(null);
                    setSelectedUid(mon.uid);
                  }}
                  className={`flex min-h-[34px] shrink-0 items-center gap-1.5 border border-[#231a10] px-2.5 py-1 font-display text-[11px] font-bold whitespace-nowrap transition-colors ${
                    entry.uid === mon.uid
                      ? 'bg-[#221a12] text-[#efe3c8]'
                      : 'bg-[#b7a17b] text-[#261c11] hover:bg-[#ad966e]'
                  }`}
                >
                  <span>{mon.name}</span>
                  {(mon.isAiForged || urCache?.allCached) && (
                    <span className="border border-[#d4af63]/80 bg-[#142922] px-1 py-0.2 font-display text-[8px] font-bold text-[#6ee7b7]">
                      {urCache ? '4/4' : 'KI'}
                    </span>
                  )}
                  <span className="font-mono text-[9px] opacity-80">
                    {mon.stars}★{mon.awakening > 0 ? `+${mon.awakening}` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Prominent Technical API Error Banner Inside Bestiarium Card (No Silent Fallback!) */}
        {regenTechnicalError && (
          <div
            role="alert"
            className="mb-2.5 border-2 border-[#991b1b] bg-[#2a0e10] p-2.5 text-[#fee2e2] shadow-md select-text"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-[11px] font-bold text-[#fca5a5]">
                KI-Bildgenerierung fehlgeschlagen (gemini-nano-banana-3)
              </p>
              <button
                type="button"
                onClick={() => setRegenTechnicalError(null)}
                aria-label="Fehlermeldung schließen"
                className="flex h-5 w-5 shrink-0 items-center justify-center border border-[#f87171]/50 bg-[#3f1316] text-[#fecaca]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="mt-1 max-h-32 overflow-y-auto break-words font-mono text-[10.5px] leading-snug text-[#fef2f2]">
              {regenTechnicalError}
            </p>
          </div>
        )}

        {/* ================================================================ */}
        {/* 4-ZONE ANATOMICAL SPLIT (KOPF, RUMPF, ARME, BEINE) + 4 ARROWS    */}
        {/* Re-Forge / Generate buttons live BELOW this container so the     */}
        {/* bottom BEINE arrow is never covered or overlapped!               */}
        {/* ================================================================ */}
        <div className="relative grid min-h-[218px] grid-cols-12 items-stretch gap-2 py-1 sm:min-h-[234px]">
          <div className="z-10 col-span-5 grid grid-rows-4 items-center gap-1.5 pr-1.5 text-[10.5px] leading-snug text-[#1f170f] sm:text-[11.5px]">
            {fourZoneNotes.map((note, idx) => (
              <div key={`${note.title}_${idx}`}>
                <p className="font-display font-bold underline decoration-[#231a10] decoration-1 underline-offset-2">
                  {note.title}
                </p>
                <p className="mt-0.5 text-[#382b1c]">{note.detail}</p>
              </div>
            ))}
          </div>

          <div className="relative z-20 col-span-7 flex flex-col items-center justify-center">
            {/* „KI-Unikat“ Badge docked cleanly inside top-right corner of the Dark Bronze Concept Art Card */}
            {entry.isAiForged && entry.imageUrl && (
              <div
                title="Echt generiertes Nano Banana 3 Stylized Concept Art Unikat"
                className="absolute right-1.5 top-1.5 z-30 flex items-center gap-1 border border-[#e5c171] bg-[#17120c]/95 px-2 py-0.5 font-display text-[9.5px] font-bold tracking-wide text-[#fde68a] shadow-md"
              >
                <Sparkles className="h-3 w-3 shrink-0 text-[#fbbf24]" />
                <span>KI-Unikat</span>
              </div>
            )}

            {/* Rarity & Faction Plaque docked inside top-left corner of the Dark Bronze Concept Art Card */}
            <div className="pointer-events-none absolute left-1.5 top-1.5 z-30 flex items-center gap-1 border border-[#9b7a45]/90 bg-[#17120c]/92 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#fbbf24] shadow">
              <span>{'★'.repeat(entry.stars)}</span>
              <span className="text-[#e5d5b5]">· {primaryRaceClean}</span>
            </div>

            {activeUrArchetypeId && !entry.imageUrl ? (
              <UrCodexAnatomyPreview
                characterParts={activeUrCachedParts}
                creatureName={entry.name}
                stars={entry.stars}
              />
            ) : (
              <div className="flex w-full flex-1 items-center justify-center">
                <CutoutSprite
                  imageUrl={entry.imageUrl}
                  specimen={entry}
                  alt={entry.name}
                  breathing
                  framed
                  frameTone={entry.stars >= 5 ? 'gold' : 'bronze'}
                  glowTone="none"
                  className="aspect-square h-[212px] w-full max-w-[226px] sm:h-[226px]"
                />
              </div>
            )}
          </div>

          {/* 4 Calibrated Antique-Gold & Dark-Bronze Callout Arrows (High contrast over both parchment & dark card!) */}
          <svg
            viewBox="0 0 400 240"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="ink-arrow"
                viewBox="0 0 10 10"
                refX="7.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5"
                  fill="none"
                  stroke="#120d08"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5"
                  fill="none"
                  stroke="#f3cf7a"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </marker>
            </defs>

            {/* 1. KOPF -> Upper Cranium / Head */}
            <path
              d="M 162 30 Q 222 18, 282 44"
              fill="none"
              stroke="#120d08"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M 162 30 Q 222 18, 282 44"
              fill="none"
              stroke="#e5c171"
              strokeWidth="1.8"
              strokeLinecap="round"
              markerEnd="url(#ink-arrow)"
            />

            {/* 2. RUMPF -> Central Chest / Torso */}
            <path
              d="M 162 90 Q 238 86, 314 108"
              fill="none"
              stroke="#120d08"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M 162 90 Q 238 86, 314 108"
              fill="none"
              stroke="#e5c171"
              strokeWidth="1.8"
              strokeLinecap="round"
              markerEnd="url(#ink-arrow)"
            />

            {/* 3. ARME -> Forearm / Claw Region */}
            <path
              d="M 162 150 Q 196 146, 232 128"
              fill="none"
              stroke="#120d08"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M 162 150 Q 196 146, 232 128"
              fill="none"
              stroke="#e5c171"
              strokeWidth="1.8"
              strokeLinecap="round"
              markerEnd="url(#ink-arrow)"
            />

            {/* 4. BEINE -> Lower Body / Legs Region (unobstructed!) */}
            <path
              d="M 162 208 Q 222 214, 280 192"
              fill="none"
              stroke="#120d08"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M 162 208 Q 222 214, 280 192"
              fill="none"
              stroke="#e5c171"
              strokeWidth="1.8"
              strokeLinecap="round"
              markerEnd="url(#ink-arrow)"
            />
          </svg>

          {/* Visible Live Nano Banana 3 Loading Overlay with Timer during Generation */}
          {isRegeneratingAi && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 z-40 flex flex-col items-center justify-center border-2 border-[#a68750] bg-[#0b1014]/92 px-4 text-center text-[#efe3c8] backdrop-blur-xs"
            >
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg
                  viewBox="0 0 120 120"
                  className="animate-rune-spin h-full w-full text-[#e5c278]"
                  aria-hidden="true"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeDasharray="10 6"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="38"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                  />
                </svg>
                <Sparkles className="absolute h-6 w-6 animate-pulse text-[#fde68a]" />
              </div>
              <p className="mt-2.5 font-display text-xs font-bold tracking-wide text-[#fde68a] sm:text-sm">
                {regenActionLabel}
              </p>
              <div className="mt-1.5 border border-[#d4af63]/80 bg-[#141c22] px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#fff3cf]">
                {(regenElapsedMs / 1000).toFixed(1)} s ·{' '}
                {isLocalOfflineFusionActive()
                  ? 'Lokale Canvas-Fusion (0 Calls)'
                  : 'gemini-nano-banana-3'}
              </div>
            </div>
          )}
        </div>

        {/* ================================================================ */}
        {/* ACTION ROW BELOW PORTRAIT & ARROWS (ZERO OVERLAP WITH BEINE!)    */}
        {/* ================================================================ */}
        <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5">
          {activeUrArchetypeId && (
            <button
              type="button"
              disabled={isRegeneratingAi}
              onClick={() => {
                void handleGenerateUrCodexCharacter();
              }}
              className="flex min-h-[34px] flex-1 items-center justify-center gap-1.5 border border-[#1d160e] bg-gradient-to-b from-[#493616] to-[#241909] px-3 py-1 text-center font-display text-[10px] font-bold tracking-wide text-[#fff3cf] shadow hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 sm:text-[10.5px]"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-[#fbbf24]" />
              <span>
                {activeUrCachedParts?.allCached
                  ? '4 Teile im Cache neu generieren (1 Call)'
                  : 'Diesen Charakter jetzt generieren (1 Call)'}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={isRegeneratingAi}
            onClick={() => {
              void handleRegenerateAiFusion();
            }}
            className="flex min-h-[34px] flex-1 items-center justify-center gap-1.5 border border-[#1d160e] bg-gradient-to-b from-[#3a2a16] to-[#21170c] px-3 py-1 text-center font-display text-[10px] font-bold tracking-wide text-[#fde68a] shadow transition-transform hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 sm:text-[10.5px]"
          >
            <RefreshCw
              className={`h-3 w-3 shrink-0 text-[#fbbf24] ${
                isRegeneratingAi ? 'animate-spin' : ''
              }`}
            />
            <span>
              {isLocalOfflineFusionActive()
                ? 'FUSION LOKAL NEU SCHMIEDEN (0 API-CALLS)'
                : 'FUSION MIT NANO BANANA 3 NEU SCHMIEDEN'}
            </span>
          </button>
        </div>

        {/* Unboxed Stats, Forged Organ Sources & Passive Core */}
        <div className="mt-2 border-t border-[#3b2e1e]/40 pt-2 text-xs text-[#261d13]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-bold tabular-nums">
            <span>{entry.maxHp} LP</span>
            <span aria-hidden="true">·</span>
            <span>{entry.atk} ATK</span>
            <span aria-hidden="true">·</span>
            <span>{entry.def} DEF</span>
            <span aria-hidden="true">·</span>
            <span>{entry.speed} SPD</span>
            <span aria-hidden="true">·</span>
            <span>{entry.critChance} % Krit</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-[#1b3a36]">
            Passiv ({dorsalOrigin}-Rumpf): {entry.passiveCore.name} —{' '}
            {entry.passiveCore.summary}
          </p>
          <p className="mt-0.5 text-[11px] text-[#352819]">
            Technik 1 ({headOrigin}-Kopf): {entry.attack1.name} —{' '}
            {sanitizeTechniqueSummary(entry.attack1.summary)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#352819]">
            Technik 2 ({armsOrigin}-Arme): {entry.attack2.name} —{' '}
            {sanitizeTechniqueSummary(entry.attack2.summary)}
          </p>

          {/* Complete, Uncut Official World Lore & Lineage Codex Inscription */}
          <div className="mt-2.5 border-t border-[#3b2e1e]/35 pt-2 text-[11px] leading-relaxed whitespace-normal break-words text-[#2c2115]">
            <p className="font-display font-bold uppercase tracking-wide text-[#140f0a]">
              Welt-Chronik · {RACE_LORE_CODEX[primaryRaceClean].allegiance}
            </p>
            <p className="mt-1 italic text-[#382b1c]">
              {RACE_LORE_CODEX[primaryRaceClean].originText}
            </p>
            {secondaryRaceClean && secondaryRaceClean !== primaryRaceClean && (
              <p className="mt-1 italic text-[#382b1c]">
                {RACE_LORE_CODEX[secondaryRaceClean].originText}
              </p>
            )}
            {(entry.uid.startsWith('forged5_') ||
              entry.isAiForged ||
              entry.generation > 0) && (
              <p className="mt-1.5 font-medium text-[#1b3a36]">
                Schmiede-Erbe: In der Kreaturen-Schmiede aus{' '}
                {distinctPartOrigins.length > 1
                  ? `den Essenzen von ${distinctPartOrigins.join(', ')}`
                  : `reiner ${headOrigin}-Essenz`}{' '}
                zu einem lebendigen Kampfwesen verschmolzen
                {secondaryRaceClean && secondaryRaceClean !== primaryRaceClean
                  ? ` – vereint mit dem Blut der ${secondaryRaceClean} (${RACE_LORE_CODEX[secondaryRaceClean].allegiance}).`
                  : '.'}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isRegeneratingAi}
          className="mt-3.5 flex min-h-[44px] w-full items-center justify-center border-2 border-[#140f0a] bg-[#221a12] px-4 py-2 font-display text-xs font-bold tracking-wide text-[#efe3c8] whitespace-nowrap active:scale-[0.99] disabled:opacity-50"
        >
          Bestiarium schließen
        </button>
      </div>
    </div>
  );
}
