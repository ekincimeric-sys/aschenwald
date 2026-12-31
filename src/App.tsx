/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Flame,
  ScrollText,
  Settings,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BattleEncounterConfig,
  CHRONICLE_QUESTS,
  CreatureSpecimen,
  GameSaveData,
  playSfx,
  PoiId,
  TRAINER_CLASSES,
  TrainerClassId,
} from './shared';
import {
  DevPartsInspectorModal,
  exportFullArchiveAsJsonDownload,
  ForgeScreenMode,
  FullArchiveState,
  hydrateArchiveOnStartup,
  importFullArchiveFromJsonFile,
  KreaturenSchmiedeModal,
  persistArchiveStateToIndexedDB,
} from './fusion';
import {
  BestiaryModal,
  FactionTowersModal,
  ForestCanvas,
  RelayTowerModal,
  SporesAfkShopModal,
  TrainerHallModal,
} from './campaign';
import { CombatOverlay } from './combat';
import { PvpArenaModal } from './pvp';

type ActiveHubModal =
  | 'none'
  | 'schmiede'
  | 'trainer'
  | 'relay'
  | 'factions'
  | 'spores'
  | 'pvp'
  | 'combat';

export default function App() {
  // Waterproof IndexedDB Auto-Hydration: check IndexedDB FIRST before mounting any game state!
  const [archiveState, setArchiveState] = useState<FullArchiveState | null>(
    null
  );
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  const [quickSaveBusy, setQuickSaveBusy] = useState<boolean>(false);
  const [quickLoadProgress, setQuickLoadProgress] = useState<string | null>(
    null
  );
  const [isDevInspectorOpen, setIsDevInspectorOpen] = useState<boolean>(false);

  const [activeModal, setActiveModal] = useState<ActiveHubModal>('none');
  const [schmiedeMode, setSchmiedeMode] = useState<ForgeScreenMode>('forge');
  const [schmiedeOpenGear, setSchmiedeOpenGear] = useState<boolean>(false);

  // Active 3v3 Battle Encounter
  const [activeEncounter, setActiveEncounter] =
    useState<BattleEncounterConfig | null>(null);
  const [autoFarmRequested, setAutoFarmRequested] = useState<boolean>(false);

  // Global Top-Level Bestiarium (z-[9999], callable anytime even mid-combat & after awakening)
  const [isBestiaryOpen, setIsBestiaryOpen] = useState<boolean>(false);
  const [bestiaryTargetUid, setBestiaryTargetUid] = useState<
    string | undefined
  >(undefined);
  const [bestiaryExtraSpecimen, setBestiaryExtraSpecimen] =
    useState<CreatureSpecimen | null>(null);

  const [muted, setMuted] = useState<boolean>(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Auto-disappearing Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  // 1. On startup/mount: check IndexedDB first and show „Schmiede-Archiv wird geladen…“ until complete!
  useEffect(() => {
    let cancelled = false;
    hydrateArchiveOnStartup()
      .then((hydrated) => {
        if (cancelled) return;
        setArchiveState(hydrated);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        setHydrationError(msg);
      });

    return () => {
      cancelled = true;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Real-time 15s clock tick for AFK Spores Collector minutes
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  // Persist ENTIRE archive state immediately to IndexedDB after every action (never Base64 in localStorage!)
  const handleArchiveStateChange = useCallback(
    (nextState: FullArchiveState) => {
      setArchiveState(nextState);
      persistArchiveStateToIndexedDB(nextState).catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`IndexedDB-Speicherfehler: ${msg}`);
      });
    },
    [showToast]
  );

  const updateGameSave = useCallback(
    (updater: (prev: GameSaveData) => GameSaveData) => {
      setArchiveState((prev) => {
        if (!prev) return prev;
        const nextState: FullArchiveState = {
          ...prev,
          gameSave: updater(prev.gameSave),
          updatedAt: Date.now(),
        };
        persistArchiveStateToIndexedDB(nextState).catch((err) => {
          const msg = err instanceof Error ? err.message : String(err);
          showToast(`IndexedDB-Speicherfehler: ${msg}`);
        });
        return nextState;
      });
    },
    [showToast]
  );

  // 1-Click Complete Quick-Save („💾 SPEICHERN“) directly from Top Header Bar
  const handleQuickSaveHeader = useCallback(async () => {
    if (!archiveState || quickSaveBusy) return;
    setQuickSaveBusy(true);
    try {
      const stats = await exportFullArchiveAsJsonDownload(archiveState);
      playSfx('capture', muted);
      const extraCacheHint =
        stats.partCount > stats.unlockedPartCount
          ? ` (+${stats.partCount - stats.unlockedPartCount} Cache-Bilder)`
          : '';
      showToast(
        `Gesichert: ${stats.unlockedPartCount} Teile${extraCacheHint} & ${stats.fusionCount} Fusionen gespeichert!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(`Speichern fehlgeschlagen: ${msg}`);
    } finally {
      setQuickSaveBusy(false);
    }
  }, [archiveState, muted, quickSaveBusy, showToast]);

  // Instant Complete Restore („📂 LADEN“) directly from Top Header Bar via FileReader -> IndexedDB
  const handleQuickLoadHeader = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || quickSaveBusy) return;

      setQuickSaveBusy(true);
      setQuickLoadProgress('Starte FileReader für Savegame-JSON…');
      try {
        const {
          restoredState,
          unlockedPartCount,
          partCount,
          creatureCount,
        } = await importFullArchiveFromJsonFile(file, (status) => {
          setQuickLoadProgress(status);
        });
        setBestiaryExtraSpecimen(null);
        setArchiveState(restoredState);
        playSfx('fusion', muted);
        showToast(
          `Geladen: ${unlockedPartCount} Teile (${partCount} Bilder in IndexedDB) & ${creatureCount} Fusionen!`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(`Laden fehlgeschlagen: ${msg}`);
      } finally {
        setQuickLoadProgress(null);
        setQuickSaveBusy(false);
      }
    },
    [muted, quickSaveBusy, showToast]
  );

  const openSchmiede = useCallback(
    (mode: ForgeScreenMode, openGear = false) => {
      playSfx('swap', muted);
      setSchmiedeMode(mode);
      setSchmiedeOpenGear(openGear);
      setActiveModal('schmiede');
    },
    [muted]
  );

  const openGlobalBestiary = useCallback(
    (targetUid?: string, extra?: CreatureSpecimen | null) => {
      playSfx('swap', muted);
      setBestiaryExtraSpecimen(extra ?? null);
      const roster = archiveState?.gameSave.roster ?? [];
      const teamUids = archiveState?.gameSave.teamUids ?? [];
      const firstTeam = teamUids
        .map((id) => roster.find((m) => m.uid === id))
        .find(Boolean);
      setBestiaryTargetUid(targetUid ?? firstTeam?.uid ?? roster[0]?.uid);
      setIsBestiaryOpen(true);
    },
    [archiveState, muted]
  );

  const handleSelectPoi = useCallback(
    (poi: PoiId) => {
      playSfx('swap', muted);
      switch (poi) {
        case PoiId.Shrine:
          setSchmiedeOpenGear(false);
          setSchmiedeMode('pull');
          setActiveModal('schmiede');
          break;
        case PoiId.Camp:
          setSchmiedeOpenGear(false);
          setSchmiedeMode('forge');
          setActiveModal('schmiede');
          break;
        case PoiId.Watchtower:
          setActiveModal('trainer');
          break;
        case PoiId.Relay:
          setActiveModal('relay');
          break;
        case PoiId.Gate:
          setActiveModal('factions');
          break;
        case PoiId.Spores:
          setActiveModal('spores');
          break;
      }
    },
    [muted]
  );

  // Awaken a locally fused 2D Chimera directly into IndexedDB, active 3-Monster Team & Bestiary
  const handleAwakenForgedCreature = useCallback(
    (forgedSpecimen: CreatureSpecimen) => {
      playSfx('fusion', muted);
      updateGameSave((prev) => {
        const nextRoster = [forgedSpecimen, ...prev.roster];
        const nextTeam = [
          forgedSpecimen.uid,
          ...prev.teamUids.filter((id) => id !== forgedSpecimen.uid),
        ].slice(0, 3);
        return {
          ...prev,
          roster: nextRoster,
          teamUids: nextTeam,
          totalFusions: prev.totalFusions + 1,
        };
      });
      setActiveModal('none');
      openGlobalBestiary(forgedSpecimen.uid, forgedSpecimen);
      showToast(
        `${forgedSpecimen.name} wurde lokal (0 API-Calls) erweckt und dauerhaft gespeichert!`
      );
    },
    [muted, openGlobalBestiary, showToast, updateGameSave]
  );

  const handleUpdateSpecimenArtwork = useCallback(
    (uid: string, updates: Partial<CreatureSpecimen>) => {
      updateGameSave((prev) => ({
        ...prev,
        roster: prev.roster.map((m) =>
          m.uid === uid ? { ...m, ...updates } : m
        ),
      }));
      setBestiaryExtraSpecimen((prev) =>
        prev && prev.uid === uid ? { ...prev, ...updates } : prev
      );
      showToast('2D-Fusion lokal (0 API-Calls) erfolgreich neu gerendert!');
    },
    [showToast, updateGameSave]
  );

  // Start 3v3 Tower / Faction Battle (guards against empty team after Fresh Start!)
  const handleStartEncounter = useCallback(
    (encounter: BattleEncounterConfig, autoFarm: boolean) => {
      const roster = archiveState?.gameSave.roster ?? [];
      if (roster.length === 0) {
        const hasPulledParts = Object.values(
          archiveState?.ownedParts ?? {}
        ).some((p) => p.unlocked);
        showToast(
          'Ziehe zuerst Körperteile und erwecke mindestens 1 Chimäre in der Schmiede!'
        );
        openSchmiede(hasPulledParts ? 'forge' : 'pull');
        return;
      }

      playSfx('gate', muted);
      setActiveEncounter(encounter);
      setAutoFarmRequested(autoFarm);
      setActiveModal('combat');
    },
    [archiveState, muted, openSchmiede, showToast]
  );

  // Award 3v3 Wave Victory Loot (Essence + Body-Part Schriftrollen) & Advance Tower Stages
  const handleWaveVictoryReward = useCallback(
    (completed: BattleEncounterConfig) => {
      const earnedScrolls =
        completed.rewards.ashScrolls + completed.rewards.astralScrolls;

      updateGameSave((prev) => {
        const nextRelayStage =
          completed.mode === 'relay'
            ? Math.max(prev.relayMaxStage, completed.stage + 1)
            : prev.relayMaxStage;

        const nextFactionStages = { ...prev.factionStages };
        if (completed.mode === 'faction' && completed.factionRace) {
          nextFactionStages[completed.factionRace] = Math.max(
            nextFactionStages[completed.factionRace] ?? 1,
            completed.stage + 1
          );
        }

        return {
          ...prev,
          essence: prev.essence + completed.rewards.essence,
          ashScrolls: prev.ashScrolls + earnedScrolls,
          relayMaxStage: nextRelayStage,
          factionStages: nextFactionStages,
          totalVictories: prev.totalVictories + 1,
        };
      });

      showToast(
        `Beute: +${completed.rewards.essence} Essenz · +${earnedScrolls} ${
          earnedScrolls === 1 ? 'Schriftrolle' : 'Schriftrollen'
        }`
      );
    },
    [showToast, updateGameSave]
  );

  // AFK Chest Claim
  const handleClaimAfk = useCallback(() => {
    if (!archiveState) return;
    const saveState = archiveState.gameSave;
    const afkMins = Math.max(
      0,
      Math.floor((nowTick - saveState.afkLastClaimAt) / 60000)
    );
    const mins = Math.min(720, afkMins);
    if (mins < 1) return;
    const essenceGain = mins * (12 + saveState.relayMaxStage * 3);
    const scrollGain = Math.floor(mins / 10);
    const now = Date.now();
    playSfx('heal', muted);

    updateGameSave((prev) => ({
      ...prev,
      essence: prev.essence + essenceGain,
      ashScrolls: prev.ashScrolls + scrollGain,
      afkLastClaimAt: now,
    }));
    setNowTick(now);
    showToast(
      `AFK-Truhe geleert: +${essenceGain} Essenz${
        scrollGain > 0 ? ` & +${scrollGain} Schriftrollen` : ''
      }!`
    );
  }, [archiveState, muted, nowTick, showToast, updateGameSave]);

  // Season Chronicle Claim
  const handleClaimChronicle = useCallback(
    (questId: string) => {
      if (!archiveState) return;
      const saveState = archiveState.gameSave;
      const q = CHRONICLE_QUESTS.find((item) => item.id === questId);
      if (!q || saveState.claimedChronicleIds.includes(questId)) return;
      if (q.progress(saveState) < q.target) return;

      playSfx('victory', muted);
      const totalScrollReward =
        (q.reward.ashScrolls ?? 0) + (q.reward.astralScrolls ?? 0);
      updateGameSave((prev) => ({
        ...prev,
        ashScrolls: prev.ashScrolls + totalScrollReward,
        essence: prev.essence + (q.reward.essence ?? 0),
        claimedChronicleIds: [...prev.claimedChronicleIds, questId],
      }));
      showToast(`Chronik-Meilenstein eingelöst: ${q.rewardText}`);
    },
    [archiveState, muted, showToast, updateGameSave]
  );

  // Essence Merchant Shop (Exclusively Schriftrollen Bundles for Body-Part Pulls)
  const handleBuyShopItem = useCallback(
    (itemId: 'scroll1' | 'scroll5' | 'scroll10') => {
      if (!archiveState) return;
      const catalog = {
        scroll1: { cost: 120, scrolls: 1 },
        scroll5: { cost: 550, scrolls: 5 },
        scroll10: { cost: 1000, scrolls: 10 },
      } as const;
      const entry = catalog[itemId];
      if (archiveState.gameSave.essence < entry.cost) return;

      playSfx('capture', muted);
      updateGameSave((prev) => ({
        ...prev,
        essence: prev.essence - entry.cost,
        ashScrolls: prev.ashScrolls + entry.scrolls,
      }));
      showToast(`+${entry.scrolls} Schriftrollen für die Schmiede erworben!`);
    },
    [archiveState, muted, showToast, updateGameSave]
  );

  // ==========================================================================
  // STARTUP HYDRATION GATE: „Schmiede-Archiv wird geladen…“
  // ==========================================================================
  if (!archiveState) {
    return (
      <main className="flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-[#090c0a] px-6 text-center text-[#efe3c8]">
        {hydrationError ? (
          <div
            role="alert"
            className="max-w-md border-2 border-[#ef4444] bg-[#1f0b0d] p-4 text-left text-[#fee2e2]"
          >
            <p className="font-display text-sm font-bold text-[#fca5a5]">
              IndexedDB Schmiede-Archiv konnte nicht geöffnet werden
            </p>
            <p className="mt-2 font-mono text-xs break-words">
              {hydrationError}
            </p>
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center"
          >
            <div className="relative flex h-20 w-20 items-center justify-center">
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
                  r="38"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.4"
                />
              </svg>
              <Sparkles className="absolute h-7 w-7 animate-pulse text-[#fde68a]" />
            </div>
            <p className="mt-4 font-display text-sm font-bold tracking-[0.12em] text-[#ebd096] sm:text-base">
              Schmiede-Archiv wird geladen…
            </p>
          </div>
        )}
      </main>
    );
  }

  const saveState = archiveState.gameSave;
  const afkMinutesReady = Math.max(
    0,
    Math.floor((nowTick - saveState.afkLastClaimAt) / 60000)
  );

  const teamCreatures: CreatureSpecimen[] = saveState.teamUids
    .map((uid) => saveState.roster.find((m) => m.uid === uid))
    .filter((m): m is CreatureSpecimen => Boolean(m));
  const readyTeam =
    teamCreatures.length > 0 ? teamCreatures : saveState.roster.slice(0, 3);

  return (
    <main className="relative h-[100dvh] w-[100vw] overflow-hidden bg-[#090c0a]">
      {/* Slim Top Hub Bar with Central ⚒️ SCHMIEDE, [💾 SPEICHERN] [📂 LADEN] & ⚙️ */}
      {activeModal !== 'schmiede' && (
        <header className="fixed inset-x-0 top-0 z-[9500] flex h-11 items-center justify-between gap-1.5 border-b border-[#7d6746]/75 bg-[#121614]/94 px-2 backdrop-blur-sm">
          {/* Left Zone: Schriftrollen (opens 📜 TEILE ZIEHEN) & Essenz */}
          <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs font-bold tabular-nums text-[#efe3c8]">
            <button
              type="button"
              onClick={() => openSchmiede('pull')}
              className="flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap hover:text-[#fde68a]"
              title="Schriftrollen – Körperteile ziehen"
            >
              <ScrollText className="h-3.5 w-3.5 text-[#fbbf24]" />
              <span>{saveState.ashScrolls}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('spores')}
              className="flex min-h-[34px] shrink-0 items-center gap-1 text-[#5eead4] whitespace-nowrap hover:text-[#99f6e4]"
              title="Geisterglut-Essenz"
            >
              <Flame className="h-3.5 w-3.5 text-[#2dd4bf]" />
              <span>{saveState.essence}</span>
            </button>
          </div>

          {/* Center Primary Tab: ⚗️ THE SANCTUM (Altar & Lab) */}
          <button
            type="button"
            data-testid="open-sanctum-btn"
            onClick={() => openSchmiede('forge')}
            className="flex min-h-[34px] shrink-0 items-center gap-1 border-2 border-[#e5c278] bg-gradient-to-b from-[#6e4f1f] via-[#4a3312] to-[#291b07] px-2.5 font-display text-[11px] font-bold tracking-[0.08em] text-[#fff3cf] shadow-[0_0_14px_rgba(251,191,36,0.32)] whitespace-nowrap active:scale-95 sm:px-3.5 sm:text-xs"
          >
            <span>⚗️ THE SANCTUM</span>
          </button>

          {/* Right Zone: Sound + Bestiarium + Quick [💾 SPEICHERN] [📂 LADEN] + ⚙️ */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Ton einschalten' : 'Ton ausschalten'}
              className="flex h-8 w-8 items-center justify-center border border-[#7d6746]/80 bg-[#1a1f1c] text-[#efe3c8] active:scale-95 sm:h-9 sm:w-9"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#f87171]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#2dd4bf]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSfx('swap', muted);
                setActiveModal('pvp');
              }}
              title="PvP-Arena (vorbereitetes Modul)"
              className="steampunk-btn flex h-8 items-center gap-1 px-2 font-display text-[10.5px] font-bold text-[#fde68a] whitespace-nowrap active:scale-95 sm:h-9 sm:px-2.5 sm:text-[11px]"
            >
              <Swords className="h-3.5 w-3.5 shrink-0 text-[#fb923c]" />
              <span className="hidden sm:inline">PvP</span>
            </button>

            <button
              type="button"
              onClick={() => openGlobalBestiary()}
              title="Bestiarium & Ur-Kodex (64 Arten)"
              className="steampunk-btn flex h-8 items-center gap-1 px-2 font-display text-[10.5px] font-bold text-[#fde68a] whitespace-nowrap active:scale-95 sm:h-9 sm:px-2.5 sm:text-[11px]"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
              <span className="hidden sm:inline">Bestiarium</span>
            </button>

            <button
              type="button"
              disabled={quickSaveBusy}
              onClick={() => {
                void handleQuickSaveHeader();
              }}
              title="1-Klick-Komplettsicherung in IndexedDB & chimera-spielstand.json herunterladen"
              className="flex h-8 items-center justify-center border border-[#e5c278] bg-gradient-to-b from-[#4c3715] to-[#241908] px-1.5 font-display text-[10px] font-bold tracking-wide text-[#fff3cf] shadow hover:brightness-110 active:scale-95 disabled:opacity-45 whitespace-nowrap sm:h-9 sm:px-2 sm:text-[10.5px]"
            >
              <span>💾 SPEICHERN</span>
            </button>

            <label
              title="Große Savegame-JSON über FileReader direkt in IndexedDB laden (kein localStorage)"
              className={`flex h-8 cursor-pointer items-center justify-center border border-[#c9a96e] bg-gradient-to-b from-[#2b2110] to-[#171209] px-1.5 font-display text-[10px] font-bold tracking-wide text-[#fde68a] shadow hover:border-[#fbbf24] hover:brightness-110 active:scale-95 whitespace-nowrap sm:h-9 sm:px-2 sm:text-[10.5px] ${
                quickSaveBusy ? 'pointer-events-none opacity-45' : ''
              }`}
            >
              <span>📂 LADEN</span>
              <input
                type="file"
                accept=".json,application/json"
                disabled={quickSaveBusy}
                onChange={(e) => {
                  void handleQuickLoadHeader(e);
                }}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              disabled={quickSaveBusy}
              onClick={() => {
                playSfx('step', muted);
                setIsDevInspectorOpen(true);
              }}
              title="DEV: Geladene Teile auf Schachbrett prüfen, Auto-Freisteller & alle 256 Bilder als ZIP exportieren"
              className="flex h-8 items-center justify-center border border-[#6ee7b7]/80 bg-[#0f2920] px-1.5 font-mono text-[9.5px] font-bold text-[#a7f3d0] shadow hover:border-[#34d399] hover:brightness-110 active:scale-95 disabled:opacity-45 whitespace-nowrap sm:h-9 sm:px-2 sm:text-[10px]"
            >
              <span className="sm:hidden">DEV: Prüfen</span>
              <span className="hidden sm:inline">
                DEV: Geladene Teile prüfen
              </span>
            </button>

            <button
              type="button"
              onClick={() => openSchmiede('pull', true)}
              aria-label="Archiv, Ur-Kodex Rassen-Generator und Einstellungen"
              title="Ur-Kodex Rassen-Generator, Backup & Frischer Schmiede-Start"
              className="flex h-8 w-8 items-center justify-center border border-[#7d6746]/80 bg-[#1a1f1c] text-[#cbb489] hover:text-[#fde68a] active:scale-95 sm:h-9 sm:w-9"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>
      )}

      {/* Fullscreen Static Point-and-Click Overworld Hub */}
      <ForestCanvas
        onSelectPoi={handleSelectPoi}
        paused={activeModal !== 'none' || isBestiaryOpen}
      />

      {/* Live FileReader -> IndexedDB Large JSON Import Progress Banner */}
      {quickLoadProgress && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[10100] flex flex-col items-center justify-center bg-[#070a0c]/90 px-6 text-center backdrop-blur-xs"
        >
          <Sparkles className="h-9 w-9 animate-spin text-[#fbbf24]" />
          <p className="mt-3 max-w-md font-display text-sm font-bold text-[#fde68a]">
            Große Savegame-JSON wird in IndexedDB geladen…
          </p>
          <p className="mt-1.5 max-w-md font-mono text-xs text-[#efe3c8]">
            {quickLoadProgress}
          </p>
        </div>
      )}

      {/* Auto-Disappearing Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-6 top-13 z-[9800] flex justify-center"
        >
          <div className="max-w-md border border-[#c9a96e] bg-[#141815]/95 px-3.5 py-1.5 text-center text-xs font-semibold text-[#fde68a] shadow-xl backdrop-blur-xs">
            {toastMessage}
          </div>
        </div>
      )}

      {/* 1 & 2. KREATUREN-SCHMIEDE & SCHRIFTROLLEN-PULL (1-Screen 100dvh) */}
      {activeModal === 'schmiede' && (
        <KreaturenSchmiedeModal
          initialMode={schmiedeMode}
          initialOpenGear={schmiedeOpenGear}
          archiveState={archiveState}
          muted={muted}
          onArchiveStateChange={handleArchiveStateChange}
          onAwakenCreature={handleAwakenForgedCreature}
          onOpenDevInspector={() => setIsDevInspectorOpen(true)}
          onOpenBestiary={(targetUid) => {
            setSchmiedeOpenGear(false);
            setActiveModal('none');
            openGlobalBestiary(targetUid);
          }}
          onClose={() => {
            setSchmiedeOpenGear(false);
            setActiveModal('none');
          }}
        />
      )}

      {/* 3. HALLE DER GESEGNETEN: 6 Pure Support Classes, Skilltree & 3-Monster Team */}
      {activeModal === 'trainer' && (
        <TrainerHallModal
          activeClass={saveState.trainerClass}
          talentsByClass={saveState.trainerTalents}
          relayMaxStage={saveState.relayMaxStage}
          roster={saveState.roster}
          teamUids={saveState.teamUids}
          onSelectClass={(cls: TrainerClassId) => {
            playSfx('shrine', muted);
            updateGameSave((prev) => ({ ...prev, trainerClass: cls }));
            showToast(
              `Klasse der Gesegneten aktiv: ${TRAINER_CLASSES[cls].name}`
            );
          }}
          onUpdateTalents={(cls, nextRanks) => {
            playSfx('swap', muted);
            updateGameSave((prev) => ({
              ...prev,
              trainerTalents: { ...prev.trainerTalents, [cls]: nextRanks },
            }));
          }}
          onUpdateTeamUids={(nextTeamUids) => {
            playSfx('swap', muted);
            updateGameSave((prev) => ({ ...prev, teamUids: nextTeamUids }));
          }}
          onToggleLock={(uid) => {
            playSfx('step', muted);
            updateGameSave((prev) => ({
              ...prev,
              roster: prev.roster.map((m) =>
                m.uid === uid ? { ...m, locked: !m.locked } : m
              ),
            }));
          }}
          onOpenBestiaryFor={(uid) => openGlobalBestiary(uid)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* 4. NORDPASS-RELAIS: Main Tower */}
      {activeModal === 'relay' && (
        <RelayTowerModal
          relayMaxStage={saveState.relayMaxStage}
          onStartEncounter={handleStartEncounter}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* 5. TOR DER FRAKTIONEN: 8 Race Trial Towers */}
      {activeModal === 'factions' && (
        <FactionTowersModal
          factionStages={saveState.factionStages}
          onStartEncounter={handleStartEncounter}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* 6. SPOREN-CHRONIK: World Lore, AFK Collector Chest, Milestones & Merchant Shop */}
      {activeModal === 'spores' && (
        <SporesAfkShopModal
          saveState={saveState}
          afkMinutesReady={afkMinutesReady}
          onClaimAfk={handleClaimAfk}
          onClaimChronicle={handleClaimChronicle}
          onBuyShopItem={handleBuyShopItem}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* 7. PvP-ARENA (Vorbereitetes /pvp Modul) */}
      {activeModal === 'pvp' && (
        <PvpArenaModal
          playerTeam={readyTeam}
          playerRating={1200 + saveState.totalVictories * 12}
          onStartPvpEncounter={(encounter) =>
            handleStartEncounter(encounter, false)
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* 3v3 Combat Arena */}
      {activeModal === 'combat' && activeEncounter && readyTeam.length > 0 && (
        <CombatOverlay
          initialEncounter={activeEncounter}
          teamCreatures={readyTeam}
          trainerClass={saveState.trainerClass}
          trainerTalents={saveState.trainerTalents[saveState.trainerClass]}
          initialAutoFarm={autoFarmRequested}
          muted={muted}
          paused={isBestiaryOpen}
          onWaveVictoryReward={handleWaveVictoryReward}
          onExitCombat={() => {
            setActiveEncounter(null);
            setActiveModal('none');
          }}
        />
      )}

      {/* Global Top-Level Bestiarium (z-[9999], Opens Anytime Even Mid-Combat!) */}
      {isBestiaryOpen && (
        <BestiaryModal
          roster={saveState.roster}
          ownedParts={archiveState.ownedParts}
          initialUid={bestiaryTargetUid}
          extraSpecimen={bestiaryExtraSpecimen}
          muted={muted}
          onUpdateSpecimen={handleUpdateSpecimenArtwork}
          onPartCacheGenerated={(charName) => {
            setArchiveState((prev) =>
              prev ? { ...prev, updatedAt: Date.now() } : prev
            );
            showToast(
              `${charName}: Alle 4 Körperteile (512×512) im IndexedDB-Cache gespeichert!`
            );
          }}
          onOpenSchmiede={() => openSchmiede('pull')}
          onClose={() => setIsBestiaryOpen(false)}
        />
      )}

      {/* Global DEV Parts Inspector, Auto-Freisteller & 256-PNG ZIP Exporter */}
      {isDevInspectorOpen && (
        <DevPartsInspectorModal
          archiveState={archiveState}
          onArchiveRestored={(restoredState, summaryMsg) => {
            setBestiaryExtraSpecimen(null);
            setArchiveState(restoredState);
            playSfx('fusion', muted);
            showToast(summaryMsg);
          }}
          onPartsUpdatedInCache={(summaryMsg) => {
            setArchiveState((prev) =>
              prev ? { ...prev, updatedAt: Date.now() } : prev
            );
            showToast(summaryMsg);
          }}
          onClose={() => setIsDevInspectorOpen(false)}
        />
      )}
    </main>
  );
}
