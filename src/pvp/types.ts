import type { CreatureSpecimen, RaceId } from '../shared/gameData';

export type PvpRankTier =
  | 'Aschen-Novize'
  | 'Glut-Wächter'
  | 'Schmiede-Champion'
  | 'Runen-Kriegsherr'
  | 'Aschenwald-Legende';

export interface PvpOpponentEntry {
  opponentId: string;
  trainerName: string;
  rankTier: PvpRankTier;
  rating: number;
  dominantRace: RaceId;
  powerScore: number;
  defenseTeam: CreatureSpecimen[];
}

export interface PvpSeasonState {
  seasonId: string;
  playerRating: number;
  rankTier: PvpRankTier;
  wins: number;
  losses: number;
  defenseTeamUids: string[];
}
