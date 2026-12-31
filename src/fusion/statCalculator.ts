import { AttackDef, PassiveCoreDef, RaceId } from '../shared/gameData';

export type StatKey = 'hp' | 'atk' | 'def' | 'spd';

export interface RaceFlavorProfile {
  race: RaceId;
  primaryStat: StatKey;
  primaryStatLabel: string;
  accentHex: string;
  setThemeName: string;
}

export const RACE_FLAVOR_PROFILES: Record<RaceId, RaceFlavorProfile> = {
  [RaceId.Natuerlich]: {
    race: RaceId.Natuerlich,
    primaryStat: 'spd',
    primaryStatLabel: 'SPD',
    accentHex: '#84cc16',
    setThemeName: 'Wildinstinkt',
  },
  [RaceId.Insekt]: {
    race: RaceId.Insekt,
    primaryStat: 'spd',
    primaryStatLabel: 'SPD',
    accentHex: '#a3e635',
    setThemeName: 'Schwarm-Takt',
  },
  [RaceId.Pflanzlich]: {
    race: RaceId.Pflanzlich,
    primaryStat: 'hp',
    primaryStatLabel: 'LP',
    accentHex: '#34d399',
    setThemeName: 'Wurzelkraft',
  },
  [RaceId.Mechanisch]: {
    race: RaceId.Mechanisch,
    primaryStat: 'def',
    primaryStatLabel: 'DEF',
    accentHex: '#f59e0b',
    setThemeName: 'Dampfpanzer',
  },
  [RaceId.Untot]: {
    race: RaceId.Untot,
    primaryStat: 'def',
    primaryStatLabel: 'DEF',
    accentHex: '#a78bfa',
    setThemeName: 'Gruft-Bastion',
  },
  [RaceId.Biohacked]: {
    race: RaceId.Biohacked,
    primaryStat: 'atk',
    primaryStatLabel: 'ATK',
    accentHex: '#2dd4bf',
    setThemeName: 'Mutagen-Schub',
  },
  [RaceId.Aquatisch]: {
    race: RaceId.Aquatisch,
    primaryStat: 'hp',
    primaryStatLabel: 'LP',
    accentHex: '#38bdf8',
    setThemeName: 'Tiefsee-Druck',
  },
  [RaceId.Drakonisch]: {
    race: RaceId.Drakonisch,
    primaryStat: 'atk',
    primaryStatLabel: 'ATK',
    accentHex: '#fb923c',
    setThemeName: 'Drachenglut',
  },
  [RaceId.Himmlisch]: {
    race: RaceId.Himmlisch,
    primaryStat: 'def',
    primaryStatLabel: 'DEF',
    accentHex: '#fde68a',
    setThemeName: 'Gloriolen-Wacht',
  },
  [RaceId.Daemonisch]: {
    race: RaceId.Daemonisch,
    primaryStat: 'atk',
    primaryStatLabel: 'ATK',
    accentHex: '#f43f5e',
    setThemeName: 'Abgrund-Pakt',
  },
};

export interface ActiveRaceSetBonus {
  race: RaceId;
  count: 2 | 3 | 4;
  tierLabel: '2er-Set' | '3er-Set' | '4er-Set';
  themeName: string;
  allStatsPct: number;
  specialtyStat: StatKey;
  specialtyPct: number;
  hpPct: number;
  atkPct: number;
  defPct: number;
  spdPct: number;
  summary: string;
}

export interface ChimeraRaceSetComputation {
  raceCounts: Partial<Record<RaceId, number>>;
  activeSets: ActiveRaceSetBonus[];
  purebloodExtraPct: number;
  totalPctByStat: Record<StatKey, number>;
  /** Effective average percentage bonus across LP/ATK/DEF/SPD for headline displays */
  headlineBonusPct: number;
  synergyLabel: string;
}

/**
 * Race Set Tiers (Rassen-Set-Boni bei 2, 3 oder 4 Teilen derselben Rasse):
 * - 2 Teile derselben Rasse: +5 % LP/ATK/DEF/SPD + 4 % Rassen-Schwerpunkt
 * - 3 Teile derselben Rasse: +10 % LP/ATK/DEF/SPD + 8 % Rassen-Schwerpunkt
 * - 4 Teile derselben Rasse: +16 % LP/ATK/DEF/SPD + 12 % Rassen-Schwerpunkt
 * - Reinform (alle 4 Teile vom selben Ur-Wesen): zusätzlich +5 % auf alle Werte
 * - 2+2 Doppel-Set: beide 2er-Sets greifen kumulativ!
 */
const SET_TIER_CONFIG: Record<
  2 | 3 | 4,
  { tierLabel: '2er-Set' | '3er-Set' | '4er-Set'; allStatsPct: number; specialtyPct: number }
