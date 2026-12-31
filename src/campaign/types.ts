import type { PoiId, RaceId } from '../shared/gameData';

export interface CampaignProgressSnapshot {
  relayMaxStage: number;
  factionStages: Record<RaceId, number>;
  totalVictories: number;
  claimedChronicleIds: string[];
}

export interface CampaignHubNavigation {
  activePoi: PoiId | null;
  onSelectPoi: (poi: PoiId) => void;
}
