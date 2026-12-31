import { useState } from 'react';
import {
  BookOpen,
  Crown,
  Lock,
  RotateCcw,
  Sparkles,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_RACES,
  ALL_TRAINER_CLASSES,
  CreatureSpecimen,
  getMaxTalentPoints,
  RaceId,
  TRAINER_CLASSES,
  TrainerClassId,
} from '../shared/gameData';
import { MonsterCard } from '../shared/MonsterPortrait';

interface TrainerHallModalProps {
  activeClass: TrainerClassId;
  talentsByClass: Record<TrainerClassId, [number, number, number]>;
  relayMaxStage: number;
  roster: CreatureSpecimen[];
  teamUids: string[];
  onSelectClass: (cls: TrainerClassId) => void;
  onUpdateTalents: (cls: TrainerClassId, nextRanks: [number, number, number]) => void;
  onUpdateTeamUids: (nextTeamUids: string[]) => void;
  onToggleLock: (uid: string) => void;
  onOpenBestiaryFor: (uid: string) => void;
  onClose: () => void;
}

export function TrainerHallModal({
  activeClass,
  talentsByClass,
  relayMaxStage,
  roster,
  teamUids,
  onSelectClass,
  onUpdateTalents,
  onUpdateTeamUids,
  onToggleLock,
  onOpenBestiaryFor,
  onClose,
}: TrainerHallModalProps) {
  const [tab, setTab] = useState<'classes' | 'team'>('classes');
  const [raceFilter, setRaceFilter] = useState<RaceId | 'ALL'>('ALL');
  const [selectedCardUid, setSelectedCardUid] = useState<string>(
    teamUids[0] ?? roster[0]?.uid ?? ''
  );

  const def = TRAINER_CLASSES[activeClass];
  const ranks = talentsByClass[activeClass] ?? [0, 0, 0];
  const maxPoints = getMaxTalentPoints(relayMaxStage);
  const spentPoints = ranks[0] + ranks[1] + ranks[2];
  const remainingPoints = Math.max(0, maxPoints - spentPoints);

  const handleAddRank = (branchIdx: 0 | 1 | 2) => {
    if (remainingPoints <= 0 || ranks[branchIdx] >= 3) return;
    const next: [number, number, number] = [...ranks] as [number, number, number];
    next[branchIdx] += 1;
    onUpdateTalents(activeClass, next);
  };

  const handleResetTalents = () => {
    onUpdateTalents(activeClass, [0, 0, 0]);
  };

  const handleAssignToTeamSlot = (slotIdx: number, uid: string) => {
    const next = [...teamUids];
    const existingIdx = next.indexOf(uid);
    if (existingIdx !== -1 && existingIdx !== slotIdx) {
      const temp = next[slotIdx];
      next[slotIdx] = uid;
      if (temp) next[existingIdx] = temp;
    } else {
      next[slotIdx] = uid;
    }
    const deduped = Array.from(new Set(next.filter(Boolean))).slice(0, 3);
    while (deduped.length < Math.min(3, roster.length)) {
      const fallback = roster.find((m) => !deduped.includes(m.uid));
      if (!fallback) break;
      deduped.push(fallback.uid);
    }
    onUpdateTeamUids(deduped);
  };

  const filteredRoster =
    raceFilter === 'ALL'
      ? roster
      : roster.filter(
          (m) => m.primaryRace === raceFilter || m.secondaryRace === raceFilter
        );

  const selectedCreature =
    roster.find((m) => m.uid === selectedCardUid) ?? roster[0];

  return (
    <div
      className="pb-safe fixed inset-0 z-50 flex flex-col justify-between bg-black/86 px-2.5 pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Halle der Gesegneten: 6 Klassen, Skilltree und 3er-Kampfteam"
    >
      <div className="parchment-sheet mx-auto flex h-full max-h-full w-full max-w-lg flex-col overflow-hidden border-[3px] border-[#16110b] p-3.5 text-[#1d160e]">
        {/* Header + 2-Tab Switch */}
        <div className="shrink-0 border-b-2 border-[#231a10] pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold text-[#140f0a] sm:text-base">
                Halle der Gesegneten
              </h2>
              <p className="truncate text-xs italic text-[#3b2e1e]">
                Zweite Gabe der abtrünnigen Himmelswesen · Klassen &amp; 3er-Aufstellung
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

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setTab('classes')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 border-2 border-[#140f0a] px-2 py-1 font-display text-xs font-bold whitespace-nowrap ${
                tab === 'classes'
                  ? 'bg-[#221a12] text-[#fde68a]'
                  : 'bg-[#b7a17b] text-[#241a10]'
              }`}
            >
              <Crown className="h-3.5 w-3.5 shrink-0" />
              <span>6 Klassen &amp; Skilltree</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('team')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 border-2 border-[#140f0a] px-2 py-1 font-display text-xs font-bold whitespace-nowrap ${
                tab === 'team'
                  ? 'bg-[#221a12] text-[#fde68a]'
                  : 'bg-[#b7a17b] text-[#241a10]'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>3er-Team ({roster.length})</span>
            </button>
          </div>
        </div>

        {tab === 'classes' ? (
          <>
            {/* 6 Trainer Class Selector Grid */}
            <div className="mt-2 grid shrink-0 grid-cols-3 gap-1.5">
              {ALL_TRAINER_CLASSES.map((cls) => {
                const isSelected = cls.id === activeClass;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => onSelectClass(cls.id)}
                    className={`flex min-h-[42px] items-center justify-center gap-1 border-2 px-2 py-1 font-display text-xs font-bold whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'border-[#140f0a] bg-[#221a12] text-[#fde68a]'
                        : 'border-[#3b2e1e]/60 bg-[#b8a27c] text-[#1d160e]'
                    }`}
                  >
                    {isSelected && <Crown className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />}
                    <span>{cls.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Class Details, 3 Skills & 3-Branch Parchment Talent Tree */}
            <div className="mt-2.5 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
              {/* Class Identity Box */}
              <div className="border-2 border-[#231a10] bg-[#b9a37d] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#140f0a]">
                    {def.name}
                  </h3>
                  <span className="text-[10.5px] font-semibold text-[#5c2d16]">
                    {def.roleTag}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-[#2d2216]">
                  {def.description}
                </p>
              </div>

              {/* 3 Tactical Support Skills */}
              <div>
                <p className="font-display text-xs font-bold text-[#140f0a]">
                  Taktik-Fähigkeiten im 3v3-Kampf:
                </p>
                <div className="mt-1 space-y-1.5">
                  {def.skills.map((sk) => (
                    <div
                      key={sk.id}
                      className="border border-[#3b2e1e]/60 bg-[#bda782] px-2.5 py-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#140f0a]">
                          {sk.name}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-[#16383a]">
                          {sk.cooldown === 0 ? 'Basis (CD 0)' : `Abklingzeit ${sk.cooldown} Rd.`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#352819]">{sk.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3-Branch Parchment Talent Tree with Free Respec */}
              <div className="border-t-2 border-[#231a10] pt-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-xs font-bold text-[#140f0a]">
                      Klassen-Skilltree der Abtrünnigen
                    </p>
                    <p className="font-mono text-[10.5px] text-[#3b2e1e]">
                      Verfügbare Punkte: {remainingPoints} / {maxPoints} (mehr durch Relais-Stufen)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetTalents}
                    className="flex min-h-[36px] items-center gap-1 border-2 border-[#140f0a] bg-[#261c12] px-2.5 py-1 font-display text-[10.5px] font-bold text-[#efe3c8] whitespace-nowrap active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>Umskillen (0 Kosten)</span>
                  </button>
                </div>

                <div className="mt-2 space-y-1.5">
                  {def.branches.map((branch, idx) => {
                    const bIdx = idx as 0 | 1 | 2;
                    const rank = ranks[bIdx];
                    return (
                      <div
                        key={branch.title}
                        className="flex items-center justify-between gap-2 border-2 border-[#231a10] bg-[#b59e77] p-2"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-xs font-bold text-[#140f0a]">
                            Zweig {idx + 1}: {branch.title} ({rank}/3)
                          </p>
                          <p className="text-[11px] text-[#352819]">
                            Pro Rang: {branch.bonusPerRank}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={remainingPoints <= 0 || rank >= 3}
                          onClick={() => handleAddRank(bIdx)}
                          className="flex min-h-[38px] shrink-0 items-center gap-1 border-2 border-[#140f0a] bg-[#19423d] px-2.5 py-1 font-display text-[11px] font-bold text-[#dffaf3] whitespace-nowrap active:scale-95 disabled:opacity-40"
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>{rank >= 3 ? 'MAX' : '+1 Rang'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* 3-MONSTER COMBAT SQUAD & COLLECTION MANAGEMENT */
          <div className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="shrink-0 border-b border-[#3b2e1e]/40 pb-2">
              <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#352819]">
                <span className="font-display font-bold text-[#140f0a]">
                  Aktive 3er-Kampfaufstellung
                </span>
                <span>MEC&gt;NAT&gt;PFL&gt;INS&gt;BIO&gt;UNT · HIM⚔️DÄM</span>
              </div>
              <div className="grid grid-cols-3 place-items-center gap-2 border-2 border-[#7c6137] bg-[#140f0b] p-2 shadow-inner">
                {[0, 1, 2].map((slotIdx) => {
                  const mon = roster.find((m) => m.uid === teamUids[slotIdx]);
                  return mon ? (
                    <MonsterCard
                      key={`team_${slotIdx}_${mon.uid}`}
                      specimen={mon}
                      size="xs"
                      selected={selectedCardUid === mon.uid}
                      teamSlotIndex={slotIdx + 1}
                      onClick={() => setSelectedCardUid(mon.uid)}
                    />
                  ) : (
                    <div
                      key={`empty_${slotIdx}`}
                      className="flex aspect-[100/138] w-full max-w-[96px] flex-col items-center justify-center border border-dashed border-[#8f6f3e]/70 bg-[#1a130d] text-center font-display text-[10px] font-bold text-[#cbb489]"
                    >
                      <span>Slot T{slotIdx + 1}</span>
                      <span className="mt-0.5 font-mono text-[8.5px] font-normal text-[#8f7852]">
                        Leer
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedCreature && (
              <div className="mt-1.5 flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-[#3b2e1e]/40 pb-1.5">
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold text-[#140f0a]">
                    {selectedCreature.name} · {selectedCreature.stars}★
                    {selectedCreature.awakening > 0 ? `+${selectedCreature.awakening}` : ''}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#352819]">
                    {selectedCreature.maxHp} LP · {selectedCreature.atk} ATK ·{' '}
                    {selectedCreature.passiveCore.name}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAssignToTeamSlot(idx, selectedCreature.uid)}
                      className={`min-h-[34px] border border-[#140f0a] px-2 py-1 font-mono text-[10px] font-bold whitespace-nowrap ${
                        teamUids[idx] === selectedCreature.uid
                          ? 'bg-[#19423d] text-[#dffaf3]'
                          : 'bg-[#261c12] text-[#efe3c8]'
                      }`}
                    >
                      T{idx + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onToggleLock(selectedCreature.uid)}
                    aria-label="Karte vor Altar-Opferung sperren oder entsperren"
                    className="flex h-[34px] w-[34px] items-center justify-center border border-[#140f0a] bg-[#b59f79] text-[#140f0a]"
                  >
                    {selectedCreature.locked ? (
                      <Lock className="h-3.5 w-3.5 text-[#7f1d1d]" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBestiaryFor(selectedCreature.uid)}
                    className="flex min-h-[34px] items-center gap-1 border border-[#140f0a] bg-[#221a12] px-2 py-1 font-display text-[10px] font-bold text-[#fde68a] whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Studie</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-1.5 flex shrink-0 gap-1 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setRaceFilter('ALL')}
                className={`shrink-0 border border-[#231a10] px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                  raceFilter === 'ALL' ? 'bg-[#221a12] text-[#efe3c8]' : 'bg-[#b7a17b]'
                }`}
              >
                Alle ({roster.length})
              </button>
              {ALL_RACES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRaceFilter(r)}
                  className={`shrink-0 border border-[#231a10] px-2 py-0.5 font-display text-[10px] font-bold whitespace-nowrap ${
                    raceFilter === r ? 'bg-[#221a12] text-[#efe3c8]' : 'bg-[#b7a17b]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="mt-1.5 grid min-h-0 flex-1 grid-cols-3 place-items-center gap-2 overflow-y-auto pr-0.5 sm:grid-cols-4">
              {filteredRoster.map((mon) => {
                const tIdx = teamUids.indexOf(mon.uid);
                return (
                  <MonsterCard
                    key={mon.uid}
                    specimen={mon}
                    size="sm"
                    selected={selectedCardUid === mon.uid}
                    teamSlotIndex={tIdx >= 0 ? tIdx + 1 : undefined}
                    onClick={() => setSelectedCardUid(mon.uid)}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