> = {
  2: { tierLabel: '2er-Set', allStatsPct: 5, specialtyPct: 4 },
  3: { tierLabel: '3er-Set', allStatsPct: 10, specialtyPct: 8 },
  4: { tierLabel: '4er-Set', allStatsPct: 16, specialtyPct: 12 },
};

export const PUREBLOOD_EXTRA_BONUS_PCT = 5;

export function computeRaceSetBonuses(
  equippedRaces: RaceId[],
  isPureblood: boolean
): ChimeraRaceSetComputation {
  const raceCounts: Partial<Record<RaceId, number>> = {};
  for (const r of equippedRaces) {
    raceCounts[r] = (raceCounts[r] ?? 0) + 1;
  }

  const activeSets: ActiveRaceSetBonus[] = [];
  const totalPctByStat: Record<StatKey, number> = {
    hp: 0,
    atk: 0,
    def: 0,
    spd: 0,
  };

  const sortedEntries = (Object.entries(raceCounts) as Array<[RaceId, number]>).sort(
    (a, b) => b[1] - a[1]
  );

  for (const [race, count] of sortedEntries) {
    if (count < 2) continue;
    const clampedCount = Math.min(4, count) as 2 | 3 | 4;
    const cfg = SET_TIER_CONFIG[clampedCount];
    const flavor = RACE_FLAVOR_PROFILES[race];

    const hpPct = cfg.allStatsPct + (flavor.primaryStat === 'hp' ? cfg.specialtyPct : 0);
    const atkPct = cfg.allStatsPct + (flavor.primaryStat === 'atk' ? cfg.specialtyPct : 0);
    const defPct = cfg.allStatsPct + (flavor.primaryStat === 'def' ? cfg.specialtyPct : 0);
    const spdPct = cfg.allStatsPct + (flavor.primaryStat === 'spd' ? cfg.specialtyPct : 0);

    totalPctByStat.hp += hpPct;
    totalPctByStat.atk += atkPct;
    totalPctByStat.def += defPct;
    totalPctByStat.spd += spdPct;

    activeSets.push({
      race,
      count: clampedCount,
      tierLabel: cfg.tierLabel,
      themeName: flavor.setThemeName,
      allStatsPct: cfg.allStatsPct,
      specialtyStat: flavor.primaryStat,
      specialtyPct: cfg.specialtyPct,
      hpPct,
      atkPct,
      defPct,
      spdPct,
      summary: `${clampedCount}/4 ${race} (${cfg.tierLabel}: +${cfg.allStatsPct} % Alle, +${cfg.specialtyPct} % ${flavor.primaryStatLabel})`,
    });
  }

  const purebloodExtraPct = isPureblood ? PUREBLOOD_EXTRA_BONUS_PCT : 0;
  if (purebloodExtraPct > 0) {
    totalPctByStat.hp += purebloodExtraPct;
    totalPctByStat.atk += purebloodExtraPct;
    totalPctByStat.def += purebloodExtraPct;
    totalPctByStat.spd += purebloodExtraPct;
  }

  const headlineBonusPct = Math.round(
    (totalPctByStat.hp +
      totalPctByStat.atk +
      totalPctByStat.def +
      totalPctByStat.spd) /
      4
  );

  let synergyLabel: string;
  if (isPureblood && activeSets[0]) {
    synergyLabel = `REINFORM · 4/4 ${activeSets[0].race} (+${activeSets[0].allStatsPct + purebloodExtraPct} % Alle · +${activeSets[0].specialtyPct} % ${RACE_FLAVOR_PROFILES[activeSets[0].race].primaryStatLabel})`;
  } else if (activeSets.length === 2) {
    synergyLabel = `Doppel-Set: 2/4 ${activeSets[0].race} + 2/4 ${activeSets[1].race} (+10 % Alle)`;
  } else if (activeSets.length === 1) {
    const s = activeSets[0];
    const flavor = RACE_FLAVOR_PROFILES[s.race];
    synergyLabel = `${s.count}/4 ${s.race}-Set (+${s.allStatsPct} % Alle · +${s.specialtyPct} % ${flavor.primaryStatLabel})`;
  } else {
    synergyLabel = '4-Rassen-Chimäre (0 Set-Boni)';
  }

  return {
    raceCounts,
    activeSets,
    purebloodExtraPct,
    totalPctByStat,
    headlineBonusPct,
    synergyLabel,
  };
}

export interface ComputedChimeraStatsBreakdown {
  baseStats: Record<StatKey, number>;
  finalStats: Record<StatKey, number>;
  critChance: number;
  raceSet: ChimeraRaceSetComputation;
  attack1: AttackDef;
  attack2: AttackDef;
  passiveCore: PassiveCoreDef;
}
