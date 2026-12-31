import { useMemo } from 'react';
import { Shield, Swords, Trophy, X } from 'lucide-react';
import type { BattleEncounterConfig, CreatureSpecimen } from '../shared/gameData';
import { ChimeraLayerCanvas } from '../fusion/ChimeraLayerCanvas';
import {
  buildLocalPvpMatchmakingPool,
  buildPvpBattleEncounter,
  computeTeamPowerScore,
  resolvePvpRankTier,
} from './pvpService';

export interface PvpArenaModalProps {
  playerTeam: CreatureSpecimen[];
  playerRating?: number;
  onStartPvpEncounter: (encounter: BattleEncounterConfig) => void;
  onClose: () => void;
}

/**
 * Prepared PvP Arena Lobby Module (`/pvp`) for upcoming asynchronous PvP & Ranked Season tickets.
 * Renders rival Chimera squads directly via the local 2D Layer Canvas (0 API calls).
 */
export function PvpArenaModal({
  playerTeam,
  playerRating = 1200,
  onStartPvpEncounter,
  onClose,
}: PvpArenaModalProps) {
  const opponents = useMemo(
    () => buildLocalPvpMatchmakingPool(playerRating),
    [playerRating]
  );
  const playerPower = useMemo(
    () => computeTeamPowerScore(playerTeam),
    [playerTeam]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PvP-Arena"
      className="fixed inset-0 z-[9700] flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col border-2 border-[#c9a96e] bg-[#10161a] text-[#efe3c8] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#7d643d]/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-[#fbbf24]" />
            <div>
              <h2 className="font-display text-sm font-bold tracking-wider text-[#fde68a] sm:text-base">
                ASCHENWALD PvP-ARENA (MODUL VORBEREITET)
              </h2>
              <p className="font-mono text-[10.5px] text-[#cbb78f]">
                Rang: {resolvePvpRankTier(playerRating)} ({playerRating} Pkt.) ·
                Dein Team-Power: {playerPower}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="PvP-Arena schließen"
            className="flex h-9 w-9 items-center justify-center border border-[#7d643d] bg-[#182026] text-[#ebd096] hover:text-[#fff3cf]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 overflow-y-auto p-3.5">
          {opponents.map((opp) => (
            <div
              key={opp.opponentId}
              className="flex flex-wrap items-center justify-between gap-3 border border-[#7d643d]/70 bg-[#151d23] p-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex gap-1">
                  {opp.defenseTeam.map((mon) => (
                    <div
                      key={mon.uid}
                      className="h-12 w-12 overflow-hidden border border-[#9b7a45] bg-[#110c08]"
                    >
                      {mon.forgedPartIds ? (
                        <ChimeraLayerCanvas
                          partIds={mon.forgedPartIds}
                          accentRace={mon.primaryRace}
                          includeFrame={false}
                          animated={false}
                          className="h-full w-full object-contain"
                        />
                      ) : null}
                    </div>
                  ))}
                </div>
                <div>
                  <p className="font-display text-xs font-bold text-[#fde68a]">
                    {opp.trainerName}
                  </p>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] text-[#cbb78f]">
                    <Trophy className="h-3 w-3 text-[#fbbf24]" />
                    <span>
                      {opp.rankTier} · {opp.rating} Pkt.
                    </span>
                    <Shield className="ml-1 h-3 w-3 text-[#38bdf8]" />
                    <span>Power {opp.powerScore}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={playerTeam.length === 0}
                onClick={() =>
                  onStartPvpEncounter(buildPvpBattleEncounter(opp))
                }
                className="min-h-[36px] border border-[#e5c278] bg-gradient-to-b from-[#6e4f1f] to-[#34220a] px-3 font-display text-[11px] font-bold tracking-wide text-[#fff3cf] shadow hover:brightness-110 active:scale-95 disabled:opacity-40"
              >
                Herausfordern (3v3)
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
