import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  Repeat,
  Shield,
  ShoppingBag,
  Swords,
  X,
} from 'lucide-react';
import {
  ALL_RACES,
  BattleEncounterConfig,
  buildFactionEncounter,
  buildRelayEncounter,
  CHRONICLE_QUESTS,
  GameSaveData,
  RACE_LORE_CODEX,
  RaceId,
  WORLD_LORE_CHAPTERS,
} from '../shared/gameData';
import { CutoutSprite } from '../shared/MonsterPortrait';

// ============================================================================
// 1. NORDPASS-RELAIS MAIN TOWER MODAL (STAGE 1..100+ & BOSS WAVES)
// ============================================================================
interface RelayTowerModalProps {
  relayMaxStage: number;
  onStartEncounter: (encounter: BattleEncounterConfig, autoFarm: boolean) => void;
  onClose: () => void;
}

export function RelayTowerModal({
  relayMaxStage,
  onStartEncounter,
  onClose,
}: RelayTowerModalProps) {
  const [selectedStage, setSelectedStage] = useState<number>(relayMaxStage);

  useEffect(() => {
    setSelectedStage(relayMaxStage);
  }, [relayMaxStage]);

  const encounter = buildRelayEncounter(selectedStage);
  const isBoss = selectedStage % 5 === 0;

  return (
    <div
      className="pb-safe fixed inset-0 z-50 flex flex-col justify-between bg-black/86 px-2.5 pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Nordpass-Relais Haupt-Turm"
    >
      <div className="parchment-sheet mx-auto flex h-full max-h-full w-full max-w-lg flex-col justify-between overflow-y-auto border-[3px] border-[#16110b] p-3.5 text-[#1d160e]">
        <div>
          <div className="flex items-start justify-between gap-2 border-b-2 border-[#231a10] pb-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#140f0a] sm:text-base">
                Nordpass-Relais · Haupt-Turm
              </h2>
              <p className="text-xs text-[#3b2e1e]">
                Stufe 1–100+ · Jede 5. Stufe: Alpha-Relais-Boss &amp; 4× Schriftrollen
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1d160e] bg-[#b59f79] text-[#140f0a] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Stage Selector */}
          <div className="mt-3 flex items-center justify-between border-2 border-[#231a10] bg-[#b8a27c] px-3 py-2">
            <button
              type="button"
              disabled={selectedStage <= 1}
              onClick={() => setSelectedStage((s) => Math.max(1, s - 1))}
              className="flex h-9 w-9 items-center justify-center border border-[#140f0a] bg-[#261c12] text-[#efe3c8] disabled:opacity-35"
              aria-label="Vorherige Stufe"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="text-center">
              <p className="font-display text-sm font-bold text-[#140f0a]">
                Stufe {selectedStage} {isBoss ? '· BOSS-WELLE' : ''}
              </p>
              <p className="font-mono text-[10.5px] text-[#3b2e1e]">
                Freigeschaltet bis Stufe {relayMaxStage}
              </p>
            </div>

            <button
              type="button"
              disabled={selectedStage >= relayMaxStage}
              onClick={() => setSelectedStage((s) => Math.min(relayMaxStage, s + 1))}
              className="flex h-9 w-9 items-center justify-center border border-[#140f0a] bg-[#261c12] text-[#efe3c8] disabled:opacity-35"
              aria-label="Nächste Stufe"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Enemy Wave Preview */}
          <div className="mt-3 border-2 border-[#231a10] bg-[#171b18] p-3 text-[#efe3c8]">
            <p className="font-display text-xs font-bold text-[#fde68a]">
              Feindliche 3v3-Welle:
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {encounter.enemies.map((en) => (
                <div
                  key={en.uid}
                  className="flex flex-col items-center border border-[#9b7a45]/80 bg-[#130e0a] p-1.5 text-center shadow-[0_4px_12px_rgba(0,0,0,0.7)]"
                >
                  <CutoutSprite
                    imageUrl={en.imageUrl}
                    specimen={en.isBoss ? undefined : en}
                    alt={en.name}
                    breathing
                    glowTone={en.isBoss ? 'amber' : 'none'}
                    frameTone={en.isBoss ? 'gold' : 'bronze'}
                    className="h-16 w-16"
                  />
                  <p className="mt-1 w-full truncate font-display text-[10px] font-bold text-[#f5e6c8]">
                    {en.name}
                  </p>
                  <p className="font-mono text-[8.5px] font-bold text-[#fbbf24]">
                    {'★'.repeat(en.stars)} · {en.primaryRace}
                  </p>
                  <p className="font-mono text-[8.5px] tabular-nums text-[#cbb489]">
                    {en.maxHp} LP
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Stage Rewards */}
          <div className="mt-3 border border-[#3b2e1e]/60 bg-[#b9a37d] p-2.5 text-xs">
            <p className="font-display font-bold text-[#140f0a]">Beute bei Sieg:</p>
            <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#1b3a36]">
              +{encounter.rewards.essence} Essenz · +{encounter.rewards.ashScrolls}{' '}
              {encounter.rewards.ashScrolls === 1 ? 'Schriftrolle' : 'Schriftrollen'}
            </p>
          </div>
        </div>

        {/* Start & Auto-Farm CTAs */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onStartEncounter(encounter, false)}
            className="flex min-h-[46px] items-center justify-center gap-1.5 border-2 border-[#140f0a] bg-[#261c12] px-3 py-2 font-display text-xs font-bold text-[#efe3c8] whitespace-nowrap active:scale-95"
          >
            <Play className="h-4 w-4 shrink-0 text-[#fbbf24]" />
            <span>Kampf starten</span>
          </button>

          <button
            type="button"
            onClick={() => onStartEncounter(encounter, true)}
            className="flex min-h-[46px] items-center justify-center gap-1.5 border-2 border-[#140f0a] bg-[#173f3a] px-3 py-2 font-display text-xs font-bold text-[#dffaf3] whitespace-nowrap active:scale-95"
          >
            <Repeat className="h-4 w-4 shrink-0 text-[#67e8f9]" />
            <span>Auto-Farm</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. HYDRAULIK-TOR: 8 RASSEN-PRÜFUNGSTÜRME
// ============================================================================
interface FactionTowersModalProps {
  factionStages: Record<RaceId, number>;
  onStartEncounter: (encounter: BattleEncounterConfig, autoFarm: boolean) => void;
  onClose: () => void;
}

const COUNTER_TIPS: Record<RaceId, string> = {
  [RaceId.Natuerlich]: 'Empfohlener Konter: Mechanisch (+25 % Schaden)',
  [RaceId.Pflanzlich]: 'Empfohlener Konter: Natürlich (+25 % Schaden)',
  [RaceId.Insekt]: 'Empfohlener Konter: Pflanzlich (+25 % Schaden)',
  [RaceId.Biohacked]: 'Empfohlener Konter: Insekt (+25 % Schaden)',
  [RaceId.Untot]: 'Empfohlener Konter: Biohacked (+25 % Schaden)',
  [RaceId.Mechanisch]: 'Empfohlener Konter: Untot (+25 % Schaden)',
  [RaceId.Aquatisch]: 'Urgewalten-Dualität: Drakonisch (+30 % Schaden beidseitig)',
  [RaceId.Drakonisch]: 'Urgewalten-Dualität: Aquatisch (+30 % Schaden beidseitig)',
  [RaceId.Himmlisch]: 'Sphären-Dualität: Dämonisch (+30 % Schaden beidseitig)',
  [RaceId.Daemonisch]: 'Sphären-Dualität: Himmlisch (+30 % Schaden beidseitig)',
};

export function FactionTowersModal({
  factionStages,
  onStartEncounter,
  onClose,
}: FactionTowersModalProps) {
  const [selectedRace, setSelectedRace] = useState<RaceId>(RaceId.Mechanisch);
  const currentStage = factionStages[selectedRace] ?? 1;
  const encounter = buildFactionEncounter(selectedRace, currentStage);

  return (
    <div
      className="pb-safe fixed inset-0 z-50 flex flex-col justify-between bg-black/86 px-2.5 pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="8 Rassen-Prüfungstürme"
    >
      <div className="parchment-sheet mx-auto flex h-full max-h-full w-full max-w-lg flex-col justify-between overflow-y-auto border-[3px] border-[#16110b] p-3.5 text-[#1d160e]">
        <div>
          <div className="flex items-start justify-between gap-2 border-b-2 border-[#231a10] pb-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#140f0a] sm:text-base">
                Tor der Fraktionen · 8 Rassen-Prüfungen
              </h2>
              <p className="text-xs text-[#3b2e1e]">
                Rassen-Prüfungstürme · Jede 3. Stufe gewährt 3× Schriftrollen!
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1d160e] bg-[#b59f79] text-[#140f0a] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 8 Race Tower Buttons */}
          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {ALL_RACES.map((race) => {
              const stg = factionStages[race] ?? 1;
              const active = selectedRace === race;
              return (
                <button
                  key={race}
                  type="button"
                  onClick={() => setSelectedRace(race)}
                  className={`flex min-h-[44px] flex-col items-center justify-center border-2 px-1 py-1 text-center ${
                    active
                      ? 'border-[#140f0a] bg-[#221a12] text-[#fde68a]'
                      : 'border-[#3b2e1e]/60 bg-[#b8a27c] text-[#1d160e]'
                  }`}
                >
                  <span className="w-full truncate font-display text-[10px] font-bold">
                    {race}
                  </span>
                  <span className="font-mono text-[9px] opacity-85">Stufe {stg}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Faction Stage Preview */}
          <div className="mt-2.5 border-2 border-[#231a10] bg-[#171b18] p-2.5 text-[#efe3c8]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold text-[#fde68a]">
                {selectedRace}-Turm · Stufe {currentStage}
              </span>
              <Shield className="h-4 w-4 text-[#38bdf8]" />
            </div>
            <p className="mt-0.5 text-[10.5px] text-[#7dd3fc]">{COUNTER_TIPS[selectedRace]}</p>

            <div className="mt-2 grid grid-cols-3 gap-2">
              {encounter.enemies.map((en) => (
                <div
                  key={en.uid}
                  className="flex flex-col items-center border border-[#9b7a45]/80 bg-[#130e0a] p-1.5 text-center shadow-[0_4px_12px_rgba(0,0,0,0.7)]"
                >
                  <CutoutSprite
                    imageUrl={en.imageUrl}
                    specimen={en}
                    alt={en.name}
                    breathing
                    frameTone="bronze"
                    className="h-14 w-14"
                  />
                  <p className="mt-1 w-full truncate font-display text-[9.5px] font-bold text-[#f5e6c8]">
                    {en.name}
                  </p>
                  <p className="font-mono text-[8.5px] font-bold text-[#fbbf24]">
                    {'★'.repeat(en.stars)} · {en.maxHp} LP
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2.5 border border-[#3b2e1e]/60 bg-[#b9a37d] p-2 text-xs">
            <p className="font-display font-bold text-[#140f0a]">Fraktions-Belohnung:</p>
            <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#1b3a36]">
              +{encounter.rewards.essence} Essenz · +{encounter.rewards.ashScrolls}{' '}
              {encounter.rewards.ashScrolls === 1 ? 'Schriftrolle' : 'Schriftrollen'}
              {currentStage % 3 === 0
                ? ' (Meilenstein-Bonus!)'
                : ` (3× Rollen auf Stufe ${currentStage + (3 - (currentStage % 3))})`}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onStartEncounter(encounter, false)}
            className="flex min-h-[46px] items-center justify-center gap-1.5 border-2 border-[#140f0a] bg-[#261c12] px-3 py-2 font-display text-xs font-bold text-[#efe3c8] whitespace-nowrap active:scale-95"
          >
            <Swords className="h-4 w-4 shrink-0 text-[#fbbf24]" />
            <span>Prüfung starten</span>
          </button>

          <button
            type="button"
            onClick={() => onStartEncounter(encounter, true)}
            className="flex min-h-[46px] items-center justify-center gap-1.5 border-2 border-[#140f0a] bg-[#173f3a] px-3 py-2 font-display text-xs font-bold text-[#dffaf3] whitespace-nowrap active:scale-95"
          >
            <Repeat className="h-4 w-4 shrink-0 text-[#67e8f9]" />
            <span>Auto-Farm</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. SPOREN-FÄHRTE: AFK-RELAIS-TRUHE, SAISON-CHRONIK & KRÄMER-SHOP
// ============================================================================
interface SporesAfkShopModalProps {
  saveState: GameSaveData;
  afkMinutesReady: number;
  onClaimAfk: () => void;
  onClaimChronicle: (questId: string) => void;
  onBuyShopItem: (itemId: 'scroll1' | 'scroll5' | 'scroll10') => void;
  onClose: () => void;
}

export function SporesAfkShopModal({
  saveState,
  afkMinutesReady,
  onClaimAfk,
  onClaimChronicle,
  onBuyShopItem,
  onClose,
}: SporesAfkShopModalProps) {
  const [tab, setTab] = useState<'afk' | 'lore' | 'chronicle' | 'shop'>('lore');

  const essencePerMin = 12 + saveState.relayMaxStage * 3;
  const clampedMins = Math.min(720, Math.max(0, afkMinutesReady));
  const pendingEssence = clampedMins * essencePerMin;
  const pendingAshScrolls = Math.floor(clampedMins / 10);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-black/86 px-2.5 pb-safe pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Sporen-Chronik: AFK-Beute, Welt-Lore, Meilensteine und Krämer"
    >
      <div className="parchment-sheet mx-auto flex h-full max-h-full w-full max-w-lg flex-col overflow-hidden border-[3px] border-[#16110b] p-3.5 text-[#1d160e]">
        {/* Header & 4 Sub-Tabs */}
        <div className="shrink-0 border-b-2 border-[#231a10] pb-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#140f0a] sm:text-base">
                Sporen-Chronik · Welt-Lore &amp; Versorgung
              </h2>
              <p className="font-mono text-[11px] font-semibold text-[#3b2e1e]">
                Vorrat: {saveState.essence} Geisterglut-Essenz
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#1d160e] bg-[#b59f79] text-[#140f0a] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => setTab('lore')}
              className={`flex min-h-[38px] items-center justify-center gap-1 border-2 border-[#140f0a] px-1 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                tab === 'lore' ? 'bg-[#221a12] text-[#fde68a]' : 'bg-[#b7a17b]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Lore</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('afk')}
              className={`flex min-h-[38px] items-center justify-center gap-1 border-2 border-[#140f0a] px-1 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                tab === 'afk' ? 'bg-[#221a12] text-[#fde68a]' : 'bg-[#b7a17b]'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>AFK</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('chronicle')}
              className={`flex min-h-[38px] items-center justify-center gap-1 border-2 border-[#140f0a] px-1 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                tab === 'chronicle' ? 'bg-[#221a12] text-[#fde68a]' : 'bg-[#b7a17b]'
              }`}
            >
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>Ziele</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`flex min-h-[38px] items-center justify-center gap-1 border-2 border-[#140f0a] px-1 py-1 font-display text-[10.5px] font-bold whitespace-nowrap ${
                tab === 'shop' ? 'bg-[#221a12] text-[#fde68a]' : 'bg-[#b7a17b]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>Krämer</span>
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="mt-2.5 flex-1 overflow-y-auto pr-0.5">
          {tab === 'lore' ? (
            <div className="space-y-2.5 pb-2">
              {WORLD_LORE_CHAPTERS.map((ch) => (
                <article
                  key={ch.id}
                  className="border-2 border-[#231a10] bg-[#b8a27c] p-3"
                >
                  <h3 className="font-display text-xs font-bold text-[#140f0a] sm:text-sm">
                    {ch.roman}. {ch.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#2d2216]">
                    {ch.body}
                  </p>
                </article>
              ))}

              <div className="border-2 border-[#231a10] bg-[#b59e77] p-3">
                <h3 className="font-display text-xs font-bold text-[#140f0a] sm:text-sm">
                  Ursprung der 8 Rassen in der Trümmerwelt
                </h3>
                <div className="mt-2 space-y-2">
                  {ALL_RACES.map((r) => (
                    <div key={r} className="border-t border-[#3b2e1e]/35 pt-1.5 first:border-t-0 first:pt-0">
                      <p className="font-display text-[11px] font-bold text-[#140f0a]">
                        {r} · <span className="font-serif font-normal italic text-[#4a2b13]">{RACE_LORE_CODEX[r].allegiance}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#352819]">
                        {RACE_LORE_CODEX[r].originText}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : tab === 'afk' ? (
            <div className="flex h-full flex-col justify-between space-y-3">
              <div className="border-2 border-[#231a10] bg-[#b8a27c] p-3.5">
                <h3 className="font-display text-sm font-bold text-[#140f0a]">
                  AFK-Sporenkollektor (Stufe {saveState.relayMaxStage})
                </h3>
                <p className="mt-1 text-xs text-[#352819]">
                  Sammelt passiv Beute in Echtzeit – jede weitere Nordpass-Relais-Stufe steigert
                  deinen Ertrag pro Minute!
                </p>

                <div className="mt-3 space-y-1 border-t border-[#3b2e1e]/40 pt-2.5 font-mono text-xs tabular-nums">
                  <p>Ertragssatz: +{essencePerMin} Essenz / Minute (+1 Rolle alle 10 Min.)</p>
                  <p>Gesammelte Zeit: {clampedMins} / 720 Minuten</p>
                  <p className="text-sm font-bold text-[#16383a]">
                    Bereit: +{pendingEssence} Essenz
                    {pendingAshScrolls > 0 ? ` · +${pendingAshScrolls} Asche-Rollen` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={clampedMins < 1}
                onClick={onClaimAfk}
                className="flex min-h-[48px] w-full items-center justify-center border-2 border-[#140f0a] bg-[#19423d] px-4 py-2 font-display text-xs font-bold text-[#dffaf3] whitespace-nowrap active:scale-95 disabled:opacity-45"
              >
                {clampedMins >= 1
                  ? 'AFK-Relais-Truhe jetzt leeren'
                  : 'Sammelt nächste Minute...'}
              </button>
            </div>
          ) : tab === 'chronicle' ? (
            <div className="space-y-2">
              {CHRONICLE_QUESTS.map((q) => {
                const cur = q.progress(saveState);
                const done = cur >= q.target;
                const claimed = saveState.claimedChronicleIds.includes(q.id);
                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-2 border-2 border-[#231a10] bg-[#b8a27c] p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[#140f0a]">{q.title}</p>
                      <p className="mt-0.5 font-mono text-[10.5px] font-semibold text-[#16383a]">
                        {q.rewardText} · Fortschritt: {Math.min(cur, q.target)}/{q.target}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!done || claimed}
                      onClick={() => onClaimChronicle(q.id)}
                      className="min-h-[38px] shrink-0 border-2 border-[#140f0a] bg-[#221a12] px-3 py-1 font-display text-[11px] font-bold text-[#fde68a] whitespace-nowrap disabled:opacity-40"
                    >
                      {claimed ? 'Erhalten' : done ? 'Abholen' : 'Offen'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {(
                [
                  {
                    id: 'scroll1',
                    name: '1× Schriftrolle',
                    desc: 'Beschwört 1 Körperteil für die Kreaturen-Schmiede',
                    cost: 120,
                  },
                  {
                    id: 'scroll5',
                    name: '5× Schriftrollen-Bündel',
                    desc: 'Mengenrabatt für 5 Körperteil-Beschwörungen',
                    cost: 550,
                  },
                  {
                    id: 'scroll10',
                    name: '10× Schriftrollen-Truhe',
                    desc: 'Voller 10er-Pull (garantiert 4★+ Bauteil oder Upgrade)',
                    cost: 1000,
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 border-2 border-[#231a10] bg-[#b8a27c] p-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold text-[#140f0a]">{item.name}</p>
                    <p className="text-[11px] text-[#352819]">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={saveState.essence < item.cost}
                    onClick={() => onBuyShopItem(item.id)}
                    className="min-h-[40px] shrink-0 border-2 border-[#140f0a] bg-[#5c2d16] px-3 py-1 font-mono text-[11px] font-bold text-[#fde68a] whitespace-nowrap active:scale-95 disabled:opacity-40"
                  >
                    {item.cost} Essenz
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
