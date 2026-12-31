import type {
  BattleEncounterConfig,
  CreatureSpecimen,
  TrainerClassId,
} from '../shared/gameData';

export type CombatMode = 'relay' | 'faction' | 'pvp';

export interface CombatSessionRequest {
  encounter: BattleEncounterConfig;
  allyTeam: CreatureSpecimen[];
  trainerClass: TrainerClassId;
  trainerTalents: [number, number, number];
  autoFarm: boolean;
}

export interface CombatResultSummary {
  won: boolean;
  mode: CombatMode;
  stage: number;
  turnsTaken: number;
  survivingAllies: number;
}
