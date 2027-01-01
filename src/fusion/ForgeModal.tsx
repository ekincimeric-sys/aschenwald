import {
  ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  Download,
  RotateCcw,
  ScrollText,
  Settings,
  Sparkles,
  Square,
  Star,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { ALL_RACES, CreatureSpecimen, playSfx, RaceId } from '../shared/gameData';
import {
  ALL_BODY_ZONES,
  BASE_PART_CATALOG,
  BASE_PARTS_BY_ID,
  BasePartDefinition,
  BodyZoneId,
  computeForgedPreviewFromEquippedParts,
  createForgedChimeraSpecimen,
  ZONE_GERMAN_NAMES,
  ZONE_SHORT_LABELS,
} from './partCatalog';
import {
  executeLocalScrollPull,
  exportFullArchiveAsJsonDownload,
  FullArchiveState,
  fuseLocalChimera,
  getAllRacesCacheProgress,
  getCachedChimeraImageUrl,
  getCachedPartCount,
  getCachedPartImageUrl,
  getKnockoutPoolStats,
  getUnusedOwnedPartsStats,
  importFullArchiveFromJsonFile,
  performFreshSchmiedeReset,
  persistArchiveStateToIndexedDB,
  planSmartChimeraCombinations,
  PulledPartRevealCard,
} from './forgeArchiveStore';
import {
  ConceptArtBronzeFrameSvg,
  ConceptArtWastelandBackdrop,
  RACE_FRAME_THEMES,
} from '../shared/MonsterPortrait';
import { ChimeraRenderer } from './ChimeraRenderer';
import {
  ChimeraFacingDirection,
  ChimeraShaderOverlay,
  clearDecodedPartSpriteCache,
} from './localFusionRenderer';

export type ForgeScreenMode = 'forge' | 'pull';

export interface KreaturenSchmiedeModalProps {
  initialMode?: ForgeScreenMode;
  initialOpenGear?: boolean;
  archiveState: FullArchiveState;
  muted?: boolean;
  onArchiveStateChange: (nextState: FullArchiveState) => void;
  onAwakenCreature: (specimen: CreatureSpecimen) => void;
  onOpenBestiary?: (targetUid?: string) => void;
  onOpenDevInspector?: () => void;
  onClose: () => void;
}

export function KreaturenSchmiedeModal({
  initialMode = 'forge',
  initialOpenGear = false,
  archiveState,
  muted = false,
  onArchiveStateChange,
  onAwakenCreature,
  onOpenBestiary,
  onOpenDevInspector,
  onClose,
}: KreaturenSchmiedeModalProps) {
  const stopAutoForgeRef = useRef<boolean>(false);
  const latestArchiveRef = useRef<FullArchiveState>(archiveState);

  const [mode, setMode] = useState<ForgeScreenMode>(initialMode);
  const [activeZone, setActiveZone] = useState<BodyZoneId>('head');
  const [equipFlash, setEquipFlash] = useState<boolean>(false);
  const [canvasDrawTick, setCanvasDrawTick] = useState<number>(0);

  // Random-Mix & Sequential Auto-Schmiede state ("Bevorzuge noch unverbaute Teile" active by default!)
  const [preferUnusedParts, setPreferUnusedParts] = useState<boolean>(true);
  const [autoForgeRunning, setAutoForgeRunning] = useState<boolean>(false);
  const [autoForgeStopping, setAutoForgeStopping] = useState<boolean>(false);
  const [autoForgeElapsedMs, setAutoForgeElapsedMs] = useState<number>(0);
  const [autoForgeProgress, setAutoForgeProgress] = useState<{
    current: number;
    total: number;
    savedCount: number;
    creatureName: string;
    partsSummary: string;
  } | null>(null);

  // Pull & Wishlist state (100% local, 0 API calls)
  const [pulledCards, setPulledCards] = useState<PulledPartRevealCard[]>([]);
  const [pullAnimating, setPullAnimating] = useState<boolean>(false);
  const [isPullGenerating, setIsPullGenerating] = useState<boolean>(false);
  const [pullStatusText, setPullStatusText] = useState<string>(
    'Lade Körperteile aus lokalem 256-Teile-Archiv…'
  );
  const [pullElapsedMs, setPullElapsedMs] = useState<number>(0);

  const [wishlistOpen, setWishlistOpen] = useState<boolean>(false);
  const [wishlistZoneFilter, setWishlistZoneFilter] = useState<
    BodyZoneId | 'ALL'
  >('ALL');
  const [wishlistRaceFilter, setWishlistRaceFilter] = useState<RaceId | 'ALL'>(
    'ALL'
  );

  // Local 2D Canvas Chimera Awakening Fusion state
  const [isFusingAwakening, setIsFusingAwakening] = useState<boolean>(false);
  const [fusionElapsedMs, setFusionElapsedMs] = useState<number>(0);
  const [previewFacing, setPreviewFacing] =
    useState<ChimeraFacingDirection>('right');
  const [previewShader, setPreviewShader] =
    useState<ChimeraShaderOverlay>('none');

  // Gear Backup / Import / Fresh Start state
  const [gearOpen, setGearOpen] = useState<boolean>(initialOpenGear);
  const [gearBusyText, setGearBusyText] = useState<string | null>(null);
  const [quickIoBusy, setQuickIoBusy] = useState<boolean>(false);
  const [confirmFreshResetOpen, setConfirmFreshResetOpen] =
    useState<boolean>(false);

  // Technical Error Banner & Toast Banner
  const [technicalErrorBanner, setTechnicalErrorBanner] = useState<
    string | null
  >(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const scrolls = archiveState.gameSave.ashScrolls;
  const equipped = archiveState.equippedByZone;
  const ownedParts = archiveState.ownedParts;
  const wishlistSet = useMemo(
    () => new Set(archiveState.wishlistPartIds),
    [archiveState.wishlistPartIds]
  );

  useEffect(() => {
    latestArchiveRef.current = archiveState;
  }, [archiveState]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialOpenGear) {
      setGearOpen(true);
    }
  }, [initialOpenGear]);

  useEffect(() => {
    if (!isPullGenerating) {
      setPullElapsedMs(0);
      return;
    }
    const startedAt = Date.now();
    setPullElapsedMs(0);
    const id = window.setInterval(() => {
      setPullElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => window.clearInterval(id);
  }, [isPullGenerating]);

  useEffect(() => {
    if (!isFusingAwakening) {
      setFusionElapsedMs(0);
      return;
    }
    const startedAt = Date.now();
    setFusionElapsedMs(0);
    const id = window.setInterval(() => {
      setFusionElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => window.clearInterval(id);
  }, [isFusingAwakening]);

  useEffect(() => {
    if (!autoForgeRunning) {
      setAutoForgeElapsedMs(0);
      return;
    }
    const startedAt = Date.now();
    setAutoForgeElapsedMs(0);
    const id = window.setInterval(() => {
      setAutoForgeElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => window.clearInterval(id);
  }, [autoForgeRunning]);

  const showBanner = useCallback((msg: string, durationMs = 3200) => {
    setBannerMsg(msg);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMsg(null);
      bannerTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      stopAutoForgeRef.current = true;
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  const handleSelectCanvasZone = useCallback(
    (zone: BodyZoneId) => {
      playSfx('step', muted);
      setActiveZone(zone);
    },
    [muted]
  );

  // Equip a pulled part in the Schmiede (0ms instant local 2D Canvas update!)
  const handleEquipPulledPart = useCallback(
    (zone: BodyZoneId, partId: string) => {
      playSfx('swap', muted);
      const nextState: FullArchiveState = {
        ...archiveState,
        equippedByZone: {
          ...archiveState.equippedByZone,
          [zone]: partId,
        },
        updatedAt: Date.now(),
      };
      onArchiveStateChange(nextState);
      setEquipFlash(true);
      window.setTimeout(() => setEquipFlash(false), 200);
    },
    [archiveState, muted, onArchiveStateChange]
  );

  // EXCLUSIVELY show the player's genuinely pulled parts (`owned?.unlocked`) in the Schmiede selection bar!
  const pulledZoneCards = useMemo(() => {
    const out: Array<{
      partId: string;
      partName: string;
      archetypeName: string;
      race: RaceId;
      stars: 3 | 4 | 5;
      level: number;
      isAiGenerated: boolean;
      thumbUrl: string;
    }> = [];

    for (const def of BASE_PART_CATALOG) {
      if (def.zone !== activeZone) continue;
      const owned = ownedParts[def.partId];
      if (!owned?.unlocked) continue;
      const thumbUrl = getCachedPartImageUrl(def.partId);
      if (!thumbUrl) continue;
      out.push({
        partId: def.partId,
        partName: def.partName,
        archetypeName: def.archetypeName,
        race: def.race,
        stars: owned.stars,
        level: owned.level,
        isAiGenerated: owned.isAiGenerated,
        thumbUrl,
      });
    }

    return out.sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      if (b.level !== a.level) return b.level - a.level;
      return a.partName.localeCompare(b.partName);
    });
  }, [activeZone, canvasDrawTick, ownedParts]);

  const forgedPreview = useMemo(
    () => computeForgedPreviewFromEquippedParts(equipped, ownedParts),
    [equipped, ownedParts]
  );

  const isCurrentComboAlreadyCached = useMemo(() => {
    if (!forgedPreview) return false;
    return Boolean(getCachedChimeraImageUrl(forgedPreview.comboKey));
  }, [canvasDrawTick, forgedPreview]);

  const cacheStatus = useMemo(
    () => getCachedPartCount(),
    [archiveState.updatedAt, canvasDrawTick, pulledCards]
  );

  const allRacesProgress = useMemo(
    () => getAllRacesCacheProgress(),
    [archiveState.updatedAt, canvasDrawTick, gearOpen]
  );

  const knockoutStats = useMemo(
    () => getKnockoutPoolStats(ownedParts),
    [ownedParts]
  );

  const selectedFactionStats =
    knockoutStats.byRace[archiveState.selectedFactionRace];

  const unusedStats = useMemo(
    () => getUnusedOwnedPartsStats(ownedParts, archiveState.gameSave.roster),
    [archiveState.gameSave.roster, canvasDrawTick, ownedParts]
  );

  const ownedPartsByZone = useMemo(() => {
    const grouped: Record<BodyZoneId, BasePartDefinition[]> = {
      head: [],
      torso: [],
      arms: [],
      legs: [],
    };
    for (const def of BASE_PART_CATALOG) {
      if (!ownedParts[def.partId]?.unlocked) continue;
      if (!getCachedPartImageUrl(def.partId)) continue;
      grouped[def.zone].push(def);
    }
    return grouped;
  }, [canvasDrawTick, ownedParts]);

  const hasAllFourZonesOwned =
    ownedPartsByZone.head.length > 0 &&
    ownedPartsByZone.torso.length > 0 &&
    ownedPartsByZone.arms.length > 0 &&
    ownedPartsByZone.legs.length > 0;

  const totalOwnedPartTypes = useMemo(
    () =>
      Object.values(ownedParts).filter(
        (entry) =>
          entry.unlocked && Boolean(getCachedPartImageUrl(entry.partId))
      ).length,
    [canvasDrawTick, ownedParts]
  );

  // ==========================================================================
  // 🎲 ZUFALLS-MIX (0 API-CALLS) — EQUIPS 4 PULLED PARTS, PREFERS UNUSED PARTS
  // ==========================================================================
  const handleRandomMixZeroCalls = useCallback(() => {
    if (isPullGenerating || isFusingAwakening || autoForgeRunning) {
      return;
    }

    if (totalOwnedPartTypes === 0) {
      showBanner('Ziehe zuerst Körperteile unter „📜 TEILE ZIEHEN“!');
      setMode('pull');
      return;
    }

    // If one or more slots have 0 pulled parts yet, fill all available slots & highlight missing slot
    if (!hasAllFourZonesOwned) {
      const partialEquipped: Record<BodyZoneId, string | null> = {
        ...archiveState.equippedByZone,
      };
      for (const z of ALL_BODY_ZONES) {
        const list = ownedPartsByZone[z];
        if (list.length === 0) {
          partialEquipped[z] = null;
          continue;
        }
        const unusedList = preferUnusedParts
          ? list.filter((p) => unusedStats.unusedPartIds.has(p.partId))
          : [];
        const source = unusedList.length > 0 ? unusedList : list;
        partialEquipped[z] =
          source[Math.floor(Math.random() * source.length)].partId;
      }

      const missingZone =
        ALL_BODY_ZONES.find((z) => ownedPartsByZone[z].length === 0) ?? 'head';
      setActiveZone(missingZone);
      playSfx('swap', muted);
      onArchiveStateChange({
        ...archiveState,
        equippedByZone: partialEquipped,
        updatedAt: Date.now(),
      });
      setEquipFlash(true);
      window.setTimeout(() => setEquipFlash(false), 200);
      showBanner(
        `Zufalls-Mix angelegt — ziehe noch ein ${ZONE_SHORT_LABELS[missingZone]}-Teil für eine komplette Kreatur!`
      );
      return;
    }

    const currentComboKey =
      equipped.head && equipped.torso && equipped.arms && equipped.legs
        ? `${equipped.head}_${equipped.torso}_${equipped.arms}_${equipped.legs}`
        : null;

    const smartPlans = planSmartChimeraCombinations({
      ownedParts,
      roster: archiveState.gameSave.roster,
      count: 1,
      preferUnusedParts,
      excludeComboKeys: currentComboKey
        ? new Set([currentComboKey])
        : undefined,
    });

    let nextCombo: Record<BodyZoneId, string>;
    let allExistingExhausted = false;

    if (smartPlans.length > 0) {
      nextCombo = smartPlans[0];
    } else {
      allExistingExhausted = true;
      nextCombo = {
        head: ownedPartsByZone.head[
          Math.floor(Math.random() * ownedPartsByZone.head.length)
        ].partId,
        torso:
          ownedPartsByZone.torso[
            Math.floor(Math.random() * ownedPartsByZone.torso.length)
          ].partId,
        arms: ownedPartsByZone.arms[
          Math.floor(Math.random() * ownedPartsByZone.arms.length)
        ].partId,
        legs: ownedPartsByZone.legs[
          Math.floor(Math.random() * ownedPartsByZone.legs.length)
        ].partId,
      };
      for (let attempt = 0; attempt < 25; attempt++) {
        const candidate: Record<BodyZoneId, string> = {
          head: ownedPartsByZone.head[
            Math.floor(Math.random() * ownedPartsByZone.head.length)
          ].partId,
          torso:
            ownedPartsByZone.torso[
              Math.floor(Math.random() * ownedPartsByZone.torso.length)
            ].partId,
          arms: ownedPartsByZone.arms[
            Math.floor(Math.random() * ownedPartsByZone.arms.length)
          ].partId,
          legs: ownedPartsByZone.legs[
            Math.floor(Math.random() * ownedPartsByZone.legs.length)
          ].partId,
        };
        const ck = `${candidate.head}_${candidate.torso}_${candidate.arms}_${candidate.legs}`;
        if (ck !== currentComboKey) {
          nextCombo = candidate;
          break;
        }
      }
    }

    playSfx('swap', muted);
    onArchiveStateChange({
      ...archiveState,
      equippedByZone: nextCombo,
      updatedAt: Date.now(),
    });
    setEquipFlash(true);
    window.setTimeout(() => setEquipFlash(false), 200);

    if (allExistingExhausted) {
      showBanner(
        'Zufalls-Mix angelegt (0 Calls) — alle möglichen Kombis deiner Teile wurden bereits geschmiedet!'
      );
    } else {
      const newlyUsedUnusedCount = ALL_BODY_ZONES.filter((z) =>
        unusedStats.unusedPartIds.has(nextCombo[z])
      ).length;
      if (preferUnusedParts && newlyUsedUnusedCount > 0) {
        showBanner(
          `🎲 Zufalls-Mix bereit (0 Calls · ${newlyUsedUnusedCount} unverbaute ${
            newlyUsedUnusedCount === 1 ? 'Teil' : 'Teile'
          } gewählt)!`,
          2400
        );
      }
    }
  }, [
    archiveState,
    autoForgeRunning,
    equipped.arms,
    equipped.head,
    equipped.legs,
    equipped.torso,
    hasAllFourZonesOwned,
    isFusingAwakening,
    isPullGenerating,
    muted,
    onArchiveStateChange,
    ownedParts,
    ownedPartsByZone,
    preferUnusedParts,
    showBanner,
    totalOwnedPartTypes,
    unusedStats.unusedPartIds,
  ]);

  // ==========================================================================
  // ⚡ AUTO-SCHMIEDE (1×, 3×, 5× LOKALE 2D-CANVAS-FUSION · 0 API-CALLS!)
  // ==========================================================================
  const handleStartAutoForge = useCallback(
    async (targetCount: 1 | 3 | 5) => {
      if (
        isPullGenerating ||
        isFusingAwakening ||
        autoForgeRunning ||
        quickIoBusy
      ) {
        return;
      }

      if (!hasAllFourZonesOwned) {
        const missingZone =
          ALL_BODY_ZONES.find((z) => ownedPartsByZone[z].length === 0) ??
          'head';
        setActiveZone(missingZone);
        showBanner(
          `Für die Auto-Schmiede fehlt noch mindestens ein gezogenes ${ZONE_SHORT_LABELS[missingZone]}-Teil!`
        );
        return;
      }

      const startSnapshot = latestArchiveRef.current;
      const plannedCombos = planSmartChimeraCombinations({
        ownedParts: startSnapshot.ownedParts,
        roster: startSnapshot.gameSave.roster,
        count: targetCount,
        preferUnusedParts,
      });

      if (plannedCombos.length === 0) {
        showBanner(
          'Alle möglichen 4er-Kombinationen deiner aktuell gezogenen Teile existieren bereits unter „MEINE WESEN“ — ziehe weitere Teile!',
          4200
        );
        return;
      }

      stopAutoForgeRef.current = false;
      setAutoForgeStopping(false);
      setTechnicalErrorBanner(null);
      setAutoForgeRunning(true);
      playSfx('shrine', muted);

      let savedCount = 0;

      try {
        for (let i = 0; i < plannedCombos.length; i++) {
          if (stopAutoForgeRef.current) {
            break;
          }

          const combo = plannedCombos[i];
          const currentArchive = latestArchiveRef.current;
          const preview = computeForgedPreviewFromEquippedParts(
            combo,
            currentArchive.ownedParts
          );
          if (!preview) continue;

          const partsSummary = `${BASE_PARTS_BY_ID.get(combo.head)?.partName ?? 'Kopf'} · ${
            BASE_PARTS_BY_ID.get(combo.torso)?.partName ?? 'Rumpf'
          } · ${BASE_PARTS_BY_ID.get(combo.arms)?.partName ?? 'Arme'} · ${
            BASE_PARTS_BY_ID.get(combo.legs)?.partName ?? 'Beine'
          }`;

          const equippedPreviewState: FullArchiveState = {
            ...currentArchive,
            equippedByZone: combo,
            updatedAt: Date.now(),
          };
          latestArchiveRef.current = equippedPreviewState;
          onArchiveStateChange(equippedPreviewState);

          setAutoForgeProgress({
            current: i + 1,
            total: plannedCombos.length,
            savedCount,
            creatureName: preview.name,
            partsSummary,
          });

          const uid = `forged5_${Date.now()}_${i}_${Math.floor(
            Math.random() * 1000
          )}`;

          const fused = await fuseLocalChimera({
            specimenUid: uid,
            equipped: combo,
            partLevels: preview.partLevels,
            partStars: preview.partStars,
            creatureName: preview.name,
            synergyLabel: preview.synergyLabel,
            primaryRace: preview.primaryRace,
            hasHighSetBonus:
              preview.isPureblood ||
              preview.raceSetBonuses.some((s) => s.count >= 3),
            spd: preview.spd,
            critChance: preview.critChance,
            forceRegenerate: false,
          });

          const specimen = createForgedChimeraSpecimen({
            uid,
            pngDataUrl: fused.dataUrl,
            equipped: combo,
            preview,
            generatedAt: fused.generatedAt,
          });

          const freshBase = latestArchiveRef.current;
          const nextRoster = [specimen, ...freshBase.gameSave.roster];
          const nextTeam = [
            specimen.uid,
            ...freshBase.gameSave.teamUids.filter((id) => id !== specimen.uid),
          ].slice(0, 3);

          const persistedNextState: FullArchiveState = {
            ...freshBase,
            equippedByZone: combo,
            gameSave: {
              ...freshBase.gameSave,
              roster: nextRoster,
              teamUids: nextTeam,
              totalFusions: freshBase.gameSave.totalFusions + 1,
            },
            updatedAt: Date.now(),
          };

          await persistArchiveStateToIndexedDB(persistedNextState);
          latestArchiveRef.current = persistedNextState;
          onArchiveStateChange(persistedNextState);
          savedCount += 1;
          setCanvasDrawTick((t) => t + 1);
          playSfx('fusion', muted);

          setAutoForgeProgress({
            current: i + 1,
            total: plannedCombos.length,
            savedCount,
            creatureName: preview.name,
            partsSummary,
          });
        }

        if (stopAutoForgeRef.current) {
          showBanner(
            `Auto-Schmiede gestoppt: ${savedCount} neue ${
              savedCount === 1 ? 'Kreatur' : 'Kreaturen'
            } dauerhaft unter „MEINE WESEN“ gespeichert!`,
            4200
          );
        } else if (savedCount > 0) {
          const cappedNote =
            plannedCombos.length < targetCount
              ? ` (alle ${plannedCombos.length} möglichen neuen Kombis ausgeschöpft)`
              : '';
          showBanner(
            `⚡ Auto-Schmiede fertig: ${savedCount} neue ${
              savedCount === 1 ? 'Chimäre' : 'Chimären'
            } lokal (0 API-Calls) gespeichert${cappedNote}!`,
            4500
          );
        }
      } catch (err) {
        const exactTechErr = err instanceof Error ? err.message : String(err);
        const savedHint =
          savedCount > 0
            ? ` (${savedCount} zuvor fertiggestellte ${
                savedCount === 1 ? 'Kreatur wurde' : 'Kreaturen wurden'
              } bereits sicher unter „MEINE WESEN“ gespeichert.)`
            : '';
        setTechnicalErrorBanner(`${exactTechErr}${savedHint}`);
      } finally {
        setAutoForgeRunning(false);
        setAutoForgeStopping(false);
        setAutoForgeProgress(null);
        setCanvasDrawTick((t) => t + 1);
      }
    },
    [
      autoForgeRunning,
      hasAllFourZonesOwned,
      isFusingAwakening,
      isPullGenerating,
      muted,
      onArchiveStateChange,
      ownedPartsByZone,
      preferUnusedParts,
      quickIoBusy,
      showBanner,
    ]
  );

  const handleStopAutoForge = useCallback(() => {
    stopAutoForgeRef.current = true;
    setAutoForgeStopping(true);
  }, []);

  // ==========================================================================
  // SCROLL PULLS: 1er, 4er, 10er & FRAKTIONS-ROLLEN (100% LOKAL · 0 API-CALLS)
  // ==========================================================================
  const handleExecutePull = useCallback(
    async (count: 1 | 4 | 10, factionRace?: RaceId | null) => {
      if (isPullGenerating || isFusingAwakening || autoForgeRunning) {
        return;
      }

      const currentKo = getKnockoutPoolStats(archiveState.ownedParts);
      let effectiveCost: number = count;
      if (!currentKo.all256Complete) {
        if (factionRace) {
          const rem = currentKo.byRace[factionRace].remaining;
          if (rem === 0) {
            showBanner(`${factionRace}: 32/32 Komplett!`);
            return;
          }
          effectiveCost = Math.min(count, rem);
        } else {
          effectiveCost = Math.min(count, currentKo.remainingGlobal);
        }
      }

      if (scrolls < effectiveCost) {
        showBanner(`Nicht genug Schriftrollen (${scrolls}/${effectiveCost})!`);
        return;
      }

      setTechnicalErrorBanner(null);
      setIsPullGenerating(true);
      setPullStatusText('Ziehe aus lokalem 256-Teile-Archiv (0 API-Calls)…');
      playSfx('shrine', muted);

      try {
        const result = await executeLocalScrollPull({
          count,
          factionRace,
          currentState: archiveState,
          onStatusUpdate: (txt) => setPullStatusText(txt),
        });

        onArchiveStateChange(result.nextState);
        setPulledCards(result.cards);
        setCanvasDrawTick((t) => t + 1);
        setPullAnimating(true);

        const hasFiveStar = result.cards.some((c) => c.stars === 5);
        playSfx(hasFiveStar ? 'fusion' : 'capture', muted);

        showBanner(
          'Sofort aus lokalem 256-Teile-Archiv gezogen (0 API-Calls · Knockout aktiv)!'
        );

        window.setTimeout(() => setPullAnimating(false), 220);
      } catch (err) {
        const exactTechErr = err instanceof Error ? err.message : String(err);
        setTechnicalErrorBanner(exactTechErr);
      } finally {
        setIsPullGenerating(false);
      }
    },
    [
      archiveState,
      autoForgeRunning,
      isFusingAwakening,
      isPullGenerating,
      muted,
      onArchiveStateChange,
      scrolls,
      showBanner,
    ]
  );

  const handleToggleWishlistPart = useCallback(
    (partId: string) => {
      playSfx('step', muted);
      const exists = wishlistSet.has(partId);
      const nextWishlist = exists
        ? archiveState.wishlistPartIds.filter((id) => id !== partId)
        : [...archiveState.wishlistPartIds, partId];

      onArchiveStateChange({
        ...archiveState,
        wishlistPartIds: nextWishlist,
        updatedAt: Date.now(),
      });
    },
    [archiveState, muted, onArchiveStateChange, wishlistSet]
  );

  const handleSelectFactionRace = useCallback(
    (race: RaceId) => {
      onArchiveStateChange({
        ...archiveState,
        selectedFactionRace: race,
        updatedAt: Date.now(),
      });
    },
    [archiveState, onArchiveStateChange]
  );

  // ==========================================================================
  // „KREATUR ERWECKEN“: SOFORTIGE LOKALE 2D-LAYER-FUSION (0 LIVE-API-CALLS!)
  // ==========================================================================
  const handleAwakenCreature = useCallback(async () => {
    if (isFusingAwakening || isPullGenerating) return;
    if (
      !forgedPreview ||
      !equipped.head ||
      !equipped.torso ||
      !equipped.arms ||
      !equipped.legs
    ) {
      const missingZone = ALL_BODY_ZONES.find((z) => !equipped[z]) ?? 'head';
      setActiveZone(missingZone);
      showBanner(
        `Ziehe und wähle zuerst ein Teil für ${ZONE_SHORT_LABELS[missingZone]}!`
      );
      return;
    }

    setTechnicalErrorBanner(null);
    setIsFusingAwakening(true);
    playSfx('shrine', muted);

    try {
      const validEquipped: Record<BodyZoneId, string> = {
        head: equipped.head,
        torso: equipped.torso,
        arms: equipped.arms,
        legs: equipped.legs,
      };
      const uid = `forged5_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      const fused = await fuseLocalChimera({
        specimenUid: uid,
        equipped: validEquipped,
        partLevels: forgedPreview.partLevels,
        partStars: forgedPreview.partStars,
        creatureName: forgedPreview.name,
        synergyLabel: forgedPreview.synergyLabel,
        primaryRace: forgedPreview.primaryRace,
        hasHighSetBonus:
          forgedPreview.isPureblood ||
          forgedPreview.raceSetBonuses.some((s) => s.count >= 3),
        spd: forgedPreview.spd,
        critChance: forgedPreview.critChance,
        forceRegenerate: false,
      });

      const specimen = createForgedChimeraSpecimen({
        uid,
        pngDataUrl: fused.dataUrl,
        equipped: validEquipped,
        preview: forgedPreview,
        generatedAt: fused.generatedAt,
      });

      onAwakenCreature(specimen);
    } catch (err) {
      const exactTechErr = err instanceof Error ? err.message : String(err);
      setTechnicalErrorBanner(exactTechErr);
    } finally {
      setIsFusingAwakening(false);
    }
  }, [
    equipped,
    forgedPreview,
    isFusingAwakening,
    isPullGenerating,
    muted,
    onAwakenCreature,
    showBanner,
  ]);

  // ==========================================================================
  // 1-CLICK QUICK SAVE („💾 SPEICHERN“) & INSTANT RESTORE („📂 LADEN“)
  // ==========================================================================
  const handleExportBackupJson = useCallback(async () => {
    if (quickIoBusy) return;
    setQuickIoBusy(true);
    setGearBusyText(
      'Speichere in IndexedDB & exportiere chimera-spielstand.json…'
    );
    setTechnicalErrorBanner(null);
    try {
      const stats = await exportFullArchiveAsJsonDownload(archiveState);
      playSfx('capture', muted);
      const extraCacheHint =
        stats.partCount > stats.unlockedPartCount
          ? ` (+${stats.partCount - stats.unlockedPartCount} Archiv-Bilder)`
          : '';
      showBanner(
        `Gesichert: ${stats.unlockedPartCount} Teile${extraCacheHint} & ${stats.fusionCount} Fusionen gespeichert!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setTechnicalErrorBanner(`Speichern fehlgeschlagen: ${msg}`);
    } finally {
      setQuickIoBusy(false);
      setGearBusyText(null);
    }
  }, [archiveState, muted, quickIoBusy, showBanner]);

  const handleImportBackupJson = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || quickIoBusy) return;

      setQuickIoBusy(true);
      setGearBusyText(
        'Starte FileReader für Savegame-JSON & speichere in IndexedDB…'
      );
      setTechnicalErrorBanner(null);
      try {
        const {
          restoredState,
          unlockedPartCount,
          partCount,
          creatureCount,
        } = await importFullArchiveFromJsonFile(file, (status) => {
          setGearBusyText(status);
        });
        clearDecodedPartSpriteCache();
        setPulledCards([]);
        onArchiveStateChange(restoredState);
        setCanvasDrawTick((t) => t + 1);
        setGearOpen(false);
        playSfx('fusion', muted);
        showBanner(
          `Geladen: ${unlockedPartCount} Teile (${partCount} Bilder bereit) & ${creatureCount} Fusionen!`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setTechnicalErrorBanner(`Laden fehlgeschlagen: ${msg}`);
      } finally {
        setQuickIoBusy(false);
        setGearBusyText(null);
      }
    },
    [muted, onArchiveStateChange, quickIoBusy, showBanner]
  );

  const handleExecuteFreshReset = useCallback(async () => {
    setGearBusyText(
      'Lösche alte Spielstände & starte frisch mit 15 Schriftrollen…'
    );
    setTechnicalErrorBanner(null);
    try {
      const freshState = await performFreshSchmiedeReset(false);
      clearDecodedPartSpriteCache();
      setPulledCards([]);
      setConfirmFreshResetOpen(false);
      setGearOpen(false);
      onArchiveStateChange(freshState);
      setCanvasDrawTick((t) => t + 1);
      setMode('pull');
      playSfx('shrine', muted);
      showBanner(
        'Frischer Schmiede-Start aktiv: 15 Schriftrollen bereit zum Ziehen!'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setTechnicalErrorBanner(`Reset fehlgeschlagen: ${msg}`);
    } finally {
      setGearBusyText(null);
    }
  }, [muted, onArchiveStateChange, showBanner]);

  const filteredWishlistCatalog = useMemo(
    () =>
      BASE_PART_CATALOG.filter((part) => {
        if (wishlistZoneFilter !== 'ALL' && part.zone !== wishlistZoneFilter) {
          return false;
        }
        if (wishlistRaceFilter !== 'ALL' && part.race !== wishlistRaceFilter) {
          return false;
        }
        return true;
      }),
    [wishlistRaceFilter, wishlistZoneFilter]
  );

  const isBusyBlocking =
    isPullGenerating ||
    isFusingAwakening ||
    autoForgeRunning ||
    quickIoBusy;

  const globalCost1 = knockoutStats.all256Complete
    ? 1
    : Math.min(1, Math.max(1, knockoutStats.remainingGlobal));
  const globalCost4 = knockoutStats.all256Complete
    ? 4
    : Math.min(4, Math.max(1, knockoutStats.remainingGlobal));
  const globalCost10 = knockoutStats.all256Complete
    ? 10
    : Math.min(10, Math.max(1, knockoutStats.remainingGlobal));

  const factionCost1 = knockoutStats.all256Complete
    ? 1
    : Math.min(1, Math.max(1, selectedFactionStats.remaining));
  const factionCost4 = knockoutStats.all256Complete
    ? 4
    : Math.min(4, Math.max(1, selectedFactionStats.remaining));
  const factionCost10 = knockoutStats.all256Complete
    ? 10
    : Math.min(10, Math.max(1, selectedFactionStats.remaining));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kreaturen-Schmiede"
      className="fixed inset-0 z-[9900] flex h-[100dvh] w-[100vw] flex-col justify-between overflow-hidden bg-[#0a0f13] text-[#efe3c8] select-none"
    >
      {/* Ornate Double-Hairline Antique-Gold RPG Outer Border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 z-30 border border-[#9e814d]/65 sm:inset-2.5"
      >
        <div className="absolute inset-[3px] border border-[#c8a86b]/25" />
      </div>

      {/* ==================================================================== */}
      {/* TOP BAR: BACK, TITLE, QUICK [💾 SPEICHERN] [📂 LADEN] & `⚙️` MENU    */}
      {/* ==================================================================== */}
      <header className="relative z-20 flex shrink-0 flex-col items-center px-2.5 pt-2 pb-1 sm:px-3">
        <div className="flex w-full max-w-xl items-center justify-between gap-1 sm:gap-1.5">
          <button
            type="button"
            disabled={isPullGenerating || isFusingAwakening || autoForgeRunning}
            onClick={onClose}
            aria-label="Zurück zur Karte"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#8c7143]/80 bg-[#12181d]/90 text-[#e6cf9e] active:scale-95 disabled:opacity-45 sm:min-h-[40px] sm:min-w-[40px]"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <div className="relative flex min-w-0 flex-1 items-center justify-center border-y border-[#a68750]/75 bg-gradient-to-r from-transparent via-[#161d22] to-transparent px-1 py-1 sm:px-1.5 sm:py-1.5">
            <h1 className="truncate font-display text-[10.5px] font-bold tracking-[0.04em] text-[#ebd096] sm:text-base sm:tracking-[0.12em]">
              ASHFALL · THE SANCTUM
            </h1>
          </div>

          {/* Quick Header Buttons: compact icon buttons on 390px mobile, full text on sm+ */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={isBusyBlocking}
              onClick={() => {
                void handleExportBackupJson();
              }}
              aria-label="Spielstand speichern"
              title="1-Klick-Komplettsicherung in IndexedDB & chimera-spielstand.json herunterladen"
              className="flex h-8 w-8 items-center justify-center gap-1 border border-[#e5c278] bg-gradient-to-b from-[#4c3715] to-[#241908] px-1 font-display text-[10.5px] font-bold tracking-wide text-[#fff3cf] shadow hover:brightness-110 active:scale-95 disabled:opacity-45 whitespace-nowrap sm:min-h-[40px] sm:w-auto sm:px-2"
            >
              <span>💾</span>
              <span className="hidden sm:inline">SPEICHERN</span>
            </button>

            <label
              aria-label="Spielstand laden"
              title="Große Savegame-JSON über FileReader direkt in IndexedDB laden"
              className={`flex h-8 w-8 cursor-pointer items-center justify-center gap-1 border border-[#c9a96e] bg-gradient-to-b from-[#2b2110] to-[#171209] px-1 font-display text-[10.5px] font-bold tracking-wide text-[#fde68a] shadow hover:border-[#fbbf24] hover:brightness-110 active:scale-95 whitespace-nowrap sm:min-h-[40px] sm:w-auto sm:px-2 ${
                isBusyBlocking ? 'pointer-events-none opacity-45' : ''
              }`}
            >
              <span>📂</span>
              <span className="hidden sm:inline">LADEN</span>
              <input
                type="file"
                accept=".json,application/json"
                disabled={isBusyBlocking}
                onChange={(e) => {
                  void handleImportBackupJson(e);
                }}
                className="sr-only"
              />
            </label>

            {onOpenDevInspector && (
              <button
                type="button"
                disabled={isBusyBlocking}
                onClick={() => {
                  playSfx('step', muted);
                  onOpenDevInspector();
                }}
                aria-label="DEV Teile prüfen"
                title="DEV: Geladene Teile auf Schachbrett prüfen"
                className="flex h-8 items-center justify-center border border-[#6ee7b7]/80 bg-[#0f2920] px-1.5 font-mono text-[9px] font-bold text-[#a7f3d0] shadow hover:border-[#34d399] hover:brightness-110 active:scale-95 disabled:opacity-45 whitespace-nowrap sm:min-h-[40px] sm:px-2 sm:text-[9.5px]"
              >
                <span className="sm:hidden">DEV</span>
                <span className="hidden sm:inline">
                  DEV: Geladene Teile prüfen
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={isPullGenerating || isFusingAwakening || autoForgeRunning}
              onClick={() => {
                setConfirmFreshResetOpen(false);
                setGearOpen(true);
              }}
              aria-label="Archiv, Teile-Status und Einstellungen"
              title="Lokales Teile-Archiv, Backup & Frischer Sanctum-Start"
              className="flex h-8 w-8 items-center justify-center border border-[#7d643d]/75 bg-[#12181d]/90 text-[#cbb489] transition-colors hover:border-[#ebd096] hover:text-[#ebd096] active:scale-95 disabled:opacity-45 sm:min-h-[40px] sm:min-w-[40px]"
            >
              <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        {/* Two Clean Mode Switch Tabs: [ 📜 TEILE ZIEHEN ] & [ 🔥 ALTAR ] */}
        <div className="mt-1.5 grid w-full max-w-sm grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isPullGenerating || isFusingAwakening || autoForgeRunning}
            onClick={() => {
              playSfx('swap', muted);
              setMode('pull');
            }}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 border px-2.5 font-display text-xs font-bold tracking-wide transition-colors whitespace-nowrap active:scale-[0.98] ${
              mode === 'pull'
                ? 'border-[#fbbf24] bg-gradient-to-b from-[#493616] to-[#241909] text-[#fff3cf] shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                : 'border-[#6b5635] bg-[#11171b] text-[#b9a47e] hover:text-[#efe3c8]'
            }`}
          >
            <span>📜 TEILE ZIEHEN</span>
          </button>

          <button
            type="button"
            data-testid="sanctum-altar-tab"
            disabled={isPullGenerating || isFusingAwakening || autoForgeRunning}
            onClick={() => {
              playSfx('swap', muted);
              setMode('forge');
            }}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 border px-2.5 font-display text-xs font-bold tracking-wide transition-colors whitespace-nowrap active:scale-[0.98] ${
              mode === 'forge'
                ? 'border-[#fbbf24] bg-gradient-to-b from-[#493616] to-[#241909] text-[#fff3cf] shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                : 'border-[#6b5635] bg-[#11171b] text-[#b9a47e] hover:text-[#efe3c8]'
            }`}
          >
            <span>
              🔥 ALTAR ({knockoutStats.totalUnlockedGlobal}/
              {knockoutStats.totalCatalogGlobal})
            </span>
          </button>
        </div>
      </header>

      {/* Prominent Dismissible Error Banner */}
      {technicalErrorBanner && (
        <div
          role="alert"
          className="fixed inset-x-3 top-24 z-[70] mx-auto max-w-lg border-2 border-[#ef4444] bg-[#1f0b0d]/96 p-3 text-[#fee2e2] shadow-[0_8px_28px_rgba(0,0,0,0.88)] select-text sm:inset-x-6"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-xs font-bold tracking-wide text-[#fca5a5]">
              Schmiede-Hinweis
            </p>
            <button
              type="button"
              onClick={() => setTechnicalErrorBanner(null)}
              aria-label="Fehlermeldung schließen"
              className="flex h-6 w-6 shrink-0 items-center justify-center border border-[#ef4444]/60 bg-[#2d1013] text-[#fecaca] hover:bg-[#45171b]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 max-h-36 overflow-y-auto break-words font-mono text-[11px] leading-snug text-[#fef2f2]">
            {technicalErrorBanner}
          </p>
        </div>
      )}

      {/* Floating Feedback Banner */}
      {bannerMsg && !technicalErrorBanner && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-6 top-24 z-[65] flex justify-center"
        >
          <div className="border border-[#c9a96e] bg-[#13191e]/95 px-3.5 py-1.5 text-center text-xs font-semibold text-[#fde68a] shadow-xl">
            {bannerMsg}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 1: 📜 TEILE ZIEHEN (ALL 256 PARTS ACROSS ALL 8 RACES)           */}
      {/* ==================================================================== */}
      {mode === 'pull' ? (
        <div className="pb-safe relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col justify-between px-3.5 pt-0.5 pb-2.5">
          {/* Top Controls: Scrolls + 256-Part Cache-Status + Wishlist + Standard & Faction Pulls */}
          <div className="shrink-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 border border-[#6b5635]/60 bg-[#11171c]/90 px-2.5 py-1">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums text-[#fde68a]">
                <ScrollText className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                <span>{scrolls} Schriftrollen</span>
              </div>

              <button
                type="button"
                onClick={() => setWishlistOpen(true)}
                className="flex min-h-[28px] items-center gap-1 border border-[#d4af63]/80 bg-[#22190b] px-2 py-0.5 font-display text-[10.5px] font-bold text-[#fde68a] hover:brightness-110 active:scale-95"
              >
                <Star className="h-3 w-3 fill-[#fbbf24] text-[#fbbf24]" />
                <span>
                  Wunschliste ({archiveState.wishlistPartIds.length})
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-1 font-mono text-[10px] font-semibold tabular-nums text-[#cbb78f]">
              <span
                className={
                  knockoutStats.all256Complete
                    ? 'font-bold text-[#fde047]'
                    : 'text-[#6ee7b7]'
                }
              >
                {knockoutStats.all256Complete
                  ? '★ 256/256 Komplett · +1/+2 Upgrade-Pool aktiv'
                  : `Knockout-Pool: ${knockoutStats.totalUnlockedGlobal}/256 gezogen (100 % neu · 0 Duplikate)`}
              </span>
              <span>
                Cache: {cacheStatus.cachedCount}/{cacheStatus.totalCatalogCount}
              </span>
            </div>

            {/* Standard-Rollen (All 256 Parts across all 8 Races): 1er-Zug, 4er-Zug, 10er-Zug */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={scrolls < globalCost1 || isBusyBlocking}
                onClick={() => {
                  void handleExecutePull(1, null);
                }}
                className="flex min-h-[42px] flex-col items-center justify-center border border-[#d4af63] bg-gradient-to-b from-[#6e4f1f] via-[#4a3312] to-[#2c1d09] px-1.5 py-1 font-display text-[11px] font-bold tracking-wide text-[#fff4d4] shadow active:scale-[0.98] disabled:opacity-40"
              >
                <span>1er-Zug</span>
                <span className="font-mono text-[9.5px] text-[#fde68a]">
                  {globalCost1} Rolle ·{' '}
                  {knockoutStats.all256Complete ? '+Upgrade' : '100 % Neu'}
                </span>
              </button>

              <button
                type="button"
                disabled={scrolls < globalCost4 || isBusyBlocking}
                onClick={() => {
                  void handleExecutePull(4, null);
                }}
                className="flex min-h-[42px] flex-col items-center justify-center border border-[#e5c278] bg-gradient-to-b from-[#825e24] via-[#593e15] to-[#342209] px-1.5 py-1 font-display text-[11px] font-bold tracking-wide text-[#fff7de] shadow active:scale-[0.98] disabled:opacity-40"
              >
                <span>4er-Zug</span>
                <span className="font-mono text-[9.5px] text-[#fde68a]">
                  {globalCost4}{' '}
                  {globalCost4 === 1 ? 'Rolle' : 'Rollen'} ·{' '}
                  {knockoutStats.all256Complete ? '+Upgrade' : '100 % Neu'}
                </span>
              </button>

              <button
                type="button"
                disabled={scrolls < globalCost10 || isBusyBlocking}
                onClick={() => {
                  void handleExecutePull(10, null);
                }}
                className="flex min-h-[42px] flex-col items-center justify-center border-2 border-[#f3cf7a] bg-gradient-to-b from-[#9c722c] via-[#6b4b18] to-[#3d290b] px-1.5 py-1 font-display text-[11px] font-bold tracking-wide text-[#fff9e6] shadow-[0_0_14px_rgba(251,191,36,0.3)] active:scale-[0.98] disabled:opacity-40"
              >
                <span>10er-Zug</span>
                <span className="font-mono text-[9.5px] text-[#fde68a]">
                  {globalCost10}{' '}
                  {globalCost10 === 1 ? 'Rolle' : 'Rollen'} · 4★+
                </span>
              </button>
            </div>

            {/* Fraktions-Rollen: All 8 Races individually selectable + "32/32 Komplett" Knockout display */}
            <div className="flex items-center gap-1.5 border border-[#6b5635]/75 bg-[#11171c]/95 p-1.5">
              <select
                aria-label="Fraktion für Fraktions-Rollen wählen"
                value={archiveState.selectedFactionRace}
                disabled={isBusyBlocking}
                onChange={(e) =>
                  handleSelectFactionRace(e.target.value as RaceId)
                }
                className="min-h-[34px] min-w-0 flex-1 border border-[#7d643d] bg-[#0c1115] px-2 font-display text-[11px] font-bold text-[#fde68a] outline-none focus:border-[#fbbf24]"
              >
                {ALL_RACES.map((r) => {
                  const rStat = knockoutStats.byRace[r];
                  return (
                    <option key={r} value={r}>
                      {r} —{' '}
                      {rStat.isComplete
                        ? '32/32 Komplett'
                        : `${rStat.unlocked}/32 (${rStat.remaining} offen)`}
                    </option>
                  );
                })}
              </select>

              {selectedFactionStats.isComplete &&
              !knockoutStats.all256Complete ? (
                <div className="flex min-h-[34px] shrink-0 items-center justify-center border border-[#34d399]/80 bg-[#11261f] px-3 font-display text-[10.5px] font-bold tracking-wide text-[#6ee7b7] whitespace-nowrap">
                  32/32 Komplett ✓
                </div>
              ) : (
                <>
                  {selectedFactionStats.isComplete && (
                    <span className="hidden shrink-0 border border-[#34d399]/70 bg-[#11261f] px-1.5 py-1 font-mono text-[9.5px] font-bold text-[#6ee7b7] whitespace-nowrap sm:inline-block">
                      32/32 Komplett
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={scrolls < factionCost1 || isBusyBlocking}
                    onClick={() => {
                      void handleExecutePull(
                        1,
                        archiveState.selectedFactionRace
                      );
                    }}
                    className="min-h-[34px] shrink-0 border border-[#c9a96e] bg-[#2a1f0d] px-2 font-display text-[10.5px] font-bold text-[#fde68a] hover:brightness-110 active:scale-95 disabled:opacity-40 whitespace-nowrap"
                  >
                    1× ({factionCost1})
                  </button>

                  <button
                    type="button"
                    disabled={scrolls < factionCost4 || isBusyBlocking}
                    onClick={() => {
                      void handleExecutePull(
                        4,
                        archiveState.selectedFactionRace
                      );
                    }}
                    className="min-h-[34px] shrink-0 border border-[#e5c278] bg-[#36270f] px-2 font-display text-[10.5px] font-bold text-[#fff3cf] hover:brightness-110 active:scale-95 disabled:opacity-40 whitespace-nowrap"
                  >
                    4× ({factionCost4})
                  </button>

                  <button
                    type="button"
                    disabled={scrolls < factionCost10 || isBusyBlocking}
                    onClick={() => {
                      void handleExecutePull(
                        10,
                        archiveState.selectedFactionRace
                      );
                    }}
                    className="min-h-[34px] shrink-0 border border-[#f3cf7a] bg-[#493412] px-2 font-display text-[10.5px] font-bold text-[#fff9e6] hover:brightness-110 active:scale-95 disabled:opacity-40 whitespace-nowrap"
                  >
                    10× ({factionCost10})
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Center Pulled Part Reveal Grid (1 Card, 2x2 Grid for 4er, or 5x2 Grid for 10er) */}
          <div className="my-1.5 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            {pulledCards.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 text-center">
                <Sparkles className="h-8 w-8 text-[#c9a96e]/75" />
                <p className="mt-2 font-display text-sm font-bold text-[#d8c196]">
                  {knockoutStats.all256Complete
                    ? 'Alle 256/256 Basis-Teile komplett — +1/+2 Upgrade-Züge aktiv!'
                    : `Knockout-Pool aktiv (${knockoutStats.totalUnlockedGlobal}/256 gezogen · 0 % Duplikate)`}
                </p>
                <p className="mt-1 max-w-sm text-[11px] leading-snug text-[#a8946e]">
                  {knockoutStats.all256Complete
                    ? 'Du besitzt alle 256 Körperteile aller 8 Rassen! Weitere Züge liefern jetzt gezielt Duplikate für +1/+2-Stufen und Sterne-Aufstiege.'
                    : 'Jedes gezogene Teil wird sofort aus dem Pool entfernt: Bis 256/256 (bzw. 32/32 pro Fraktion) liefert jeder Zug garantiert zu 100 % ein noch fehlendes, neues Körperteil!'}
                </p>
              </div>
            ) : pulledCards.length === 1 ? (
              <div
                className={`flex items-center justify-center transition-transform duration-200 ${
                  pullAnimating
                    ? 'scale-95 opacity-80'
                    : 'scale-100 opacity-100'
                }`}
              >
                <PulledConceptArtCard card={pulledCards[0]} variant="single" />
              </div>
            ) : pulledCards.length <= 4 ? (
              <div
                className={`grid w-full max-w-xs grid-cols-2 gap-2 transition-opacity duration-200 ${
                  pullAnimating ? 'opacity-70' : 'opacity-100'
                }`}
              >
                {pulledCards.map((card) => (
                  <PulledConceptArtCard
                    key={`${card.partId}_${card.pullIndex}`}
                    card={card}
                    variant="quad"
                  />
                ))}
              </div>
            ) : (
              <div
                className={`grid w-full max-w-lg grid-cols-5 gap-1.5 transition-opacity duration-200 ${
                  pullAnimating ? 'opacity-70' : 'opacity-100'
                }`}
              >
                {pulledCards.map((card) => (
                  <PulledConceptArtCard
                    key={`${card.partId}_${card.pullIndex}`}
                    card={card}
                    variant="ten"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Bottom Golden CTA: WEITER ZUR SCHMIEDE */}
          <div className="flex shrink-0 justify-center">
            <button
              type="button"
              disabled={isPullGenerating}
              onClick={() => {
                playSfx('swap', muted);
                setMode('forge');
              }}
              className="flex min-h-[46px] w-full max-w-sm items-center justify-center border-2 border-[#e5c278] bg-gradient-to-b from-[#be9347] via-[#8f6726] to-[#593c11] px-6 font-display text-sm font-bold tracking-[0.12em] text-[#171005] shadow-[0_6px_20px_rgba(0,0,0,0.75)] whitespace-nowrap active:scale-[0.98] disabled:opacity-45"
            >
              WEITER ZUR SCHMIEDE
            </button>
          </div>
        </div>
      ) : (
        /* ================================================================== */
        /* MODE 2: ⚒️ SCHMIEDE — CLEAN VERTICAL MOBILE LAYOUT (ZERO OVERLAP!) */
        /* a) Freistehendes Status-Badge                                      */
        /* b) Große Live-Vorschau-Bühne (>=264px) + Set-Bonus & Stats         */
        /* c) 4-Spalten-Grid (KOPF, RUMPF, ARME, BEINE) mit Thumbnails        */
        /* d) Gezogene Teile-Leiste + KREATUR ERWECKEN + Zufalls-/Auto-Tools  */
        /* ================================================================== */
        <div
          data-testid="forge-scroll-container"
          className="pb-safe relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col gap-2.5 overflow-y-auto px-3 pt-1 pb-4"
        >
          {/* (a) FREISTEHENDES STATUS-BADGE OBEN (KEINE ÜBERLAPPUNG!) */}
          <div
            data-testid="forge-status-badge"
            className="flex shrink-0 flex-wrap items-center justify-center gap-1.5"
          >
            <span className="inline-flex items-center gap-1.5 border border-[#6ee7b7]/75 bg-[#0f261f] px-2.5 py-1 font-mono text-[10px] font-bold tracking-wide text-[#6ee7b7] shadow-sm">
              <Sparkles className="h-3 w-3 shrink-0 text-[#34d399]" />
              <span>ALTAR · 5-EBENEN 3/4-RIG · 0 API-CALLS</span>
            </span>
          </div>

          {/* (b) GROSSE, FREIE LIVE-VORSCHAU-BÜHNE (MIND. 264px HOCH!) + SET-BONUS */}
          <section
            data-testid="forge-preview-stage"
            aria-label="Live-Vorschau der zusammengesetzten Chimäre am Altar"
            className="flex shrink-0 flex-col items-center gap-2"
          >
            <div className="relative h-[272px] w-[272px] max-w-full shrink-0 overflow-hidden bg-[#07080c] shadow-[0_10px_28px_rgba(0,0,0,0.88)] sm:h-[304px] sm:w-[304px]">
              <ChimeraRenderer
                partIds={equipped}
                preferredUrls={{
                  head: equipped.head ? getCachedPartImageUrl(equipped.head) : null,
                  torso: equipped.torso ? getCachedPartImageUrl(equipped.torso) : null,
                  arms: equipped.arms ? getCachedPartImageUrl(equipped.arms) : null,
                  legs: equipped.legs ? getCachedPartImageUrl(equipped.legs) : null,
                }}
                activeZone={activeZone}
                accentRace={forgedPreview?.primaryRace}
                hasHighSetBonus={Boolean(
                  forgedPreview?.isPureblood ||
                    forgedPreview?.raceSetBonuses.some((s) => s.count >= 3)
                )}
                includeBackdrop
                includeFrame
                animated
                facing={previewFacing}
                shaderOverlay={previewShader}
                onSelectZone={handleSelectCanvasZone}
                className={`h-full w-full cursor-pointer object-contain transition-transform duration-200 ${
                  equipFlash ? 'scale-[1.02] brightness-110' : 'scale-100'
                }`}
              />

              {/* Compact 1-tap 3/4 Mirror & Shader Filter Test Controls (top corners inside Altar frame) */}
              <button
                type="button"
                data-testid="altar-toggle-facing"
                onClick={() =>
                  setPreviewFacing((f) => (f === 'right' ? 'left' : 'right'))
                }
                title="3/4-Blickrichtung testen: Spieler (rechts) vs. Gegner scaleX(-1) (links)"
                className="absolute top-2 left-2 z-20 border border-[#c9a96e]/70 bg-[#120e0a]/88 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#fde68a] hover:border-[#fbbf24]"
              >
                {previewFacing === 'right' ? '3/4 →' : '← GEGNER'}
              </button>

              <button
                type="button"
                data-testid="altar-toggle-shader"
                onClick={() => {
                  const order: ChimeraShaderOverlay[] = [
                    'none',
                    'rarity_5star',
                    'status_aegis',
                    'status_poison',
                    'status_burn',
                  ];
                  setPreviewShader(
                    (cur) => order[(order.indexOf(cur) + 1) % order.length]
                  );
                }}
                title="Code-Shader für Rarität & Kampfstatus testen (0 Extra-Sprites)"
                className="absolute top-2 right-2 z-20 border border-[#6ee7b7]/65 bg-[#0e1d19]/88 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#a7f3d0] hover:border-[#34d399]"
              >
                {previewShader === 'none'
                  ? 'FX: BASIS'
                  : previewShader === 'rarity_5star'
                    ? 'FX: 5★ GOLD'
                    : previewShader === 'status_aegis'
                      ? 'FX: AEGIS'
                      : previewShader === 'status_poison'
                        ? 'FX: GIFT'
                        : 'FX: GLUT'}
              </button>
            </div>

            {/* Set-Bonus & Live-Stats Block direkt unter der Bühne (sauber im Flow) */}
            <div
              data-testid="forge-set-bonus-bar"
              className="flex w-full flex-col items-center gap-1 border border-[#7d643d]/65 bg-[#11171c]/95 px-2.5 py-1.5 text-center"
            >
              {forgedPreview ? (
                <>
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <span className="font-display text-xs font-bold tracking-wide text-[#fff3cf]">
                      {forgedPreview.name}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#fbbf24]">
                      {'★'.repeat(forgedPreview.stars)}
                    </span>
                  </div>

                  {forgedPreview.isPureblood ? (
                    <span className="border border-[#fde047] bg-[#3a2809] px-2 py-0.5 font-display text-[9.5px] font-bold tracking-wide text-[#fef08a]">
                      ★ {forgedPreview.synergyLabel} ★
                    </span>
                  ) : forgedPreview.raceSetBonuses.length > 0 ? (
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      {forgedPreview.raceSetBonuses.map((setBonus) => (
                        <span
                          key={setBonus.race}
                          className="border border-[#fbbf24]/85 bg-[#2a1c08] px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#fde68a]"
                        >
                          {setBonus.summary}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="font-mono text-[9.5px] text-[#a8946e]">
                      {forgedPreview.synergyLabel}
                    </span>
                  )}

                  <p className="font-mono text-[10.5px] font-semibold tabular-nums text-[#cbb78f]">
                    {forgedPreview.hp} LP
                    {forgedPreview.totalBonusPct.hp > 0 && (
                      <span className="text-[#6ee7b7]">
                        {' '}
                        (+{forgedPreview.totalBonusPct.hp}%)
                      </span>
                    )}{' '}
                    · {forgedPreview.atk} ATK
                    {forgedPreview.totalBonusPct.atk > 0 && (
                      <span className="text-[#6ee7b7]">
                        {' '}
                        (+{forgedPreview.totalBonusPct.atk}%)
                      </span>
                    )}{' '}
                    · {forgedPreview.def} DEF
                    {forgedPreview.totalBonusPct.def > 0 && (
                      <span className="text-[#6ee7b7]">
                        {' '}
                        (+{forgedPreview.totalBonusPct.def}%)
                      </span>
                    )}{' '}
                    · {forgedPreview.spd} SPD
                    {forgedPreview.totalBonusPct.spd > 0 && (
                      <span className="text-[#6ee7b7]">
                        {' '}
                        (+{forgedPreview.totalBonusPct.spd}%)
                      </span>
                    )}{' '}
                    · {forgedPreview.critChance}% Krit
                  </p>
                </>
              ) : (
                <p className="font-mono text-[10.5px] text-[#a8946e]">
                  Wähle 4 gezogene Körperteile (Kopf, Rumpf, Arme &amp; Beine),
                  um eine Chimäre zu erwecken
                </p>
              )}
            </div>
          </section>

          {/* (c) 4 SLOT-BUTTONS ALS SAUBERES 4-SPALTEN-GRID (repeat(4, 1fr)) */}
          <div
            data-testid="forge-slot-grid"
            className="grid shrink-0 grid-cols-4 gap-1.5"
            style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}
          >
            {ALL_BODY_ZONES.map((zone) => {
              const partId = equipped[zone];
              const def = partId ? BASE_PARTS_BY_ID.get(partId) : undefined;
              const owned = partId ? ownedParts[partId] : undefined;
              const thumbUrl = partId ? getCachedPartImageUrl(partId) : null;
              const isSelected = activeZone === zone;
              const raceCode = def
                ? (RACE_FRAME_THEMES[def.race]?.shortCode ?? def.race)
                : null;

              return (
                <button
                  key={zone}
                  type="button"
                  data-testid={`forge-slot-${zone}`}
                  onClick={() => {
                    playSfx('step', muted);
                    setActiveZone(zone);
                  }}
                  className={`flex min-w-0 flex-col items-center gap-1 border p-1.5 transition-all active:scale-95 ${
                    isSelected
                      ? 'border-2 border-[#ffe08a] bg-gradient-to-b from-[#4a3615] to-[#231808] text-[#fff6d6] shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                      : 'border-[#7d643d]/80 bg-[#12181d]/95 text-[#cbb489] hover:border-[#c9a96e]'
                  }`}
                >
                  <span className="font-display text-[10px] font-bold tracking-[0.1em]">
                    {ZONE_SHORT_LABELS[zone]}
                  </span>

                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-[#9b7a45]/80 bg-[#120d09]">
                    <ConceptArtWastelandBackdrop emberIntensity="subtle" />
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={def?.partName ?? ZONE_SHORT_LABELS[zone]}
                        referrerPolicy="no-referrer"
                        className="relative z-10 h-full w-full object-contain p-0.5"
                      />
                    ) : (
                      <span className="relative z-10 font-mono text-[9px] text-[#9c804e]">
                        Leer
                      </span>
                    )}
                    {raceCode && (
                      <span className="pointer-events-none absolute top-0 left-0 z-20 bg-[#110c08]/90 px-1 font-mono text-[7px] font-bold text-[#e5c171]">
                        {raceCode}
                      </span>
                    )}
                  </div>

                  <span className="w-full truncate text-center font-mono text-[8.5px] leading-tight text-[#ebd096]">
                    {def ? def.archetypeName : 'Wählen…'}
                  </span>
                  {owned?.stars ? (
                    <span className="font-mono text-[8px] leading-none text-[#fbbf24]">
                      {'★'.repeat(owned.stars)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* (d) GEZOGENE TEILE-AUSWAHLLEISTE FÜR AKTIVEN SLOT */}
          <div className="shrink-0">
            <div className="mb-1 flex items-center justify-center gap-2">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#9e814d]/75 to-[#c9a96e]" />
              <span className="font-display text-[10.5px] font-bold tracking-widest text-[#ebd096]">
                GEZOGENE {ZONE_SHORT_LABELS[activeZone]}-TEILE (
                {pulledZoneCards.length})
              </span>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#9e814d]/75 to-[#c9a96e]" />
            </div>

            <div className="flex min-h-[96px] items-center justify-start gap-2.5 overflow-x-auto border-y border-[#8c7143]/55 bg-[#0e1318]/90 px-2.5 py-1.5">
              {pulledZoneCards.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('swap', muted);
                    setMode('pull');
                  }}
                  className="mx-auto flex min-h-[60px] items-center gap-2 border border-dashed border-[#c9a96e] bg-[#151d24] px-4 py-2 font-display text-xs font-bold text-[#fde68a] hover:border-[#fbbf24] active:scale-95"
                >
                  <ScrollText className="h-4 w-4 shrink-0 text-[#fbbf24]" />
                  <span>
                    Noch kein {ZONE_GERMAN_NAMES[activeZone]}-Teil gezogen —
                    Jetzt Schriftrollen ziehen
                  </span>
                </button>
              ) : (
                pulledZoneCards.map((card) => {
                  const isEquipped = equipped[activeZone] === card.partId;
                  const isUnused = unusedStats.unusedPartIds.has(card.partId);
                  const raceCode =
                    RACE_FRAME_THEMES[card.race]?.shortCode ?? card.race;
                  return (
                    <button
                      key={card.partId}
                      type="button"
                      onClick={() =>
                        handleEquipPulledPart(activeZone, card.partId)
                      }
                      title={`${card.partName} (${card.race} · ${card.stars}★${
                        card.level > 0 ? ` +${card.level}` : ''
                      }${isUnused ? ' · Noch unverbaut' : ''})`}
                      className={`relative flex h-[86px] w-[86px] shrink-0 flex-col justify-between overflow-hidden bg-[#120e0b] transition-transform active:scale-95 ${
                        isEquipped
                          ? 'ring-2 ring-[#ffd978] shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                          : isUnused
                            ? 'ring-1 ring-[#34d399]/75 hover:ring-[#6ee7b7]'
                            : ''
                      }`}
                    >
                      <ConceptArtWastelandBackdrop
                        emberIntensity={card.stars >= 5 ? 'high' : 'subtle'}
                      />
                      <img
                        src={card.thumbUrl}
                        alt={card.partName}
                        referrerPolicy="no-referrer"
                        className="pointer-events-none absolute inset-[3px] h-[calc(100%-6px)] w-[calc(100%-6px)] object-contain"
                      />

                      <div className="relative z-20 flex w-full items-center justify-between bg-gradient-to-b from-[#110c08]/95 via-[#110c08]/65 to-transparent px-1.5 pt-1 pb-1">
                        <span className="font-mono text-[7.5px] font-bold text-[#e5c171] drop-shadow">
                          {raceCode}
                        </span>
                        {card.level > 0 ? (
                          <span className="font-mono text-[8.5px] font-bold tabular-nums text-[#fde68a] drop-shadow">
                            +{card.level}
                          </span>
                        ) : isUnused ? (
                          <span className="bg-[#0d2b22]/90 px-1 font-mono text-[6.5px] font-bold text-[#6ee7b7]">
                            FREI
                          </span>
                        ) : null}
                      </div>

                      <div className="relative z-20 w-full border-t border-[#9b7a45]/75 bg-[#150f0a]/92 px-1 py-0.5 text-center">
                        <span className="block font-mono text-[8.5px] leading-none tracking-tight text-[#fbbf24]">
                          {'★'.repeat(card.stars)}
                        </span>
                        <span className="block truncate font-display text-[7px] font-bold leading-tight text-[#f5e6c8]">
                          {card.partName}
                        </span>
                      </div>

                      <ConceptArtBronzeFrameSvg
                        tone={
                          isEquipped || card.stars >= 5 ? 'gold' : 'bronze'
                        }
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* (e) MONUMENTALER KREATUR-ERWECKEN BUTTON */}
          <div className="flex shrink-0 flex-col items-center">
            <button
              type="button"
              data-testid="forge-awaken-btn"
              disabled={isBusyBlocking || !forgedPreview}
              onClick={() => {
                void handleAwakenCreature();
              }}
              className="relative flex min-h-[46px] w-full max-w-[348px] items-center justify-center border-2 border-[#f2d28b] bg-gradient-to-b from-[#d1a758] via-[#a37930] to-[#6e4c17] px-6 font-display text-sm font-bold tracking-[0.12em] text-[#1a1104] shadow-[0_6px_22px_rgba(0,0,0,0.8)] whitespace-nowrap transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-base"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[3px] border border-[#2b1d07]/45"
              />
              <span className="relative z-10">
                {isFusingAwakening
                  ? 'VERSCHMELZUNG LÄUFT…'
                  : 'KREATUR ERWECKEN'}
              </span>
            </button>
          </div>

          {/* (f) ZUFALLS-MIX & AUTO-SCHMIEDE WERKZEUGE */}
          <div className="shrink-0 space-y-1.5 border border-[#7d643d]/75 bg-[#10161b]/95 px-2.5 py-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <button
                type="button"
                disabled={isBusyBlocking || totalOwnedPartTypes === 0}
                onClick={handleRandomMixZeroCalls}
                title="Legt sofort 4 zufällige gezogene Körperteile in Kopf, Rumpf, Arme und Beine (0 API-Calls)"
                className="flex min-h-[32px] items-center justify-center gap-1 border border-[#e5c278] bg-gradient-to-b from-[#543c16] to-[#291c08] px-2.5 font-display text-[10.5px] font-bold tracking-wide text-[#fff3cf] shadow hover:brightness-110 active:scale-95 disabled:opacity-40 whitespace-nowrap"
              >
                <span>🎲 ZUFALLS-MIX (0 Calls)</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={preferUnusedParts}
                disabled={isBusyBlocking}
                onClick={() => {
                  playSfx('step', muted);
                  setPreferUnusedParts((prev) => !prev);
                }}
                title="Bevorzugt beim Zufalls-Mix und in der Auto-Schmiede gezogene Teile, die noch in keiner Kreatur unter MEINE WESEN verbaut wurden"
                className={`flex min-h-[32px] items-center gap-1.5 border px-2 py-0.5 text-left font-mono text-[10px] font-semibold transition-colors active:scale-[0.99] disabled:opacity-45 ${
                  preferUnusedParts
                    ? 'border-[#34d399]/75 bg-[#10261f] text-[#a7f3d0]'
                    : 'border-[#5e4c30] bg-[#141b21] text-[#b9a47e]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-3.5 w-6 shrink-0 items-center border transition-colors ${
                    preferUnusedParts
                      ? 'border-[#6ee7b7] bg-[#065f46]'
                      : 'border-[#7d643d] bg-[#0c1014]'
                  }`}
                >
                  <span
                    className={`inline-block h-2.5 w-2.5 bg-[#fff3cf] transition-transform ${
                      preferUnusedParts ? 'translate-x-2.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className="truncate">
                  Unverbaute Teile ({unusedStats.unusedCount})
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#6b5635]/45 pt-1.5">
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-1 font-display text-[10.5px] font-bold tracking-wide text-[#fbbf24] whitespace-nowrap">
                  <Zap className="h-3 w-3 shrink-0 fill-[#fbbf24] text-[#fbbf24]" />
                  <span>AUTO-SCHMIEDE</span>
                </span>

                {onOpenBestiary && archiveState.gameSave.roster.length > 0 && (
                  <button
                    type="button"
                    disabled={isBusyBlocking}
                    onClick={() => onOpenBestiary()}
                    title="Erweckte Kreaturen unter MEINE WESEN ansehen"
                    className="flex min-h-[26px] items-center gap-1 border border-[#7d643d]/80 bg-[#172027] px-2 font-mono text-[9.5px] font-bold text-[#ebd096] hover:border-[#fbbf24] disabled:opacity-40 whitespace-nowrap"
                  >
                    <BookOpen className="h-2.5 w-2.5 shrink-0 text-[#fbbf24]" />
                    <span>Wesen ({archiveState.gameSave.roster.length})</span>
                  </button>
                )}
              </div>

              {autoForgeRunning ? (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold tabular-nums text-[#fde68a]">
                    {autoForgeProgress
                      ? `${autoForgeProgress.current}/${autoForgeProgress.total} (${(
                          autoForgeElapsedMs / 1000
                        ).toFixed(1)}s)`
                      : 'Startet…'}
                  </span>
                  <button
                    type="button"
                    onClick={handleStopAutoForge}
                    disabled={autoForgeStopping}
                    className="flex min-h-[28px] items-center gap-1 border border-[#f87171] bg-[#451318] px-2 font-display text-[10px] font-bold text-[#fecaca] hover:bg-[#5c1920] active:scale-95 disabled:opacity-60 whitespace-nowrap"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    <span>{autoForgeStopping ? 'Stoppt…' : 'Stopp'}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1">
                  {([1, 3, 5] as const).map((batchCount) => (
                    <button
                      key={batchCount}
                      type="button"
                      disabled={isBusyBlocking || !hasAllFourZonesOwned}
                      onClick={() => {
                        void handleStartAutoForge(batchCount);
                      }}
                      title={`Stellt ${batchCount} neue, noch nicht existierende 4er-Kombination${
                        batchCount === 1 ? '' : 'en'
                      } zusammen, setzt sie sofort lokal im 2D-Renderer zusammen (0 API-Calls) und speichert jede unter MEINE WESEN`}
                      className="min-h-[28px] border border-[#d4af63] bg-gradient-to-b from-[#493412] to-[#241908] px-2 font-display text-[10px] font-bold text-[#fff3cf] shadow hover:border-[#fde047] hover:brightness-110 active:scale-95 disabled:opacity-40 whitespace-nowrap"
                    >
                      {batchCount}× Fusion
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* LOADING OVERLAY (PULLS, LOCAL 2D FUSION, AUTO-SCHMIEDE & JSON)       */}
      {/* ==================================================================== */}
      {(isPullGenerating ||
        isFusingAwakening ||
        autoForgeRunning ||
        (quickIoBusy && !gearOpen)) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080c0f]/90 px-6 text-center backdrop-blur-xs"
        >
          <div className="relative flex h-24 w-24 items-center justify-center">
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
                strokeWidth="2"
                strokeDasharray="10 6"
              />
              <circle
                cx="60"
                cy="60"
                r="39"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.4"
              />
            </svg>
            <Sparkles className="absolute h-8 w-8 animate-pulse text-[#fde68a]" />
          </div>

          <p className="mt-4 max-w-md font-display text-sm font-bold tracking-wide text-[#fde68a] sm:text-base">
            {quickIoBusy && gearBusyText
              ? gearBusyText
              : autoForgeRunning && autoForgeProgress
                ? `⚡ Auto-Schmiede (${autoForgeProgress.current}/${autoForgeProgress.total}): „${autoForgeProgress.creatureName}“ wird lokal (0 API-Calls) verschmolzen…`
                : isFusingAwakening
                  ? 'Lokale 2D-Layer-Fusion setzt die 4 Teile zusammen (0 API-Calls)…'
                  : pullStatusText}
          </p>

          {autoForgeRunning && autoForgeProgress && (
            <div className="mt-2.5 w-full max-w-xs">
              <div className="flex h-2.5 w-full gap-1 border border-[#c9a96e]/80 bg-[#12181e] p-0.5">
                {Array.from(
                  { length: Math.max(1, autoForgeProgress.total) },
                  (_, segIdx) => {
                    const isSaved = segIdx < autoForgeProgress.savedCount;
                    const isCurrent =
                      segIdx === autoForgeProgress.current - 1 && !isSaved;
                    return (
                      <div
                        key={segIdx}
                        className={`h-full flex-1 transition-colors ${
                          isSaved
                            ? 'bg-[#34d399]'
                            : isCurrent
                              ? 'animate-pulse bg-[#fbbf24]'
                              : 'bg-[#202b34]'
                        }`}
                      />
                    );
                  }
                )}
              </div>
              <p className="mt-1 font-mono text-[10.5px] font-semibold text-[#6ee7b7]">
                Bereits unter „MEINE WESEN“ gesichert:{' '}
                {autoForgeProgress.savedCount} / {autoForgeProgress.total}
              </p>
            </div>
          )}

          {!quickIoBusy && (
            <div className="mt-2 border border-[#d4af63]/80 bg-[#141c22] px-3 py-1 font-mono text-xs font-bold tabular-nums text-[#fff3cf] shadow">
              {(
                (autoForgeRunning
                  ? autoForgeElapsedMs
                  : isFusingAwakening
                    ? fusionElapsedMs
                    : pullElapsedMs) / 1000
              ).toFixed(1)}{' '}
              s · Lokale 2D-Layer-Engine (0 API-Calls)
            </div>
          )}

          {autoForgeRunning && autoForgeProgress && (
            <p className="mt-2 max-w-xs text-xs italic text-[#cbb78f]">
              {autoForgeProgress.partsSummary}
            </p>
          )}

          {isFusingAwakening && forgedPreview && (
            <p className="mt-2 max-w-xs text-xs italic text-[#cbb78f]">
              {forgedPreview.name} (
              {BASE_PARTS_BY_ID.get(equipped.head ?? '')?.partName ?? 'Kopf'} ·{' '}
              {BASE_PARTS_BY_ID.get(equipped.torso ?? '')?.partName ?? 'Rumpf'}{' '}
              · {BASE_PARTS_BY_ID.get(equipped.arms ?? '')?.partName ?? 'Arme'}{' '}
              · {BASE_PARTS_BY_ID.get(equipped.legs ?? '')?.partName ?? 'Beine'}
              )
            </p>
          )}

          {autoForgeRunning && (
            <button
              type="button"
              onClick={handleStopAutoForge}
              disabled={autoForgeStopping}
              className="mt-4 flex min-h-[40px] items-center justify-center gap-2 border-2 border-[#f87171] bg-[#3b1216] px-5 font-display text-xs font-bold tracking-wider text-[#fee2e2] shadow-lg hover:bg-[#52181e] active:scale-95 disabled:opacity-60"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>
                {autoForgeStopping
                  ? 'STOPPT NACH DIESER FUSION…'
                  : 'AUTO-SCHMIEDE STOPPEN'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* WISHLIST MODAL (ALL 256 PARTS ACROSS ALL 8 RACES & 4 SLOTS)          */}
      {/* ==================================================================== */}
      {wishlistOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Wunschliste für Schriftrollen-Ziehungen"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs"
        >
          <div className="flex max-h-[88dvh] w-full max-w-lg flex-col border-2 border-[#a68750] bg-[#11171c] p-3.5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#7d643d]/50 pb-2">
              <div>
                <h2 className="font-display text-sm font-bold text-[#ebd096]">
                  ★ Wunschliste ({archiveState.wishlistPartIds.length} markiert ·{' '}
                  {filteredWishlistCatalog.length}/256 Teile)
                </h2>
                <p className="text-[10.5px] text-[#b9a47e]">
                  Erhöhte Drop-Chance (3,6×) für markierte Wunsch-Teile aus
                  allen 8 Rassen + Bonus auf fehlende Slots
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                aria-label="Wunschliste schließen"
                className="flex h-9 w-9 items-center justify-center border border-[#6b5635] bg-[#172026] text-[#ebd096]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Zone & Race Filter Row */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWishlistZoneFilter('ALL')}
                className={`border px-2 py-1 font-display text-[10px] font-bold ${
                  wishlistZoneFilter === 'ALL'
                    ? 'border-[#fbbf24] bg-[#36270f] text-[#fff3cf]'
                    : 'border-[#5e4c30] bg-[#151d23] text-[#b9a47e]'
                }`}
              >
                Alle Slots
              </button>
              {ALL_BODY_ZONES.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setWishlistZoneFilter(z)}
                  className={`border px-2 py-1 font-display text-[10px] font-bold ${
                    wishlistZoneFilter === z
                      ? 'border-[#fbbf24] bg-[#36270f] text-[#fff3cf]'
                      : 'border-[#5e4c30] bg-[#151d23] text-[#b9a47e]'
                  }`}
                >
                  {ZONE_SHORT_LABELS[z]}
                </button>
              ))}

              <select
                value={wishlistRaceFilter}
                onChange={(e) =>
                  setWishlistRaceFilter(e.target.value as RaceId | 'ALL')
                }
                className="ml-auto min-h-[28px] border border-[#6b5635] bg-[#0d1216] px-2 text-[10.5px] font-bold text-[#fde68a]"
              >
                <option value="ALL">Alle 8 Rassen (256 Teile)</option>
                {ALL_RACES.map((r) => (
                  <option key={r} value={r}>
                    {r} (32 Teile)
                  </option>
                ))}
              </select>
            </div>

            {/* Scrollable Part Grid */}
            <div className="mt-2.5 grid flex-1 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-3">
              {filteredWishlistCatalog.map((part) => {
                const wished = wishlistSet.has(part.partId);
                const cachedThumb = getCachedPartImageUrl(part.partId);
                const owned = ownedParts[part.partId];
                const displayStars = owned?.stars ?? part.baseStars;
                return (
                  <button
                    key={part.partId}
                    type="button"
                    onClick={() => handleToggleWishlistPart(part.partId)}
                    className={`flex items-center gap-2 border p-1.5 text-left transition-colors ${
                      wished
                        ? 'border-[#fbbf24] bg-[#261c0b]'
                        : 'border-[#4f4029] bg-[#151c22] hover:border-[#8c7143]'
                    }`}
                  >
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border border-[#9b7a45] bg-[#120e0b]">
                      <ConceptArtWastelandBackdrop emberIntensity="subtle" />
                      {cachedThumb ? (
                        <img
                          src={cachedThumb}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="relative z-10 h-full w-full object-cover"
                        />
                      ) : (
                        <span className="relative z-10 font-mono text-[9px] font-bold text-[#d8b46c]">
                          {ZONE_SHORT_LABELS[part.zone]}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-display text-[10px] font-bold text-[#f3e5c3]">
                          {part.partName}
                        </span>
                        <Star
                          className={`h-3.5 w-3.5 shrink-0 ${
                            wished
                              ? 'fill-[#fbbf24] text-[#fbbf24]'
                              : 'text-[#6e5b3e]'
                          }`}
                        />
                      </div>
                      <p className="truncate font-mono text-[8.5px] text-[#cbb78f]">
                        {part.archetypeName} · {ZONE_SHORT_LABELS[part.zone]}
                      </p>
                      <p className="truncate font-mono text-[8.5px] text-[#b9a47e]">
                        {part.race} · {'★'.repeat(displayStars)}
                        {owned?.unlocked
                          ? ` · Besitz${owned.level > 0 ? ` +${owned.level}` : ''}`
                          : cachedThumb
                            ? ' · Cache'
                            : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* `⚙️` GEAR MENU: LOKALES 256-TEILE-ARCHIV, BACKUP & FRISCHER START    */}
      {/* ==================================================================== */}
      {gearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Schmiede-Archiv, Lokale 256-Teile-Assets und Backup"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs sm:p-4"
        >
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col border-2 border-[#a68750] bg-[#11171c] p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#7d643d]/50 pb-2.5">
              <div>
                <h2 className="font-display text-sm font-bold text-[#ebd096]">
                  Schmiede-Archiv &amp; Lokale 2D-Engine
                </h2>
                <p className="mt-0.5 font-mono text-[10.5px] text-[#b9a47e]">
                  Lokale Assets: {cacheStatus.cachedCount}/
                  {cacheStatus.totalCatalogCount} PNGs · {totalOwnedPartTypes}{' '}
                  gezogen · {archiveState.gameSave.roster.length} Fusionen
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(gearBusyText)}
                onClick={() => {
                  setConfirmFreshResetOpen(false);
                  setGearOpen(false);
                }}
                aria-label="Schließen"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center text-[#cbb489] hover:text-[#fff3cf]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {gearBusyText && (
              <p className="mt-2.5 border border-[#c9a96e]/60 bg-[#1c242b] px-3 py-2 text-center text-xs font-semibold text-[#fde68a]">
                {gearBusyText}
              </p>
            )}

            <div className="mt-3 space-y-3.5 overflow-y-auto pr-0.5">
              {/* ============================================================ */}
              {/* LOKALES 256-TEILE-ARCHIV (0 LIVE-API-CALLS)                  */}
              {/* ============================================================ */}
              <div className="border border-[#8c7143]/75 bg-[#0d1216] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-bold tracking-wide text-[#fde68a]">
                    Lokales 256-Teile-Archiv (0 Live-API-Calls)
                  </h3>
                  <span className="border border-[#34d399]/60 bg-[#11261f] px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#6ee7b7]">
                    512×512 RGBA Aktiv
                  </span>
                </div>

                <p className="mt-1 text-[10.5px] leading-snug text-[#b9a47e]">
                  Alle 256 freigestellten Körperteile aus{' '}
                  <code className="text-[#ebd096]">public/assets/parts/</code>{' '}
                  und Basisdaten aus{' '}
                  <code className="text-[#ebd096]">spielstand-daten.json</code>{' '}
                  werden 100 % lokal im 2D-Layer-Renderer verarbeitet — ohne
                  Wartezeit und ohne externe API-Kosten.
                </p>

                <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {allRacesProgress.map((prog) => (
                    <div
                      key={prog.race}
                      className="flex items-center justify-between gap-2 border border-[#5e4c30]/60 bg-[#141c22] px-2.5 py-1.5"
                    >
                      <span className="truncate font-display text-[10.5px] font-bold text-[#fde68a]">
                        {prog.race}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-[#6ee7b7]">
                        {prog.cachedParts}/{prog.totalParts} PNGs ✓
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* a) Spielstand & KI-Bilder exportieren (chimera-spielstand.json) */}
              <button
                type="button"
                disabled={isBusyBlocking || Boolean(gearBusyText)}
                onClick={() => {
                  void handleExportBackupJson();
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 border border-[#f2d28b] bg-gradient-to-b from-[#5d4319] to-[#32220a] px-3.5 py-2 text-center font-display text-xs font-bold text-[#fff3cf] shadow hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
              >
                <Download className="h-4 w-4 shrink-0 text-[#fbbf24]" />
                <span>
                  💾 Spielstand &amp; KI-Bilder speichern (chimera-spielstand.json)
                </span>
              </button>

              {/* b) Backup importieren (FileReader -> IndexedDB) */}
              <label
                className={`flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 border border-[#c9a96e] bg-[#1a2229] px-3.5 py-2 text-center font-display text-xs font-bold text-[#fde68a] hover:border-[#fbbf24] hover:bg-[#222d36] ${
                  isBusyBlocking || gearBusyText
                    ? 'pointer-events-none opacity-50'
                    : ''
                }`}
              >
                <Upload className="h-4 w-4 shrink-0 text-[#fbbf24]" />
                <span>
                  📂 Spielstand laden (.json über FileReader → IndexedDB)
                </span>
                <input
                  type="file"
                  accept=".json,application/json"
                  disabled={isBusyBlocking || Boolean(gearBusyText)}
                  onChange={(e) => {
                    void handleImportBackupJson(e);
                  }}
                  className="sr-only"
                />
              </label>

              {/* b2) DEV: Geladene Teile prüfen, Auto-Freisteller & 256-PNG ZIP-Export */}
              {onOpenDevInspector && (
                <button
                  type="button"
                  disabled={isBusyBlocking || Boolean(gearBusyText)}
                  onClick={() => {
                    playSfx('step', muted);
                    setGearOpen(false);
                    onOpenDevInspector();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#6ee7b7]/85 bg-[#0f2920] px-3.5 py-2 text-center font-display text-xs font-bold text-[#a7f3d0] hover:border-[#34d399] hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  <span>
                    🔍 DEV: Geladene Teile prüfen (Schachbrett, Freisteller &amp;
                    ZIP-Export)
                  </span>
                </button>
              )}

              {/* c) Frischer Schmiede-Start (Alte Platzhalter löschen) */}
              <div className="border-t border-[#7d643d]/40 pt-3">
                {!confirmFreshResetOpen ? (
                  <button
                    type="button"
                    disabled={isBusyBlocking || Boolean(gearBusyText)}
                    onClick={() => setConfirmFreshResetOpen(true)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#b91c1c] bg-[#2a1013] px-3.5 py-2 text-center font-display text-xs font-bold text-[#fecaca] hover:bg-[#3b1519] active:scale-[0.99] disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0 text-[#f87171]" />
                    <span>
                      Frischer Schmiede-Start (Alte Platzhalter löschen)
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2.5 border-2 border-[#ef4444] bg-[#220c0f] p-3 text-xs text-[#fee2e2]">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
                      <p className="leading-snug">
                        Alle alten Kreaturen, Platzhalter-Daten und Bestände
                        endgültig löschen und komplett frisch mit{' '}
                        <strong className="text-[#fde68a]">
                          15 Schriftrollen
                        </strong>{' '}
                        starten? (Nutze vorher „💾 SPEICHERN“, falls du deine
                        generierten KI-Bilder sichern möchtest.)
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={Boolean(gearBusyText)}
                        onClick={() => setConfirmFreshResetOpen(false)}
                        className="min-h-[40px] border border-[#7d643d] bg-[#161e24] px-3 font-display text-xs font-bold text-[#efe3c8]"
                      >
                        Abbrechen
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(gearBusyText)}
                        onClick={() => {
                          void handleExecuteFreshReset();
                        }}
                        className="min-h-[40px] border border-[#fca5a5] bg-[#991b1b] px-3 font-display text-xs font-bold text-white hover:bg-[#b91c1c]"
                      >
                        Jetzt frisch starten
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const ModularForgeTestModal = KreaturenSchmiedeModal;

function PulledConceptArtCard({
  card,
  variant,
}: {
  card: PulledPartRevealCard;
  variant: 'single' | 'quad' | 'ten';
}) {
  const isFiveStar = card.stars >= 5;
  const containerSize =
    variant === 'single'
      ? 'h-56 w-48 shadow-[0_0_28px_rgba(245,158,11,0.38)]'
      : variant === 'quad'
        ? `aspect-[10/11] w-full ${
            isFiveStar ? 'shadow-[0_0_16px_rgba(245,158,11,0.42)]' : ''
          }`
        : `aspect-[10/13] w-full ${
            isFiveStar ? 'shadow-[0_0_14px_rgba(245,158,11,0.45)]' : ''
          }`;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#120e0b] ${containerSize}`}
    >
      {/* Top Dark-Bronze Plaque: Rarity Stars & NEW / +Level Status */}
      <div
        className={`relative z-20 flex w-full shrink-0 items-center justify-between border-b border-[#9b7a45]/75 bg-gradient-to-b from-[#251b11] to-[#140e09] ${
          variant === 'ten' ? 'px-1.5 py-0.5' : 'px-2 py-1'
        }`}
      >
        <span
          className={`font-mono leading-none font-bold tracking-tighter text-[#fbbf24] drop-shadow ${
            variant === 'single'
              ? 'text-xs'
              : variant === 'quad'
                ? 'text-[10px]'
                : 'text-[8.5px]'
          }`}
        >
          {'★'.repeat(card.stars)}
        </span>

        {card.isNew ? (
          <span
            className={`font-mono leading-none font-bold text-[#6ee7b7] ${
              variant === 'single'
                ? 'text-[10px]'
                : variant === 'quad'
                  ? 'text-[8.5px]'
                  : 'text-[7px]'
            }`}
          >
            NEU
          </span>
        ) : (
          <span
            className={`font-mono leading-none font-bold tabular-nums text-[#fde047] ${
              variant === 'single'
                ? 'text-[10px]'
                : variant === 'quad'
                  ? 'text-[8.5px]'
                  : 'text-[7.5px]'
            }`}
          >
            {card.starPromoted ? '★↑' : ''}+{card.level}
          </span>
        )}
      </div>

      {/* Center Full-Bleed Stylized Concept Art Window on Dark Ashen Wasteland */}
      <div className="relative min-h-0 w-full flex-1 overflow-hidden bg-[#110d0a]">
        <ConceptArtWastelandBackdrop
          emberIntensity={isFiveStar ? 'high' : 'normal'}
        />
        <img
          src={card.imageUrl}
          alt={card.partName}
          referrerPolicy="no-referrer"
          className="relative z-10 h-full w-full object-cover"
        />

        {/* Slot Tag Docked Inside Lower-Left of Art Window */}
        <span
          className={`pointer-events-none absolute bottom-1 left-1 z-20 border border-[#9b7a45]/80 bg-[#140f0a]/90 px-1 font-mono font-bold text-[#e5c171] ${
            variant === 'ten' ? 'text-[6.5px]' : 'text-[8px]'
          }`}
        >
          {ZONE_SHORT_LABELS[card.zone]}
        </span>
      </div>

      {/* Bottom Engraved Dark-Bronze Nameplate + Faction / Race Tag */}
      <div
        className={`relative z-20 w-full shrink-0 border-t border-[#c49d56]/75 bg-gradient-to-b from-[#231910] to-[#120d08] text-center ${
          variant === 'single'
            ? 'px-2 py-1.5'
            : variant === 'quad'
              ? 'px-1.5 py-1'
              : 'px-1 py-0.5'
        }`}
      >
        <p
          className={`truncate font-display leading-tight font-bold text-[#f5e6c8] ${
            variant === 'single'
              ? 'text-[11px]'
              : variant === 'quad'
                ? 'text-[9.5px]'
                : 'text-[7.5px]'
          }`}
        >
          {card.partName}
        </p>
        <p
          className={`truncate font-mono leading-tight font-semibold text-[#d8b46c] ${
            variant === 'single'
              ? 'text-[9.5px]'
              : variant === 'quad'
                ? 'text-[8.5px]'
                : 'text-[7px]'
          }`}
        >
          {card.race}
        </p>
      </div>

      <ConceptArtBronzeFrameSvg tone={isFiveStar ? 'gold' : 'bronze'} />
    </div>
  );
}
