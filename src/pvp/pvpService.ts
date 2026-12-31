import { ALL_RACES, BattleEncounterConfig, CreatureSpecimen, RaceId } from '../shared/gameData';
import {
  BASE_PART_CATALOG,
  BodyZoneId,
  computeForgedPreviewFromEquippedParts,
  createForgedChimeraSpecimen,
} from '../fusion/partCatalog';
import type { PvpOpponentEntry, PvpRankTier } from './types';

const RIVAL_NAMES = [
  'Kaelen Gluthand',
  'Vespera Moosklinge',
  'Torin Dampfschmied',
  'Sera Knochenbanner',
  'Orlov Tiefseewacht',
];

export function resolvePvpRankTier(rating: number): PvpRankTier {
  if (rating >= 2200) return 'Aschenwald-Legende';
  if (rating >= 1800) return 'Runen-Kriegsherr';
  if (rating >= 1450) return 'Schmiede-Champion';
  if (rating >= 1150) return 'Glut-Wächter';
  return 'Aschen-Novize';
}

export function computeTeamPowerScore(team: CreatureSpecimen[]): number {
  return team.reduce(
    (sum, mon) =>
      sum + Math.round(mon.maxHp * 0.45 + mon.atk * 3.1 + mon.def * 2.4 + mon.speed * 1.9),
    0
  );
}

function buildDeterministicPvpChimera(
  seed: number,
  raceHint: RaceId,
  uid: string
): CreatureSpecimen {
  const pickForZone = (zone: BodyZoneId, offset: number): string => {
    const raceParts = BASE_PART_CATALOG.filter(
      (p) => p.zone === zone && p.race === raceHint
    );
    const pool =
      raceParts.length > 0
        ? raceParts
        : BASE_PART_CATALOG.filter((p) => p.zone === zone);
    return pool[(seed + offset) % pool.length].partId;
  };

  const equipped: Record<BodyZoneId, string> = {
    head: pickForZone('head', 1),
    torso: pickForZone('torso', 2),
    arms: pickForZone('arms', 3),
    legs: pickForZone('legs', 4),
  };

  const preview = computeForgedPreviewFromEquippedParts(equipped, {})!;
  return createForgedChimeraSpecimen({
    uid,
    pngDataUrl: '',
    equipped,
    preview,
  });
}

/**
 * Generates local PvP sparring opponents from the 256-part catalog & Race Set Bonuses
 * (0 network calls — ready to swap with real backend matchmaking in future PvP tickets).
 */
export function buildLocalPvpMatchmakingPool(
  playerRating = 1200
): PvpOpponentEntry[] {
  return RIVAL_NAMES.map((trainerName, idx) => {
    const rating = Math.max(950, playerRating + (idx - 2) * 95);
    const dominantRace = ALL_RACES[(idx * 2) % ALL_RACES.length];
    const secondaryRace = ALL_RACES[(idx * 2 + 3) % ALL_RACES.length];
    const defenseTeam: CreatureSpecimen[] = [
      buildDeterministicPvpChimera(idx * 7 + 1, dominantRace, `pvp_opp_${idx}_0`),
      buildDeterministicPvpChimera(idx * 7 + 3, dominantRace, `pvp_opp_${idx}_1`),
      buildDeterministicPvpChimera(idx * 7 + 5, secondaryRace, `pvp_opp_${idx}_2`),
    ];

    return {
      opponentId: `pvp_rival_${idx + 1}`,
      trainerName,
      rankTier: resolvePvpRankTier(rating),
      rating,
      dominantRace,
      powerScore: computeTeamPowerScore(defenseTeam),
      defenseTeam,
    };
  });
}

export function buildPvpBattleEncounter(
  opponent: PvpOpponentEntry
): BattleEncounterConfig {
  return {
    mode: 'relay',
    stage: Math.max(1, Math.round((opponent.rating - 900) / 100)),
    title: `PvP-Arena · ${opponent.trainerName} (${opponent.rankTier})`,
    enemies: opponent.defenseTeam,
    rewards: {
      essence: 180,
      ashScrolls: 2,
      astralScrolls: 0,
      phenotypeSeals: 1,
    },
  };
}
