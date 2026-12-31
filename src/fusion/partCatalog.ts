import {
  AttackDef,
  CreatureSpecimen,
  normalizeLegacyRace,
  PassiveCoreDef,
  PassiveEffectType,
  RaceId,
} from '../shared/gameData';
import { getBundledPartManifestEntry } from './gameAssetsLoader';
import {
  ActiveRaceSetBonus,
  computeRaceSetBonuses,
  StatKey,
} from './statCalculator';

export type BodyZoneId = 'head' | 'torso' | 'arms' | 'legs';

export const ALL_BODY_ZONES: readonly BodyZoneId[] = [
  'head',
  'torso',
  'arms',
  'legs',
] as const;

export const ZONE_SHORT_LABELS: Record<BodyZoneId, string> = {
  head: 'KOPF',
  torso: 'RUMPF',
  arms: 'ARME',
  legs: 'BEINE',
};

export const ZONE_GERMAN_NAMES: Record<BodyZoneId, string> = {
  head: 'Kopf',
  torso: 'Rumpf',
  arms: 'Arme',
  legs: 'Beine',
};

export const MAX_PART_LEVEL = 10;
export const PART_LEVEL_STAT_BONUS = 0.08; // +8% slot stats per duplicate level

export interface CharacterBaseStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  headPower: number;
  armsPower: number;
}

export interface UrCharacterBlueprint {
  archetypeId: string;
  raceSlug: string;
  archetypeName: string;
  namePrefix: string;
  nameNoun: string;
  race: RaceId;
  baseStars: 3 | 4 | 5;
  stats: CharacterBaseStats;
  partNames: Record<BodyZoneId, string>;
  skillHead: string;
  headSummary: string;
  headExtra: Partial<AttackDef>;
  passiveTorso: string;
  passiveSummary: string;
  passiveType: PassiveEffectType;
  passiveValue: number;
  skillArms: string;
  armsSummary: string;
  armsExtra: Partial<AttackDef>;
  traitLegs: string;
  materialIdentity: string;
  visuals: Record<BodyZoneId, string>;
}

export interface BasePartDefinition {
  partId: string; // e.g. `part_natuerlich_head_loewe`
  archetypeId: string;
  archetypeName: string;
  partName: string;
  race: RaceId;
  zone: BodyZoneId;
  baseStars: 3 | 4 | 5;
  skillOrPassive: string;
  visualPrompt: string;
}

export interface OwnedPartEntry {
  partId: string;
  unlocked: boolean;
  copies: number;
  stars: 3 | 4 | 5;
  level: number; // 0..10
  isAiGenerated: boolean;
  updatedAt: number;
}

export type OwnedPartsMap = Record<string, OwnedPartEntry>;

// ============================================================================
// 8 RASSEN × 8 UR-CHARAKTERE = 64 UR-WESEN (256 BASIS-KÖRPERTEILE)
// Pro Rasse exakt: 3× 3★, 3× 4★, 2× 5★
// ============================================================================

export const UR_CHARACTER_CATALOG: readonly UrCharacterBlueprint[] = [
  // ==========================================================================
  // 1. NATÜRLICH (Wildtiere: 3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'fuchs',
    raceSlug: 'natuerlich',
    archetypeName: 'Fuchs',
    namePrefix: 'List',
    nameNoun: 'Fuchs',
    race: RaceId.Natuerlich,
    baseStars: 3,
    stats: { hp: 310, atk: 54, def: 26, spd: 38, critRate: 19, headPower: 33, armsPower: 40 },
    partNames: {
      head: 'Rotfuchs-Späherschädel',
      torso: 'Dornenpelz-Fuchsrumpf',
      arms: 'Schattenpfoten-Krallen',
      legs: 'Buschschweif-Sprungläufe',
    },
    skillHead: 'Kehlfang-Listbiss',
    headSummary: 'Blitzschneller Kehlbiss mit erhöhter Krit-Präzision',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Waldschatten-Instinkt',
    passiveSummary: '+18 % Initiative-Schub nach feindlichen Angriffen',
    passiveType: 'counter_haste',
    passiveValue: 18,
    skillArms: 'Reißkrallen-Finte',
    armsSummary: 'Doppelter Krallenstreich durch Rüstungslücken',
    armsExtra: { defBreakTurns: 1 },
    traitLegs: 'Fuchssprung-Reflex',
    materialIdentity: 'vibrant russet-orange and cream forest fox fur with clean dark-leather scout straps',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: clever alert red-and-cream forest fox head with tall pointed ears, bright amber eyes, and calm closed muzzle',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sleek russet-orange fox fur chest with fluffy cream ruff and neat dark-leather scout harness',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): agile black-stockinged vulpine forearms with neat dark claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: swift digitigrade russet fox hindlegs and lush white-tipped brush tail',
    },
  },
  {
    archetypeId: 'zebra',
    raceSlug: 'natuerlich',
    archetypeName: 'Zebra',
    namePrefix: 'Steppen',
    nameNoun: 'Zebra',
    race: RaceId.Natuerlich,
    baseStars: 3,
    stats: { hp: 338, atk: 51, def: 30, spd: 35, critRate: 14, headPower: 32, armsPower: 39 },
    partNames: {
      head: 'Aschestreifen-Hengstkopf',
      torso: 'Streifenfell-Kriegsrumpf',
      arms: 'Eisenhuf-Vorderläufe',
      legs: 'Donnersteppen-Hinterhufe',
    },
    skillHead: 'Steppenhengst-Kopfnuss',
    headSummary: 'Wuchtiger Schädelstoß, der Gegner kurz aus dem Takt bringt',
    headExtra: { defBreakTurns: 1 },
    passiveTorso: 'Flimmerstreifen-Tarnung',
    passiveSummary: '+17 % Tempo-Reaktion durch irritierendes Streifenmuster',
    passiveType: 'counter_haste',
    passiveValue: 17,
    skillArms: 'Doppelhuf-Trittschlag',
    armsSummary: 'Zerschmetternder Vorderhuf-Schlag',
    armsExtra: { selfShield: 20 },
    traitLegs: 'Galopp-Ausdauer',
    materialIdentity: 'crisp ivory-white and obsidian-black striped wild plains zebra coat with proud upright mane and zero nose-rings or scars',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: proud free plains zebra head with crisp black-and-white stripes, upright mohawk mane, calm dark eyes, and closed muzzle',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: athletic black-and-white striped equine torso with simple woven savanna chest-band',
      arms: 'ISOLATED 3/4-RIGHT FORELIMBS (BACK & FRONT): sleek striped equine forelimbs ending in polished dark hooves',
      legs: 'ISOLATED 3/4-RIGHT CENTAUR LOWER BODY ONLY: proud 3/4-right striped wild zebra quadruped centaur body with clean hooves and flowing tail',
    },
  },
  {
    archetypeId: 'giraffe',
    raceSlug: 'natuerlich',
    archetypeName: 'Giraffe',
    namePrefix: 'Hochhals',
    nameNoun: 'Giraffe',
    race: RaceId.Natuerlich,
    baseStars: 3,
    stats: { hp: 356, atk: 52, def: 32, spd: 29, critRate: 15, headPower: 35, armsPower: 40 },
    partNames: {
      head: 'Kronenhorn-Langhalskopf',
      torso: 'Fleckenpanzer-Hochrumpf',
      arms: 'Peitschenhuf-Schwingarme',
      legs: 'Savannen-Stelzenläufe',
    },
    skillHead: 'Himmelshals-Pendelhieb',
    headSummary: 'Peitschender Schädel-Schwung mit Knochenzapfen',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Wachturm-Überblick',
    passiveSummary: '+18 % Konter-Bereitschaft dank hohem Überblick',
    passiveType: 'counter_haste',
    passiveValue: 18,
    skillArms: 'Stelzenhuf-Zerschmetterer',
    armsSummary: 'Weitreichender Hufhieb von oben herab',
    armsExtra: { selfHeal: 18 },
    traitLegs: 'Weitschritt-Stelzen',
    materialIdentity: 'warm golden-ochre hide with rich chestnut polygons, smooth ivory-tipped ossicones, and zero spikes or rust plates',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: graceful serene giraffe head with gentle dark-lashed eyes, smooth ossicone horns, and calm closed muzzle',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: tall graceful golden-spotted savanna hide torso with light woven bronze-thread collar',
      arms: 'ISOLATED 3/4-RIGHT FORELIMBS (BACK & FRONT): slender spotted savanna forelimbs ending in neat cloven hooves',
      legs: 'ISOLATED 3/4-RIGHT CENTAUR LOWER BODY ONLY: graceful 3/4-right spotted giraffe quadruped centaur body with long slender legs',
    },
  },
  {
    archetypeId: 'schlange',
    raceSlug: 'natuerlich',
    archetypeName: 'Schlange',
    namePrefix: 'Vipern',
    nameNoun: 'Schlange',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: { hp: 344, atk: 60, def: 31, spd: 36, critRate: 21, headPower: 38, armsPower: 44 },
    partNames: {
      head: 'Reißzahn-Vipernhaupt',
      torso: 'Schuppenhauben-Würgerumpf',
      arms: 'Schlingenklauen-Fangarme',
      legs: 'Würgeschlangen-Windungsschwanz',
    },
    skillHead: 'Neurogift-Fangstoß',
    headSummary: 'Tödlicher Giftzahn-Vorstoß mit ätzendem Schlangengift',
    headExtra: { dotDamage: 20, dotTurns: 2 },
    passiveTorso: 'Kaltblut-Schuppenhaut',
    passiveSummary: 'Vergiftet Angreifer bei Kontakt mit scharfen Bauchschuppen',
    passiveType: 'thorn_venom',
    passiveValue: 20,
    skillArms: 'Würgergriff-Klaue',
    armsSummary: 'Schnürender Klauengriff bricht gegnerische Deckung',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Schlangenschwanz-Windung',
    materialIdentity: 'dark olive-black and bronze diamond-patterned viper scales with glistening venom fangs',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: menacing hooded king-viper serpent head with flared cobra-viper scales, slit golden eyes, and dripping curved venom fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: muscular coiled dark olive-and-bronze serpent-scaled chest armor with ribbed ventral plates',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): sinewy viper-scaled reptilian arms with venomous hooked talons and coiled scale ridges',
      legs: 'ISOLATED SERPENT TAIL LOWER BODY ONLY (waist down, no torso, no human legs): thick coiled muscular constrictor snake tail lower body with dark armored belly scutes and rattling tail-spike',
    },
  },
  {
    archetypeId: 'nashorn',
    raceSlug: 'natuerlich',
    archetypeName: 'Nashorn',
    namePrefix: 'Eisenhorn',
    nameNoun: 'Nashorn',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: { hp: 412, atk: 58, def: 46, spd: 23, critRate: 13, headPower: 38, armsPower: 45 },
    partNames: {
      head: 'Doppelhorn-Rammkopf',
      torso: 'Dickhäuter-Faltenpanzer',
      arms: 'Felsbrecher-Stampfarme',
      legs: 'Beben-Säulenbeine',
    },
    skillHead: 'Eisenhorn-Rammstoß',
    headSummary: 'Brutaler Rammangriff, der feindliche Rüstung zersplittert',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Granit-Dickhaut',
    passiveSummary: 'Erzeugt durch steinharte Hautfalten einen natürlichen Schutzwall',
    passiveType: 'steam_shield',
    passiveValue: 38,
    skillArms: 'Schwerer Pranken-Malmer',
    armsSummary: 'Wuchtiger Schlag mit gepanzerten Vorderpranken',
    armsExtra: { selfShield: 28 },
    traitLegs: 'Beben-Stampfer',
    materialIdentity: 'thick slate-grey layered rhinoceros armor-hide folds with chipped battle-scarred keratin horns',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: colossal war-rhinoceros head with massive notched twin nose-horns, thick folded slate-grey armor hide, and furious small eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: hulking layered slate-grey rhino-hide torso resembling natural plate armor with battle scars and iron rivets',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): massive thick-skinned rhinoceros brawler arms plated in heavy grey hide folds ending in three-toed crusher fists',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: stocky pillar-like armoured grey rhinoceros hindlegs with heavy three-toed feet and short tough tail',
    },
  },
  {
    archetypeId: 'gorilla',
    raceSlug: 'natuerlich',
    archetypeName: 'Gorilla',
    namePrefix: 'Silberrücken',
    nameNoun: 'Gorilla',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: { hp: 392, atk: 61, def: 38, spd: 28, critRate: 15, headPower: 37, armsPower: 47 },
    partNames: {
      head: 'Silberrücken-Zornhaupt',
      torso: 'Urwald-Muskelbrust',
      arms: 'Amboss-Knöchelpranken',
      legs: 'Silberrücken-Stampfläufe',
    },
    skillHead: 'Urwald-Reißzahnbiss',
    headSummary: 'Wilder Fangbiss mit einschüchternder Wucht',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Brusttrommel-Urkraft',
    passiveSummary: '+20 % Gegenangriffs-Tempo nach erlittenen Treffern',
    passiveType: 'counter_haste',
    passiveValue: 20,
    skillArms: 'Amboss-Doppelfaust',
    armsSummary: 'Zerschmetternder Beidhänder-Faustschlag auf den Boden',
    armsExtra: { aoe: true, selfHeal: 20 },
    traitLegs: 'Urwald-Standkraft',
    materialIdentity: 'coarse dark charcoal-black and silverback gorilla fur over massive scarred primal musculature',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: snarling dark charcoal-furred silverback gorilla head with heavy brow ridge, scarred muzzle, and bared white fangs, clean neck cut',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: massive muscular charcoal-and-silver-furred silverback ape chest and broad primal shoulders with battle scars',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): colossal dark-furred gorilla knuckle-brawling arms with corded muscle and clenched crushing fists',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sturdy dark-furred primal ape hindlegs from waist down with grasping clawed feet',
    },
  },
  {
    archetypeId: 'loewe',
    raceSlug: 'natuerlich',
    archetypeName: 'Löwe',
    namePrefix: 'Königsmähnen',
    nameNoun: 'Löwe',
    race: RaceId.Natuerlich,
    baseStars: 5,
    stats: { hp: 418, atk: 68, def: 40, spd: 34, critRate: 22, headPower: 44, armsPower: 50 },
    partNames: {
      head: 'Königsmähnen-Löwenhaupt',
      torso: 'Goldfell-Leitwolfbrust',
      arms: 'Königspranken-Reißarme',
      legs: 'Savannenkönig-Sprungbeine',
    },
    skillHead: 'Donnergebrüll des Königs',
    headSummary: 'Erschütterndes Donnergebrüll bricht Rüstung und stärkt das Tempo',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 2 },
    passiveTorso: 'Mähnenkrone der Herrschaft',
    passiveSummary: '+24 % Initiative-Schub & unbändiger Raubtierzorn',
    passiveType: 'counter_haste',
    passiveValue: 24,
    skillArms: 'Königspranken-Zerfleischer',
    armsSummary: 'Verheerender Doppelprankenhieb mit Selbstheilung',
    armsExtra: { selfHeal: 28 },
    traitLegs: 'Raubkatzen-Satz',
    materialIdentity: 'regal sunlit golden-tawny fur, lush chestnut-and-gold royal mane, antique gold crown, and noble bronze-leather cuirass',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: majestic royal lion head with calm wise amber gaze, closed mouth, lush golden mane, and ornate gold crown',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: noble golden-furred lion chest fitted with clean engraved bronze-and-leather royal harness',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): powerful tawny lion forearms wearing engraved bronze royal Vambraces',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: dignified digitigrade golden lion hindlegs with bronze knee-guards and tufted royal tail',
    },
  },
  {
    archetypeId: 'elefant',
    raceSlug: 'natuerlich',
    archetypeName: 'Elefant',
    namePrefix: 'Stoßzahn',
    nameNoun: 'Elefant',
    race: RaceId.Natuerlich,
    baseStars: 5,
    stats: { hp: 465, atk: 64, def: 52, spd: 21, critRate: 14, headPower: 43, armsPower: 51 },
    partNames: {
      head: 'Kriegsrüssel-Stoßzahnkopf',
      torso: 'Mammuthaut-Kolossrumpf',
      arms: 'Säulenbrecher-Greifarme',
      legs: 'Koloss-Stampfersäulen',
    },
    skillHead: 'Stoßzahn-Aufspießer',
    headSummary: 'Gewaltiger Rüssel- und Stoßzahnhieb durchschlägt jeden Schild',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Unerschütterlicher Kolossleib',
    passiveSummary: 'Hüllt sich zu Kampfbeginn in +48 dickhäutige Rüstungsbarriere',
    passiveType: 'steam_shield',
    passiveValue: 48,
    skillArms: 'Koloss-Stampferbeben',
    armsSummary: 'Erschüttert alle Gegner mit einem massiven Erdbeben-Hieb',
    armsExtra: { aoe: true, selfShield: 34 },
    traitLegs: 'Koloss-Stampfer',
    materialIdentity: 'venerable slate-grey war-elephant hide adorned with ornate gold-and-ivory forehead regalia, intact ivory tusks, and zero shackles',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: venerable wise elephant head with calm eyes, ornate gold-and-emerald brow headdress, smooth curved ivory tusks, and noble trunk',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: monumental elephant torso draped in ceremonial burgundy-and-gold embroidered harness',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): powerful pillar-like grey pachyderm arms wearing ceremonial gold-banded bracers',
      legs: 'ISOLATED 3/4-RIGHT CENTAUR LOWER BODY ONLY: majestic 3/4-right elephant centaur body with gold ankle-bands and zero chains',
    },
  },

  // ==========================================================================
  // 2. INSEKT (3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'nachtmotte',
    raceSlug: 'insekt',
    archetypeName: 'Nachtmotte',
    namePrefix: 'Totenkopf',
    nameNoun: 'Nachtmotte',
    race: RaceId.Insekt,
    baseStars: 3,
    stats: { hp: 305, atk: 52, def: 27, spd: 37, critRate: 18, headPower: 33, armsPower: 39 },
    partNames: {
      head: 'Federfühler-Mottenkopf',
      torso: 'Totenkopf-Flügelthorax',
      arms: 'Staubklauen-Greifer',
      legs: 'Samttarsen-Schwebeleib',
    },
    skillHead: 'Schlummerstaub-Schwall',
    headSummary: 'Verwirrender Flügelstaub schwächt feindliche Abwehr',
    headExtra: { dotDamage: 16, dotTurns: 2 },
    passiveTorso: 'Nachtflügel-Schleier',
    passiveSummary: '+19 % Ausweich- und Kontertempo im Aschennebel',
    passiveType: 'counter_haste',
    passiveValue: 19,
    skillArms: 'Fadenklauen-Schnitt',
    armsSummary: 'Schneller Schnitt mit feinen Chitinhaken',
    armsExtra: { speedBoostTurns: 1 },
    traitLegs: 'Lautloser Flatterlauf',
    materialIdentity: 'iridescent emerald-teal and antique-gold chitin, fluffy cream silk neck-ruff, feathered golden antennae, and eye-spotted moth wings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: regal silk-moth head with large calm dark compound eyes, fluffy white fur collar, and grand feathered golden antennae',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: emerald-and-gold articulated chitin cuirass with fluffy cream ruff and ornate eye-spotted moth wing cape',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): slender emerald-and-gold insectoid arms accented with soft feathered wrist-plumes',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: graceful emerald-and-gold insectoid greaves flanking a hovering velvet moth abdomen',
    },
  },
  {
    archetypeId: 'ameisenloewe',
    raceSlug: 'insekt',
    archetypeName: 'Ameisenlöwe',
    namePrefix: 'Trichter',
    nameNoun: 'Ameisenlöwe',
    race: RaceId.Insekt,
    baseStars: 3,
    stats: { hp: 332, atk: 55, def: 33, spd: 31, critRate: 17, headPower: 35, armsPower: 41 },
    partNames: {
      head: 'Sandzangen-Kieferkopf',
      torso: 'Kraterborsten-Chitinrumpf',
      arms: 'Schaufeldorn-Grabklauen',
      legs: 'Trichtergräber-Hinterleib',
    },
    skillHead: 'Trichterzangen-Schnapper',
    headSummary: 'Durchbohrt Rüstung mit langen, gezackten Saugzangen',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Treibsand-Panzer',
    passiveSummary: 'wirbelt Sand auf und kontert mit +18 % Initiative',
    passiveType: 'counter_haste',
    passiveValue: 18,
    skillArms: 'Sandwurf-Klauenriss',
    armsSummary: 'Reißt tiefe Furchen mit Grabdornen',
    armsExtra: { dotDamage: 15, dotTurns: 2 },
    traitLegs: 'Sandanker-Beine',
    materialIdentity: 'gritty ochre-brown and dark slate sand-burrower chitin covered in coarse sensory bristles',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ferocious antlion predator head with enorme curved serrated sickle-mandibles and beady black eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: broadsegmented dusty ochre-and-charcoal bristled chitin thorax plated for sand burrowing',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): stocky spiny insectoid digging forearms armed with serrated chitin spades and hooks',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: bulbous segmented sand-colored insect abdomen with six sturdy barbed burrowing legs',
    },
  },
  {
    archetypeId: 'tausendfuessler',
    raceSlug: 'insekt',
    archetypeName: 'Tausendfüßler',
    namePrefix: 'Geißel',
    nameNoun: 'Tausendfüßler',
    race: RaceId.Insekt,
    baseStars: 3,
    stats: { hp: 326, atk: 54, def: 32, spd: 36, critRate: 19, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Giftklauen-Chilopodenkopf',
      torso: 'Segmentplatten-Gliederrumpf',
      arms: 'Hundertdorn-Geißelarme',
      legs: 'Vielbein-Krabbelkarkasse',
    },
    skillHead: ' Kieferklauen-Injektion',
    headSummary: 'Injiziert lähmendes Nervengift über umgewandelte Kieferbeine',
    headExtra: { dotDamage: 17, dotTurns: 2 },
    passiveTorso: 'Gliederpanzer-Windung',
    passiveSummary: 'Stacheliger Segmentpanzer vergiftet Nahkampf-Angreifer',
    passiveType: 'thorn_venom',
    passiveValue: 18,
    skillArms: 'Dornenglieder-Peitsche',
    armsSummary: 'Schneller Mehrfachhieb mit dornigen Greifgliedern',
    armsExtra: { speedBoostTurns: 2 },
    traitLegs: 'Hundertbein-Vortrieb',
    materialIdentity: 'glossy dark lacquer-crimson and black segmented centipede chitin with venomous orange-tipped spines',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: predatory giant centipede head in dark crimson-and-black chitin with long segmented antennae and venomous forcipule pincers',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: interlocking lacquer-black and dark-red centipede carapace plates lined with lateral chitin spines',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): segmented centipede-chitin arms lined with rows of sharp orange-tipped centipede legs and hooked claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: long curving segmented centipede lower body with dozens of sharp black-and-red walking legs',
    },
  },
  {
    archetypeId: 'hornisse',
    raceSlug: 'insekt',
    archetypeName: 'Hornisse',
    namePrefix: 'Stachel',
    nameNoun: 'Hornisse',
    race: RaceId.Insekt,
    baseStars: 4,
    stats: { hp: 334, atk: 61, def: 30, spd: 40, critRate: 23, headPower: 38, armsPower: 45 },
    partNames: {
      head: 'Facetten-Hornissenkopf',
      torso: 'Warnstreifen-Schwirrthorax',
      arms: 'Widerhaken-Lanzenarme',
      legs: 'Giftstachel-Abdomen',
    },
    skillHead: 'Mandibel-Schwirrsturz',
    headSummary: 'Rasender Sturzangriff mit schneidenden Hornissenkiefern',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Aggressions-Schwirren',
    passiveSummary: '+22 % Tempo-Schub durch hochfrequente Chitinschwingen',
    passiveType: 'counter_haste',
    passiveValue: 22,
    skillArms: 'Stachellanzen-Durchbohrer',
    armsSummary: 'Tödlicher Giftlanzenstoß mit anhaltendem Brennen',
    armsExtra: { dotDamage: 20, dotTurns: 2 },
    traitLegs: 'Königinnen-Giftstachel',
    materialIdentity: 'battle-worn amber-gold and obsidian-black striped hornet chitin with translucent smoky veined wings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: fierce giant hornet head in obsidian-black and amber-yellow chitin with huge crimson compound eyes and sharp mandibles',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: armored black-and-amber striped wasp thorax with four smoky translucent veined insect wings on the back',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): sleek black-and-yellow chitin forearms armed with long venomous stinger-lance blades',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: banded amber-and-black wasp abdomen tapering to a wicked dripping stinger with four barbed insect legs',
    },
  },
  {
    archetypeId: 'hirschkaefer',
    raceSlug: 'insekt',
    archetypeName: 'Hirschkäfer',
    namePrefix: 'Geweihzangen',
    nameNoun: 'Hirschkäfer',
    race: RaceId.Insekt,
    baseStars: 4,
    stats: { hp: 396, atk: 58, def: 45, spd: 26, critRate: 15, headPower: 39, armsPower: 45 },
    partNames: {
      head: 'Geweihzangen-Käferhaupt',
      torso: 'Flügeldecken-Vollpanzer',
      arms: 'Brecherzangen-Chitinarme',
      legs: 'Sechsbein-Panzerfahrwerk',
    },
    skillHead: 'Geweihzangen-Quetscher',
    headSummary: 'Klemmt Gegner in gewaltigen Hirschkäfer-Mandibeln ein',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Chitin-Flügeldecken',
    passiveSummary: 'Schwere Elytren gewähren zu Kampfbeginn +42 Panzerschild',
    passiveType: 'steam_shield',
    passiveValue: 42,
    skillArms: 'Käferpanzer-Wurfstoß',
    armsSummary: 'Wuchtiger Aufwärtshieb mit gezahnten Panzerarmen',
    armsExtra: { selfShield: 28 },
    traitLegs: 'Hakenkrallen-Halt',
    materialIdentity: 'lustrous lacquered obsidian-black and burnished gold scarab-beetle carapace with royal stag-mandible crown',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: majestic scarab-knight head in glossy black-and-gold chitin with sweeping stag-horn crown and calm golden eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: gleaming obsidian-and-gold fluted beetle breastplate with royal sun-scarab emblem',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): noble gold-trimmed black chitin knight gauntlets',
      legs: 'ISOLATED 3/4-RIGHT ARACHNID LOWER BODY ONLY: 3/4-right six-legged black-and-gold royal beetle walker chassis with raised V-pelvis collar',
    },
  },
  {
    archetypeId: 'vogelspinne',
    raceSlug: 'insekt',
    archetypeName: 'Vogelspinne',
    namePrefix: 'Achtaugen',
    nameNoun: 'Vogelspinne',
    race: RaceId.Insekt,
    baseStars: 4,
    stats: { hp: 364, atk: 60, def: 35, spd: 34, critRate: 21, headPower: 38, armsPower: 44 },
    partNames: {
      head: 'Achtaugen-Chelicerenkopf',
      torso: 'Brennhaar-Spinnenthorax',
      arms: 'Fangtaster-Klauenarme',
      legs: 'Achtbein-Spinnenleib',
    },
    skillHead: 'Giftklauen-Lähmbiss',
    headSummary: 'Schlägt tropfende Cheliceren tief in das Ziel',
    headExtra: { dotDamage: 20, dotTurns: 2 },
    passiveTorso: 'Brennhaar-Salve',
    passiveSummary: 'Schleudert reizende Brennhaare auf jeden Angreifer zurück',
    passiveType: 'thorn_venom',
    passiveValue: 21,
    skillArms: 'Netzfang-Hieb',
    armsSummary: 'Fesselt Beute mit Spinnenseide und bricht Rüstung',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Achtbein-Lauerstellung',
    materialIdentity: 'bristling dark charcoal-and-rust-orange tarantula fur-chitin with eight glossy black eyes and dripping fangs',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: terrifying giant tarantula head covered in coarse charcoal-and-rust bristles with cluster of eight glossy eyes and downward venom fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: thick bristled black-and-amber arachnid cephalothorax armor with silk-webbing wraps',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): hairy rust-banded tarantula pedipalp arms ending in sharp curved arachnid claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: bulbous bristled tarantula abdomen with spinnerets supported by thick banded arachnid legs',
    },
  },
  {
    archetypeId: 'gottesanbeterin',
    raceSlug: 'insekt',
    archetypeName: 'Gottesanbeterin',
    namePrefix: 'Klingen',
    nameNoun: 'Mantis',
    race: RaceId.Insekt,
    baseStars: 5,
    stats: { hp: 378, atk: 70, def: 35, spd: 42, critRate: 26, headPower: 43, armsPower: 52 },
    partNames: {
      head: 'Dreiecks-Mandibelhaupt',
      torso: 'Smaragdchitin-Flügelrumpf',
      arms: 'Kreuzsichel-Fangarme',
      legs: 'Lauerjäger-Schreitbeine',
    },
    skillHead: 'Präzisions-Enthauptungsbiss',
    headSummary: 'Eiskalter Krit-Biss auf vitale Schwachstellen',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 2 },
    passiveTorso: 'Klingenreflex-Trance',
    passiveSummary: '+25 % Blitz-Initiative nach jedem gegnerischen Angriff',
    passiveType: 'counter_haste',
    passiveValue: 25,
    skillArms: 'Kreuzsichel-Hinrichtung',
    armsSummary: 'Doppelter Sichelklingen-Schnitt durch die gesamte Feindreihe',
    armsExtra: { aoe: true },
    traitLegs: 'Federstahl-Sprungtarsen',
    materialIdentity: 'sleek jade-emerald and pearlescent orchid chitin with poised folding prayer-scythes',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: elegant poised jade-emerald praying mantis head with smooth triangular face and calm pearl-amber compound eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: slender layered jade-and-gold leaf-chitin thorax armor',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): graceful folded jade-emerald mantis raptorial scythe-blades with gold edge highlights',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: poised slender jade-emerald mantis stalker legs with petal-shaped knee plates',
    },
  },
  {
    archetypeId: 'skorpion',
    raceSlug: 'insekt',
    archetypeName: 'Skorpion',
    namePrefix: 'Todesstachel',
    nameNoun: 'Skorpion',
    race: RaceId.Insekt,
    baseStars: 5,
    stats: { hp: 424, atk: 67, def: 46, spd: 33, critRate: 23, headPower: 43, armsPower: 50 },
    partNames: {
      head: 'Panzerkiefer-Skorpionhaupt',
      torso: 'Obsidianchitin-Rückenplatten',
      arms: 'Schraubstock-Scherenarme',
      legs: 'Giftstachel-Skorpionleib',
    },
    skillHead: 'Ätzkiefer-Spalter',
    headSummary: 'Zermalmt Rüstung und injiziert brennendes Skorpiongift',
    headExtra: { defBreakTurns: 2, dotDamage: 22, dotTurns: 2 },
    passiveTorso: 'Wüstenpanzer-Dornen',
    passiveSummary: 'Undurchdringliches Schwarzchitin vergiftet jeden Angreifer',
    passiveType: 'thorn_venom',
    passiveValue: 25,
    skillArms: ' Todesscheren-Zermalmer',
    armsSummary: 'Gewaltiger Doppelscheren-Schlag mit Panzerschild',
    armsExtra: { selfShield: 32 },
    traitLegs: 'Überkopf-Giftstachel',
    materialIdentity: 'heavy glossy obsidian-black and dark-amber emperor scorpion carapace with glowing venom stinger',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: armored obsidian-black emperor scorpion monster head with jagged chelicerae pincers, ridge-plated hood, and glowing amber eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: heavy interlocking black-and-bronze scorpion carapace breastplate with spiked dorsal ridges',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): massive armored black scorpion limbs ending in colossal serrated crushing pincer claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: multi-legged black scorpion arachnid lower body with a high-arching segmented tail ending in a dripping venom stinger',
    },
  },

  // ==========================================================================
  // 3. PFLANZLICH (3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'sporenpilz',
    raceSlug: 'pflanzlich',
    archetypeName: 'Sporen-Pilz',
    namePrefix: 'Sporen',
    nameNoun: 'Pilz',
    race: RaceId.Pflanzlich,
    baseStars: 3,
    stats: { hp: 372, atk: 48, def: 40, spd: 24, critRate: 12, headPower: 32, armsPower: 38 },
    partNames: {
      head: 'Giftkappen-Pilzkopf',
      torso: 'Myzelgeflecht-Moosrumpf',
      arms: 'Sporenkeulen-Wurzelarme',
      legs: 'Hyphenstamm-Standfüße',
    },
    skillHead: 'Fäulnissporen-Wolke',
    headSummary: 'Hüllt Gegner in ätzende Pilzsporen und heilt sich leicht',
    headExtra: { dotDamage: 16, dotTurns: 2, selfHeal: 16 },
    passiveTorso: 'Myzel-Symbiose',
    passiveSummary: 'Regeneriert jede Runde +24 LP durch feuchtes Sporengeflecht',
    passiveType: 'regen_spore',
    passiveValue: 24,
    skillArms: 'Pilzkeulen-Wuchtschlag',
    armsSummary: 'Schwerer Hieb mit sporengefüllten Holzkeulen',
    armsExtra: { dotDamage: 15, dotTurns: 2 },
    traitLegs: 'Myzel-Verwurzelung',
    materialIdentity: 'colorful spotted red-or-violet mushroom cap, smooth cream stem skin, warm round bioluminescent eyes, and tiny shelf mushrooms — NO mouth or teeth',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT CUTE HEAD ONLY: adorable curious mushroom-spirit head with wide white-spotted crimson cap and two round warm-glowing eyes on a smooth toothless stem face',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: plump cream-and-bark fungal body wrapped in soft green moss and sprouting tiny cute shelf-mushrooms',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): stubby friendly mycelial wood-and-mushroom arms sprouting small glowing caps',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sturdy little rooted mushroom-stem feet surrounded by tiny toadstools',
    },
  },
  {
    archetypeId: 'wuestenkaktus',
    raceSlug: 'pflanzlich',
    archetypeName: 'Wüsten-Kaktus',
    namePrefix: 'Stachel',
    nameNoun: 'Kaktus',
    race: RaceId.Pflanzlich,
    baseStars: 3,
    stats: { hp: 382, atk: 51, def: 43, spd: 22, critRate: 13, headPower: 33, armsPower: 40 },
    partNames: {
      head: 'Blütenkronen-Kaktusschädel',
      torso: 'Rippenstachel-Sukkulentenrumpf',
      arms: 'Nadelkeulen-Kaktusarme',
      legs: 'Dornenwurzel-Stampfer',
    },
    skillHead: 'Stachelsalve-Spuckstoß',
    headSummary: 'Verschießt gehärtete Kaktusnadeln auf das Ziel',
    headExtra: { dotDamage: 16, dotTurns: 2 },
    passiveTorso: 'Tausend-Nadeln-Haut',
    passiveSummary: 'Jeder Angreifer erleidet schmerzhaften Dornen-Gegenschaden',
    passiveType: 'thorn_venom',
    passiveValue: 20,
    skillArms: 'Saguaro-Keulenhieb',
    armsSummary: 'Wuchtiger Schwinger mit dornenübersäten Kaktusarmen',
    armsExtra: { selfShield: 24 },
    traitLegs: 'Tiefenwurzel-Stand',
    materialIdentity: 'vibrant healthy emerald ribbed saguaro cactus skin topped with cheerful sunny-yellow desert blossoms, stoic and faceless',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: round stoic ribbed green cactus dome crowned with bright blooming yellow desert flowers — completely faceless, no skull or teeth',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sturdy round ribbed emerald saguaro cactus barrel torso with neat rows of golden spines',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): chunky curved green saguaro cactus brawler arms with small yellow flower buds',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: stout rooted green cactus pillar-legs planted firmly',
    },
  },
  {
    archetypeId: 'wurzeldorn',
    raceSlug: 'pflanzlich',
    archetypeName: 'Wurzel-Dorn',
    namePrefix: 'Wurzel',
    nameNoun: 'Dorn',
    race: RaceId.Pflanzlich,
    baseStars: 3,
    stats: { hp: 366, atk: 53, def: 41, spd: 26, critRate: 14, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Astknorren-Dornenschädel',
      torso: 'Schlingholz-Borkenkorb',
      arms: 'Reißdorn-Wurzelklauen',
      legs: 'Kriechwurzel-Schreitbeine',
    },
    skillHead: 'Splitterholz-Biss',
    headSummary: 'Reißt Rüstung mit spitzen Hartholz-Splittern auf',
    headExtra: { defBreakTurns: 1 },
    passiveTorso: 'Saftstrom-Heilung',
    passiveSummary: 'Regeneriert +23 LP pro Zug aus tiefem Wurzelharz',
    passiveType: 'regen_spore',
    passiveValue: 23,
    skillArms: 'Dornengestrüpp-Hieb',
    armsSummary: 'Peitschender Hieb mit verschlungenen Dornenwurzeln',
    armsExtra: { selfHeal: 18 },
    traitLegs: 'Erdgriff-Wurzeln',
    materialIdentity: 'gnarled dark ironwood roots tightly braided with black briar thorns and amber tree-sap',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: twisted deadwood briar-spirit head formed of knotted dark roots, glowing amber sap eyes, and jagged thorn-horns',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: interwoven dark hardwood roots and wicked black briar thorns forming a hollow ribcage filled with amber resin',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): braided ironwood root forearms bristling with hooked black thorns and splintered wooden claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: digitigrade legs woven from thick twisted roots and thorny brambles',
    },
  },
  {
    archetypeId: 'trauerweide',
    raceSlug: 'pflanzlich',
    archetypeName: 'Trauerweide',
    namePrefix: 'Geisterweiden',
    nameNoun: 'Weide',
    race: RaceId.Pflanzlich,
    baseStars: 4,
    stats: { hp: 404, atk: 54, def: 44, spd: 27, critRate: 14, headPower: 36, armsPower: 43 },
    partNames: {
      head: 'Hängezweig-Klageschädel',
      torso: 'Hohlstamm-Weidenrumpf',
      arms: 'Peitschenruten-Zweigarme',
      legs: 'Sumpfwurzel-Schleppbeine',
    },
    skillHead: 'Klagender Rindenfluch',
    headSummary: 'Dunkles Rascheln entzieht Feinden Kraft und heilt eigene Wunden',
    headExtra: { selfHeal: 26 },
    passiveTorso: 'Moorwasser-Regeneration',
    passiveSummary: 'Regeneriert jede Runde +28 LP aus dunklem Sumpfsaft',
    passiveType: 'regen_spore',
    passiveValue: 28,
    skillArms: 'Weidenruten-Flächenhieb',
    armsSummary: 'Peitscht mit dutzenden Hängeruten über alle Gegner',
    armsExtra: { aoe: true },
    traitLegs: 'Moorwurzel-Gleiter',
    materialIdentity: 'graceful silver-brown willow bark draped in lush cascading emerald willow fronds and soft bioluminescent forest spirit light — NO skull',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT SPIRIT HEAD ONLY: serene gentle forest-spirit willow head veiled by cascading green willow leaves with two soft glowing dew-eyes and no mouth',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: graceful curving living willow-wood torso draped in healthy weeping green foliage',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): slender flowing willow-branch arms trailing lush green leaf-ribbons',
      legs: 'ISOLATED 3/4-RIGHT ROOT LOWER BODY ONLY: 3/4-right spreading living mossy willow tree-root base with raised bark V-pelvis socket',
    },
  },
  {
    archetypeId: 'lianenwuerger',
    raceSlug: 'pflanzlich',
    archetypeName: 'Lianen-Würger',
    namePrefix: 'Schling',
    nameNoun: 'Würger',
    race: RaceId.Pflanzlich,
    baseStars: 4,
    stats: { hp: 386, atk: 58, def: 40, spd: 32, critRate: 17, headPower: 37, armsPower: 45 },
    partNames: {
      head: 'Schlingranken-Fangschädel',
      torso: 'Würgelianen-Muskelgeflecht',
      arms: 'Dornenpeitschen-Greifarme',
      legs: 'Rankenschlingen-Läufer',
    },
    skillHead: 'Rankenschlingen-Würgebiss',
    headSummary: 'Schnürt das Ziel ein und bricht die Rüstung',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Nachwachsende Schlingen',
    passiveSummary: 'Regeneriert +26 LP und umschlingt Angreifer',
    passiveType: 'regen_spore',
    passiveValue: 26,
    skillArms: 'Doppelpeitschen-Dornenriss',
    armsSummary: 'Weitreichende Dornenpeitschen verursachen Blutungsschaden',
    armsExtra: { dotDamage: 19, dotTurns: 2 },
    traitLegs: 'Schwingranken-Schritt',
    materialIdentity: 'coiled sinewy jungle-green strangler vines with dark fibrous bark and hooked barb-thorns',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: predatory plant-horror head woven tightly from thick jungle strangler-vines with wooden fang jaws and fierce yellow eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: anatomical musculature formed entirely of coiled green-and-brown strangler lianas and barbed tendrils',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): long muscular coiled vine-tentacle arms ending in barbed grappling whips and wooden claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: powerful braided strangler-vine hindlegs with prehensile root-toes',
    },
  },
  {
    archetypeId: 'blutrose',
    raceSlug: 'pflanzlich',
    archetypeName: 'Blutrose',
    namePrefix: 'Blutdorn',
    nameNoun: 'Rose',
    race: RaceId.Pflanzlich,
    baseStars: 4,
    stats: { hp: 374, atk: 61, def: 38, spd: 33, critRate: 20, headPower: 39, armsPower: 46 },
    partNames: {
      head: 'Karmesinblüten-Krone',
      torso: 'Rosenstachel-Kelchrumpf',
      arms: 'Dornenranken-Klingenarme',
      legs: 'Blutwurzel-Stängelbeine',
    },
    skillHead: 'Blutpollen-Verführung',
    headSummary: 'Giftiger Blütenduft entzieht dem Gegner Lebenskraft',
    headExtra: { dotDamage: 19, dotTurns: 2, selfHeal: 22 },
    passiveTorso: 'Rosendorn-Vergeltung',
    passiveSummary: 'Messerscharfe Rosendornen verletzen jeden Angreifer schwer',
    passiveType: 'thorn_venom',
    passiveValue: 23,
    skillArms: 'Karmesinranken-Schnitt',
    armsSummary: 'Elegante, blutige Schnitte durch feindliche Deckung',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Dornentanz-Anmut',
    materialIdentity: 'velvety royal-crimson rose petals, healthy emerald stems, and ornate golden-green leaf filigree — regal faceless floral dryad',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS FLORAL HEAD ONLY: magnificent blooming royal-crimson rose blossom crown with dewdrops and emerald sepals — regal and faceless, no fanged maw',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: elegant corset of woven emerald rose-stems, golden leaves, and small crimson rosebuds',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): graceful emerald vine-duelist arms wrapped in crimson rose-petals and sleek thorn-foils',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: poised intertwined emerald rose-stem legs accented with crimson blossoms',
    },
  },
  {
    archetypeId: 'venusfliegenfalle',
    raceSlug: 'pflanzlich',
    archetypeName: 'Venusfliegenfalle',
    namePrefix: 'Schlundblatt',
    nameNoun: 'Schnapper',
    race: RaceId.Pflanzlich,
    baseStars: 5,
    stats: { hp: 422, atk: 66, def: 44, spd: 30, critRate: 21, headPower: 44, armsPower: 50 },
    partNames: {
      head: 'Reißzahn-Schnappkelch',
      torso: 'Verdauungssaft-Blattrumpf',
      arms: 'Zwillingsfalle-Schnapparme',
      legs: 'Schlingknollen-Wurzelbeine',
    },
    skillHead: 'Ätzkelch-Zuschnapper',
    headSummary: 'Klappkiefer schnappen zu, zersetzen Rüstung und saugen LP',
    headExtra: { defBreakTurns: 2, dotDamage: 22, dotTurns: 2 },
    passiveTorso: 'Verdauungsenzym-Sog',
    passiveSummary: 'Entzieht Gegnern mit jedem Treffer 24 % Lebensessenz',
    passiveType: 'soul_leech',
    passiveValue: 24,
    skillArms: 'Doppelfallen-Verschlinger',
    armsSummary: 'Beide Arm-Schnappmäuler beißen gleichzeitig zu und heilen',
    armsExtra: { selfHeal: 30 },
    traitLegs: 'Knollenwurzel-Sprung',
    materialIdentity: 'fleshy dark-green and magenta-crimson carnivorous flytrap lobes lined with long interlocking tooth-spikes and glistening acid droplets',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: monstrous giant Venus flytrap jaw-head with crimson inner mouth, long interlocking green marginal spikes, and dripping digestive acid',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: thick ribbed carnivorous plant stem-torso armored in overlapping spiky green-and-crimson leaf plates',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): muscular plant-stalk arms each ending in a snapping toothed Venus-flytrap maw instead of hands',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: bulbous carnivorous bulb-waist and thick prehensile swamp-root legs with spiky leaf greaves',
    },
  },
  {
    archetypeId: 'dorneneiche',
    raceSlug: 'pflanzlich',
    archetypeName: 'Dornen-Eiche',
    namePrefix: 'Ureichen',
    nameNoun: 'Wächter',
    race: RaceId.Pflanzlich,
    baseStars: 5,
    stats: { hp: 468, atk: 61, def: 52, spd: 23, critRate: 14, headPower: 41, armsPower: 49 },
    partNames: {
      head: 'Geweihkronen-Eichenhaupt',
      torso: 'Jahrtausend-Borkenharnisch',
      arms: 'Eisenholz-Astbrecher',
      legs: 'Urwald-Pfahlwurzelbeine',
    },
    skillHead: 'Eichenkronen-Zornstoß',
    headSummary: 'Uraltes Geweihholz zerschmettert Schilde und heilt den Träger',
    headExtra: { defBreakTurns: 2, selfHeal: 28 },
    passiveTorso: 'Herzholz-Regeneration',
    passiveSummary: 'Regeneriert jede Runde +34 LP durch unverwüstliches Herzholz',
    passiveType: 'regen_spore',
    passiveValue: 34,
    skillArms: 'Urstamm-Flächenfeger',
    armsSummary: 'Fegt mit kolossalen Eichenästen über das gesamte Feld',
    armsExtra: { aoe: true, selfShield: 32 },
    traitLegs: 'Unverrückbare Pfahlwurzeln',
    materialIdentity: 'ancient warm-brown living oak bark, full lush green leaf-canopy crown, and long wise green moss-beard — benevolent ancient tree shepherd',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: compact wise ancient oak tree-shepherd head with kind calm golden eyes, lush green moss beard, and vibrant leafy oak-branch crown',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: broad sturdy living oak-bark chest covered in healthy emerald moss and sprouting leafy twigs',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): massive gnarled living oak-bough arms sprouting fresh green oak leaves',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: ancient rooted oak-trunk legs with mossy roots and small woodland sprouts',
    },
  },

  // ==========================================================================
  // 4. MECHANISCH (3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'schweissbrennerdrohne',
    raceSlug: 'mechanisch',
    archetypeName: 'Schweißbrenner-Drohne',
    namePrefix: 'Brenner',
    nameNoun: 'Drohne',
    race: RaceId.Mechanisch,
    baseStars: 3,
    stats: { hp: 356, atk: 54, def: 38, spd: 29, critRate: 15, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Schutzbrillen-Brennerkopf',
      torso: 'Gastank-Kupferkessel',
      arms: 'Schneidbrenner-Düsenarme',
      legs: 'Spinnenstreben-Stelzen',
    },
    skillHead: 'Stichflammen-Strahl',
    headSummary: 'Weißglühende Schweißflamme setzt Gegner in Brand',
    headExtra: { dotDamage: 17, dotTurns: 2 },
    passiveTorso: 'Druckgas-Schildventil',
    passiveSummary: 'Erzeugt zu Kampfbeginn +34 Hitzedampf-Schild',
    passiveType: 'steam_shield',
    passiveValue: 34,
    skillArms: 'Plasmaschneider-Schnitt',
    armsSummary: 'Schmilzt Rüstungsplatten mit präziser Brennerdüse auf',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Hydraulik-Dreibein',
    materialIdentity: 'clean industrial copper-and-steel utility automaton with calm teal optical lenses, brass pressure tanks, and six-legged spider walker chassis',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: neutral utility drone head in brushed steel and brass with three calm cyan glass camera-goggles and no mouth',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: compact riveted copper pressure-tank boiler torso with tidy brass gauges and braided hoses',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): articulated brass-and-steel utility arms tipped with precision blue-flame welding torches',
      legs: 'ISOLATED 3/4-RIGHT SPIDER LOWER BODY ONLY: 3/4-right six-legged articulated brass-and-steel mechanical spider-stilt walker with top turret socket',
    },
  },
  {
    archetypeId: 'kettenpanzerlaeufer',
    raceSlug: 'mechanisch',
    archetypeName: 'Kettenpanzer-Läufer',
    namePrefix: 'Panzerketten',
    nameNoun: 'Läufer',
    race: RaceId.Mechanisch,
    baseStars: 3,
    stats: { hp: 394, atk: 51, def: 46, spd: 22, critRate: 11, headPower: 33, armsPower: 43 },
    partNames: {
      head: 'Sehschlitz-Panzerkuppel',
      torso: 'Nietstahl-Dampfkessel',
      arms: 'Räumschaufel-Brecherarme',
      legs: 'Raupenketten-Fahrwerk',
    },
    skillHead: 'Panzerkuppel-Rammstoß',
    headSummary: 'Schwerer Stahlkopf-Stoß bricht gegnerische Deckung',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Genieteter Frontpanzer',
    passiveSummary: 'Erzeugt zu Kampfbeginn +42 Überdruck-Panzerschild',
    passiveType: 'steam_shield',
    passiveValue: 42,
    skillArms: 'Schaufelklauen-Walze',
    armsSummary: 'Zermalmender Schlag mit gezahnten Baggerschaufeln',
    armsExtra: { selfShield: 30 },
    traitLegs: 'Raupenketten-Vortrieb',
    materialIdentity: 'endearing ochre-yellow and warm-brass salvage explorer automaton with friendly round binocular camera-eyes, pressure gauge chest, and real 3/4 caterpillar tank treads',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT OPTIC HEAD ONLY: endearing rounded ochre-brass salvage bot head with two large warm-glowing round binocular lens-eyes and small brass antenna — no mouth or skull',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sturdy ochre-enameled brass chassis torso with copper air-pipes, round dial pressure-gauge, and riveted swivel waist',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): articulated ochre-brass hydraulic salvage arms with three-fingered utility grippers',
      legs: 'ISOLATED 3/4-RIGHT TRACKED LOWER BODY ONLY: heavy 3/4-right triangular caterpillar tank-tread crawler chassis in ochre-brass and dark steel with raised swivel pelvis socket',
    },
  },
  {
    archetypeId: 'uhrwerkassassine',
    raceSlug: 'mechanisch',
    archetypeName: 'Uhrwerk-Assassine',
    namePrefix: 'Uhrwerk',
    nameNoun: 'Assassine',
    race: RaceId.Mechanisch,
    baseStars: 3,
    stats: { hp: 334, atk: 58, def: 34, spd: 37, critRate: 21, headPower: 36, armsPower: 43 },
    partNames: {
      head: 'Monokel-Maskenkopf',
      torso: 'Unruhfedern-Korsettrumpf',
      arms: 'Klappklingen-Uhrwerkarme',
      legs: 'Federstahl-Klingenstelzen',
    },
    skillHead: 'Fadenkreuz-Schwachstellenblick',
    headSummary: 'Berechnet den perfekten Schnittwinkel für erhöhtes Tempo',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Aufgezogene Zugfeder',
    passiveSummary: '+20 % Konter-Initiative durch gespannte Uhrwerkfedern',
    passiveType: 'counter_haste',
    passiveValue: 20,
    skillArms: 'Zwillingsfeder-Klingensturm',
    armsSummary: 'Schnelle Doppelklingen durchtrennen Rüstungsriemen',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Lautlose Klingenfedern',
    materialIdentity: 'refined ivory-porcelain and polished gold-filigree clockwork automaton with visible precision brass gears and sapphire monocle',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT MASK HEAD ONLY: serene smooth white-porcelain clockwork mask inlaid with gold filigree and a calm sapphire watchmaker monocle',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: elegant white-enamel and gold-filigree corset revealing intricate interlocking brass clockwork gears inside',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): slender porcelain-and-gold clockwork duelist arms fitted with clean folding rapier-blades',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: poised porcelain-and-brass clockwork legs with spring-steel ankle joints',
    },
  },
  {
    archetypeId: 'kreissaegenautomaton',
    raceSlug: 'mechanisch',
    archetypeName: 'Kreissägen-Automaton',
    namePrefix: 'Sägeblatt',
    nameNoun: 'Automaton',
    race: RaceId.Mechanisch,
    baseStars: 4,
    stats: { hp: 386, atk: 63, def: 42, spd: 28, critRate: 19, headPower: 39, armsPower: 48 },
    partNames: {
      head: 'Eisengitter-Schredderkopf',
      torso: 'Schwungrad-Motorblock',
      arms: 'Rotations-Kreissägenarme',
      legs: 'Spurkrallen-Stahlbeine',
    },
    skillHead: 'Mahlwerk-Kieferbiss',
    headSummary: 'Rotierende Stahlzähne reißen tiefe Wunden',
    headExtra: { dotDamage: 19, dotTurns: 2 },
    passiveTorso: 'Schwungrad-Drehmoment',
    passiveSummary: 'Hüllt den Rumpf in +38 kreischenden Stahlschild',
    passiveType: 'steam_shield',
    passiveValue: 38,
    skillArms: 'Doppel-Kreissägen-Massaker',
    armsSummary: 'Kreischende Sägeblätter zerfetzen Rüstung und verursachen Blutung',
    armsExtra: { defBreakTurns: 2, dotDamage: 18, dotTurns: 2 },
    traitLegs: 'Stahlsporn-Verankerung',
    materialIdentity: 'weathered oil-stained iron plating, heavy drive chains, and blood-worn notched steel circular buzzsaws',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: brutal iron lumber-automaton head with rotary grinder-teeth jaw, cage visor, and glowing furnace eye',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: heavy oil-stained cast-iron engine torso driven by exposed chain-belts and spinning dorsal flywheel gears',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): heavy hydraulic iron forearms terminating in twin oversized jagged circular buzzsaw blades',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: heavy spiked iron piston legs with anchoring claw-spurs and chain drives',
    },
  },
  {
    archetypeId: 'geschuetzzenturio',
    raceSlug: 'mechanisch',
    archetypeName: 'Geschütz-Zenturio',
    namePrefix: 'Mörser',
    nameNoun: 'Zenturio',
    race: RaceId.Mechanisch,
    baseStars: 4,
    stats: { hp: 416, atk: 60, def: 48, spd: 23, critRate: 15, headPower: 40, armsPower: 47 },
    partNames: {
      head: 'Helmbusch-Zielvisierkopf',
      torso: 'Schulterkanonen-Brustpanzer',
      arms: 'Rückstoß-Kanonenarme',
      legs: 'Bollwerk-Standbeine',
    },
    skillHead: 'Artillerie-Zielerfassung',
    headSummary: 'Markiert feindliche Schwachstellen für vernichtenden Beschuss',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Belagerungs-Brustwall',
    passiveSummary: 'Gewährt +44 schweren Geschützstahl-Schild',
    passiveType: 'steam_shield',
    passiveValue: 44,
    skillArms: 'Breitseiten-Salve',
    armsSummary: 'Feuert beide Armgeschütze als Flächenexplosion ab',
    armsExtra: { aoe: true },
    traitLegs: 'Rückstoß-Stützsporne',
    materialIdentity: 'heavy bronze-trimmed black siege-iron legionary armor with smoking cannon barrels and cartridge belts',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: mechanical centurion helmet-head in black iron with brass transverse crest and glowing amber rangefinder visor',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: heavy riveted legionary iron cuirass with twin short-barreled siege mortars mounted over the shoulders',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): armored iron gauntlet arms integrated with heavy smoking rotary autocannon barrels',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: thick bronze-trimmed iron siege-greave legs with deployable recoil anchor spades',
    },
  },
  {
    archetypeId: 'lichtbogenwaechter',
    raceSlug: 'mechanisch',
    archetypeName: 'Lichtbogen-Wächter',
    namePrefix: 'Lichtbogen',
    nameNoun: 'Wächter',
    race: RaceId.Mechanisch,
    baseStars: 4,
    stats: { hp: 398, atk: 59, def: 45, spd: 28, critRate: 17, headPower: 39, armsPower: 46 },
    partNames: {
      head: 'Teslakronen-Visierhelm',
      torso: 'Ätherspulen-Reaktorkern',
      arms: 'Kupferspulen-Schockfäuste',
      legs: 'Isolator-Stahlstelzen',
    },
    skillHead: 'Lichtbogen-Entladung',
    headSummary: 'Hochspannungs-Blitz versengt das Ziel und beschleunigt Servos',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Magnetfeld-Barriere',
    passiveSummary: 'Erzeugt +44 knisternden Ätherspulen-Schild',
    passiveType: 'steam_shield',
    passiveValue: 44,
    skillArms: 'Teslahammer-Donnerschlag',
    armsSummary: 'Elektrisierter Fausthieb lädt den eigenen Schild auf',
    armsExtra: { selfShield: 32 },
    traitLegs: 'Kondensator-Servos',
    materialIdentity: 'sleek pristine white-ceramic and brushed chrome-silver arc-droid with calm sky-blue visor and clean copper-cyan Tesla coils',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: sleek white-and-silver arc-guardian helm with a smooth curved glowing sky-blue glass visor and neat three-prong brass crown',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: clean white-ceramic and brushed-silver chest housing a luminous sky-blue arc-reactor core',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): precision silver-and-white gauntleted arms ringed with clean copper coils and cyan arc-light',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sleek articulated white-and-silver stabilizer greaves',
    },
  },
  {
    archetypeId: 'dampfkolbenkoloss',
    raceSlug: 'mechanisch',
    archetypeName: 'Dampfkolben-Koloss',
    namePrefix: 'Dampfkolben',
    nameNoun: 'Koloss',
    race: RaceId.Mechanisch,
    baseStars: 5,
    stats: { hp: 468, atk: 65, def: 54, spd: 22, critRate: 14, headPower: 43, armsPower: 51 },
    partNames: {
      head: 'Überdruck-Eisenschädel',
      torso: 'Zwillingskessel-Kolossrumpf',
      arms: 'Dampfhammer-Rammfäuste',
      legs: 'Hydraulik-Stampfersäulen',
    },
    skillHead: 'Heißdampf- Sirenenstoß',
    headSummary: 'Siedender Dampfstrahl zerbricht feindliche Verteidigung',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Doppelkessel-Bollwerk',
    passiveSummary: 'Erzeugt zu Kampfbeginn einen massiven +54 Überdruck-Dampfschild',
    passiveType: 'steam_shield',
    passiveValue: 54,
    skillArms: 'Kolbenhammer-Erdbeben',
    armsSummary: 'Zerschmettert alle Feinde mit hydraulischen Rammhämmern',
    armsExtra: { aoe: true, selfShield: 38 },
    traitLegs: 'Schwerlast-Kolbenbeine',
    materialIdentity: 'colossal riveted battleship-iron and heavy brass hydraulic pistons billowing pressurized white-grey steam',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: colossal riveted iron dreadnought automaton head with brass steam-whistle horns, barred furnace jaw, and glowing amber eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: monumental steampunk iron boiler chest with brass pressure dials, thick pipes, and four smoking smokestacks',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): gigantic multi-piston hydraulic iron arms ending in colossal flat-faced siege-hammer fists',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: massive industrial hydraulic pillar-legs plated in riveted iron with heavy stamping foot-pads',
    },
  },
  {
    archetypeId: 'hochofengolem',
    raceSlug: 'mechanisch',
    archetypeName: 'Hochofen-Golem',
    namePrefix: 'Hochofen',
    nameNoun: 'Golem',
    race: RaceId.Mechanisch,
    baseStars: 5,
    stats: { hp: 454, atk: 68, def: 50, spd: 24, critRate: 17, headPower: 45, armsPower: 52 },
    partNames: {
      head: 'Feuerrost-Golemmaske',
      torso: 'Schmelztiegel-Brustofen',
      arms: 'Schlackeguss-Greifzangen',
      legs: 'Gusseisen-Ambossbeine',
    },
    skillHead: 'Schmelzfeuer-Auswurf',
    headSummary: 'Speit flüssige Schlacke mit schwerem Brandschaden',
    headExtra: { dotDamage: 24, dotTurns: 2 },
    passiveTorso: 'Weißglut-Kernexekution',
    passiveSummary: '+28 % Schmelzofen-Schaden gegen angeschlagene Feinde',
    passiveType: 'ember_exec',
    passiveValue: 28,
    skillArms: 'Schmiedezangen-Zermalmer',
    armsSummary: 'Glühende Greifzangen brechen Rüstung und verbrennen das Ziel',
    armsExtra: { defBreakTurns: 2, dotDamage: 20, dotTurns: 2 },
    traitLegs: 'Amboss-Schritte',
    materialIdentity: 'stoic ancient dark-cast-iron and bronze foundry forge-golem with faceless anvil-furnace grate helm and warm glowing hearth belly',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: stoic anvil-shaped cast-iron forge-golem helm with arched brass furnace-door visor glowing warmly within and twin steam-pipes — NO skull',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: heavy riveted cast-iron smithy-furnace chest with an arched glowing golden hearth-grate in the belly',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): monumental cast-iron smithy arms ending in glowing forged-steel blacksmith tongs',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: massive anvil-block cast-iron foundry pillar legs',
    },
  },

  // ==========================================================================
  // 5. UNTOT (3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'seuchenghul',
    raceSlug: 'untot',
    archetypeName: 'Seuchen-Ghul',
    namePrefix: 'Leichen',
    nameNoun: 'Ghul',
    race: RaceId.Untot,
    baseStars: 3,
    stats: { hp: 332, atk: 55, def: 28, spd: 34, critRate: 17, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Aasfresser-Ghulschädel',
      torso: 'Knochenstachel-Hungerbrust',
      arms: 'Leichenkrallen-Arme',
      legs: 'Kauernde Hetzerbeine',
    },
    skillHead: 'Leichengift-Reißbiss',
    headSummary: 'Fauliger Biss infiziert das Ziel und raubt Lebenskraft',
    headExtra: { dotDamage: 16, dotTurns: 2 },
    passiveTorso: 'Aashunger-Sog',
    passiveSummary: 'Heilt sich um 19 % des verursachten Schadens durch Aasgier',
    passiveType: 'soul_leech',
    passiveValue: 19,
    skillArms: 'Fieberkrallen-Riss',
    armsSummary: 'Rasende Ghulkrallen heilen eigene Wunden',
    armsExtra: { selfHeal: 22 },
    traitLegs: 'Gruftkriecher-Sprung',
    materialIdentity: 'pallid corpse-grey stretched skin over protruding yellowed bones, graveyard rags, and sickly green plague drool',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: gaunt snarling undead plague-ghoul head with sunken glowing green eyes, tattered ears, and needle-fanged corpse jaw',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: hunched emaciated corpse-grey undead ribcage torso with bone spines piercing the spine and frayed burial bindings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): long sinewy pallid ghoul forearms ending in filthy elongated black corpse-claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: crouched sinewy undead ghoul hindlegs wrapped in grave-rags with clawed bare feet',
    },
  },
  {
    archetypeId: 'bansheegeist',
    raceSlug: 'untot',
    archetypeName: 'Banshee-Geist',
    namePrefix: 'Wehklagen',
    nameNoun: 'Banshee',
    race: RaceId.Untot,
    baseStars: 3,
    stats: { hp: 308, atk: 57, def: 26, spd: 38, critRate: 19, headPower: 36, armsPower: 42 },
    partNames: {
      head: 'Schleier-Totenschrei-Antlitz',
      torso: 'Geisternebel-Trauergewand',
      arms: 'Schemenklauen-Schleierarme',
      legs: 'Irrlicht-Nebelschleppe',
    },
    skillHead: 'Markerschütternder Todesschrei',
    headSummary: 'Geisterschrei lässt Rüstung erzittern und steigert Tempo',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Körperlose Kälte',
    passiveSummary: 'Entzieht Gegnern mit jedem Hieb 20 % Seelenwärme',
    passiveType: 'soul_leech',
    passiveValue: 20,
    skillArms: 'Eisklauen-Griff',
    armsSummary: 'Geisterhafte Krallen schlagen durch alle Gegner',
    armsExtra: { aoe: true },
    traitLegs: 'Geisterschwebe',
    materialIdentity: 'tattered charcoal mourning-veil robes dissolving into glowing spectral cyan-teal ectoplasm mist and pale skull features',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: terrifying screaming undead banshee head veiled in tattered mourning lace with hollow cyan-glowing eyes and floating spectral hair',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: translucent skeletal ribcage shrouded in dark tattered funeral robes and swirling cyan soul-mist',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): ghostly pale spectral arms trailing ragged veil sleeves ending in glowing cyan phantom claws',
      legs: 'ISOLATED LOWER BODY ONLY (waist down, no torso): levitating tattered black burial shroud dissolving into ghostly cyan ectoplasm vapor tendrils instead of legs',
    },
  },
  {
    archetypeId: 'mumienpriester',
    raceSlug: 'untot',
    archetypeName: 'Mumien-Priester',
    namePrefix: 'Grabbinden',
    nameNoun: 'Mumie',
    race: RaceId.Untot,
    baseStars: 3,
    stats: { hp: 356, atk: 53, def: 36, spd: 26, critRate: 14, headPower: 35, armsPower: 40 },
    partNames: {
      head: 'Grabmasken-Mumienhaupt',
      torso: 'Fluchbinden-Skarabäusrumpf',
      arms: 'Bandagen-Fluchklauen',
      legs: 'Sarkophag-Bindenbeine',
    },
    skillHead: 'Dörrfluch der Grabkammer',
    headSummary: 'Uralter Fluchspruch lässt Gegner langsam verdorren',
    headExtra: { dotDamage: 18, dotTurns: 2 },
    passiveTorso: 'Balsamierte Binden',
    passiveSummary: 'Reinigt 1 Debuff und gewährt +14 % Grabesschutz',
    passiveType: 'radiant_ward',
    passiveValue: 14,
    skillArms: ' Grabbinden-Fesselgriff',
    armsSummary: 'Umschlingt Feinde mit trockenen Fluchbandagen und heilt',
    armsExtra: { selfHeal: 24 },
    traitLegs: 'Unerbittlicher Gruftgang',
    materialIdentity: 'desiccated corpse wrapped in ancient rune-inscribed yellowed linen bandages and tarnished bronze tomb ornaments',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ancient undead mummy-priest head wrapped in rune-marked linen bandages with cracked tarnished-gold funerary headdress and glowing teal eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: desiccated undead chest tightly bound in ancient linen wrappings and a corroded bronze tomb-pectoral collar',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): mummified skeletal arms trailing loose rune-inscribed linen bandages and bronze wrist-cuffs',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: bandaged undead mummy legs draped in a tattered hieroglyph-marked tomb kilt',
    },
  },
  {
    archetypeId: 'henkerwiedergaenger',
    raceSlug: 'untot',
    archetypeName: 'Henker-Wiedergänger',
    namePrefix: 'Schafott',
    nameNoun: 'Henker',
    race: RaceId.Untot,
    baseStars: 4,
    stats: { hp: 388, atk: 64, def: 38, spd: 26, critRate: 19, headPower: 40, armsPower: 49 },
    partNames: {
      head: 'Henkerskapuzen-Schädel',
      torso: 'Galgenketten-Brustkorb',
      arms: 'Richtbeil-Schlächterarme',
      legs: 'Eisenfessel-Stiefelbeine',
    },
    skillHead: 'Urteilsblick des Schafotts',
    headSummary: 'Starrender Totenblick bricht die feindliche Rüstung entzwei',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Gnadenstoß-Exekution',
    passiveSummary: '+26 % Exekutions-Schaden gegen verwundete Gegner',
    passiveType: 'ember_exec',
    passiveValue: 26,
    skillArms: 'Richtbeil-Spalter',
    armsSummary: 'Verheerender Fallbeil-Hieb mit blutigem Lebensraub',
    armsExtra: { selfHeal: 26 },
    traitLegs: 'Kettenrassel-Marsch',
    materialIdentity: 'stitched black leather executioner hood, rusted gallows chains, bleached bone, and notched dark-iron executioner blades',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: undead executioner revenant head wearing a stitched black leather hangman hood over a skull face with glowing pale-cyan eye slits',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: hulking undead torso bound in heavy rusted iron gallows chains, spiked leather straps, and exposed ribs',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): massive gauntleted undead arms chained to notched black-iron executioner cleaver-axes',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: heavy iron-shackled undead boots and blood-stained tattered leather executioner apron',
    },
  },
  {
    archetypeId: 'gruftklingenritter',
    raceSlug: 'untot',
    archetypeName: 'Gruftklingen-Ritter',
    namePrefix: 'Gruftklingen',
    nameNoun: 'Todesritter',
    race: RaceId.Untot,
    baseStars: 4,
    stats: { hp: 402, atk: 61, def: 44, spd: 28, critRate: 17, headPower: 39, armsPower: 47 },
    partNames: {
      head: 'Totenkrone-Schädelhelm',
      torso: 'Gebeine-Plattenharnisch',
      arms: 'Fluchklingen-Panzerarme',
      legs: 'Grabplatten-Beinzeug',
    },
    skillHead: 'Totenglocken-Befehl',
    headSummary: 'Dunkler Schlachtruf schwächt die Rüstung des Ziels',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Gebeine-Rüstung',
    passiveSummary: 'Entzieht Gegnern 22 % Lebensessenz durch Runenstahl',
    passiveType: 'soul_leech',
    passiveValue: 22,
    skillArms: 'Fluchklingen-Kreuzhieb',
    armsSummary: 'Schwerer Schwerthieb mit Selbstschild',
    armsExtra: { selfShield: 28 },
    traitLegs: 'Gruftplatten-Stand',
    materialIdentity: 'corroded gothic black-iron knight plate reinforced with bleached rib-bones and eerie teal soul-glow',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: cracked black-iron death-knight crown helmet fused onto a grinning bleached skull with eerie ghostly teal eye-glow',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: battered gothic black-iron breastplate reinforced with rib-bones, tattered grave-cloak, and dorsal bone spikes',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): spiked black-iron skeletal knight arms with rune-etched gauntlets and fused bone-blade forearms',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: heavy corroded gothic plate-armored skeletal knight legs with skull knee-guards and tattered chainmail',
    },
  },
  {
    archetypeId: 'knochenkoloss',
    raceSlug: 'untot',
    archetypeName: 'Knochen-Koloss',
    namePrefix: 'Beinhaus',
    nameNoun: 'Koloss',
    race: RaceId.Untot,
    baseStars: 4,
    stats: { hp: 436, atk: 59, def: 48, spd: 21, critRate: 13, headPower: 38, armsPower: 47 },
    partNames: {
      head: 'Vielschädel-Gebeinekrone',
      torso: 'Beinhaus-Rippenbollwerk',
      arms: 'Knochenkeulen-Trümmerarme',
      legs: 'Schädelpfeiler-Stampfbeine',
    },
    skillHead: 'Knochensplitter-Gebrüll',
    headSummary: 'Schleudert scharfe Knochensplitter auf das Ziel',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Ossuarium-Schutzwall',
    passiveSummary: 'Hüllt sich in +44 dichten Gebeine-Schild',
    passiveType: 'steam_shield',
    passiveValue: 44,
    skillArms: 'Beinhaus-Zerschmetterer',
    armsSummary: 'Erschüttert alle Feinde mit verwachsenen Knochenhämmern',
    armsExtra: { aoe: true, selfShield: 28 },
    traitLegs: 'Knochenpfeiler-Last',
    materialIdentity: 'amalgamated giant bleached monster bones and human skulls lashed together with dark iron chains and cyan necromantic fire',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: colossal horned giant skull head fused from multiple smaller bleached skulls bound in iron bands with cyan soul-fire eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: massive fortress-chest built from dozens of fused giant ribcages and skulls glowing internally with ghostly cyan flame',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): hulking construct arms formed of braided femur-bones and iron chains ending in spiked bone-mace fists',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: thick pillar legs constructed from fused skeletal bones, skulls, and dark iron clamps',
    },
  },
  {
    archetypeId: 'vampirfuerst',
    raceSlug: 'untot',
    archetypeName: 'Vampir-Fürst',
    namePrefix: 'Blutadel',
    nameNoun: 'Vampirfürst',
    race: RaceId.Untot,
    baseStars: 5,
    stats: { hp: 408, atk: 69, def: 39, spd: 39, critRate: 24, headPower: 44, armsPower: 51 },
    partNames: {
      head: 'Blutadel-Fangzahnhaupt',
      torso: 'Karmesinharnisch-Schwingenrumpf',
      arms: 'Blutklauen-Ritterarme',
      legs: 'Nachtfürsten-Prunkschienen',
    },
    skillHead: 'Fürstlicher Aderlass-Biss',
    headSummary: 'Trinkt das Blut des Ziels, heilt sich stark und beschleunigt',
    headExtra: { selfHeal: 32, speedBoostTurns: 2 },
    passiveTorso: 'Unsterblicher Blutdurst',
    passiveSummary: 'Entzieht Gegnern mit jedem Treffer 26 % Lebensessenz',
    passiveType: 'soul_leech',
    passiveValue: 26,
    skillArms: 'Karmesinkrallen-Sturm',
    armsSummary: 'Blitzschnelle Krallenserie zerreißt feindliche Rüstung',
    armsExtra: { defBreakTurns: 2, selfHeal: 24 },
    traitLegs: 'Schattenschritt-Stiefel',
    materialIdentity: 'aristocratic gothic dark-beauty blood monarch in obsidian-and-crimson plate with floating ruby crystals and calm sovereign gaze',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: handsome aristocratic pale vampire monarch head with calm piercing ruby eyes, closed composed lips, dark obsidian crown, and dark hair',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: ornate gothic black-steel and crimson-ruby royal breastplate with high collar and floating blood-crystals',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): regal black-steel gothic gauntlets with crimson velvet lining and clawed fingertips',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: aristocratic gothic black-plate greaves over a tailored crimson-velvet tabard and cape hem',
    },
  },
  {
    archetypeId: 'phylakteriumlich',
    raceSlug: 'untot',
    archetypeName: 'Phylakterium-Lich',
    namePrefix: 'Phylakterium',
    nameNoun: 'Erzlich',
    race: RaceId.Untot,
    baseStars: 5,
    stats: { hp: 416, atk: 68, def: 42, spd: 34, critRate: 22, headPower: 45, armsPower: 50 },
    partNames: {
      head: 'Gehörnter Erzlich-Schädel',
      torso: 'Phylakterium-Rippenkorb',
      arms: 'Seelenketten-Knochenklauen',
      legs: 'Seelensturm-Totengewand',
    },
    skillHead: 'Seelenfeuer-Verdammnis',
    headSummary: 'Brennt mit kaltem Seelenfeuer und bricht gegnerische Abwehr',
    headExtra: { dotDamage: 24, dotTurns: 2, defBreakTurns: 2 },
    passiveTorso: 'Seelengefäß-Sog',
    passiveSummary: 'Das pulsierende Phylakterium raubt 26 % Lebensessenz',
    passiveType: 'soul_leech',
    passiveValue: 26,
    skillArms: 'Nekromanten-Woge',
    armsSummary: 'Entfesselt Seelenketten über alle Gegner',
    armsExtra: { aoe: true, selfShield: 28 },
    traitLegs: 'Ätherschwebe-Schleier',
    materialIdentity: 'ritualistic arch-lich wearing an intricate ceremonial silver funeral mask, royal purple-and-gold vestments, and calm cyan soul-lantern light',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT MASK HEAD ONLY: solemn ornate engraved silver ceremonial funeral mask under a tall golden miter-crown with calm glowing cyan eye-slits',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: regal purple-and-gold necromantic ritual robes over a sapphire soul-phylactery chest reliquary',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): silver-gauntleted ritual arms draped in purple rune-sleeves and floating cyan soul-wisps',
      legs: 'ISOLATED 3/4-RIGHT FLOATING LOWER BODY ONLY: flowing layered purple-and-gold ritual vestments hovering over ghostly cyan mist',
    },
  },

  // ==========================================================================
  // 6. BIOHACKED (3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'fleischamalgam',
    raceSlug: 'biohacked',
    archetypeName: 'Fleisch-Amalgam',
    namePrefix: 'Nahtfleisch',
    nameNoun: 'Amalgam',
    race: RaceId.Biohacked,
    baseStars: 3,
    stats: { hp: 368, atk: 53, def: 35, spd: 26, critRate: 14, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Klammernaht-Flickschädel',
      torso: 'Pfropfmuskel-Flickwerk',
      arms: 'Asymmetrische Nahtpranken',
      legs: 'Stahlklammer-Stampfbeine',
    },
    skillHead: 'Kieferklammer-Biss',
    headSummary: 'Roher Biss eines zusammengeflickten Laborwesens',
    headExtra: { defBreakTurns: 1 },
    passiveTorso: 'Wucherndes Flickfleisch',
    passiveSummary: 'Serum-Puls verstärkt Mutation und heilt im Kampf (+20 %)',
    passiveType: 'mutagen_surge',
    passiveValue: 20,
    skillArms: 'Fleischkeulen-Doppelhieb',
    armsSummary: 'Wuchtiger Prügelhieb mit verwachsenen Muskelarmen',
    armsExtra: { selfHeal: 22 },
    traitLegs: 'Schmerzfreie Klammerbeine',
    materialIdentity: 'patchwork pale-olive and bruised-flesh grafted musculature held together by heavy iron surgical staples and brass ports',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: grotesque stitched flesh-amalgam mutant head patched with heavy surgical staples, brass bolts, and uneven bared fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: hulking patchwork grafted olive-and-pale muscle torso stitched with coarse black suture cord and brass fluid valves',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): oversized stitched mutant brawler arms reinforced with iron bone-staples and heavy clawed hands',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: stocky stitched patchwork mutant legs with surgical braces and tattered lab-canvas loincloth',
    },
  },
  {
    archetypeId: 'seuchentanktraeger',
    raceSlug: 'biohacked',
    archetypeName: 'Seuchentank-Träger',
    namePrefix: 'Seuchentank',
    nameNoun: 'Träger',
    race: RaceId.Biohacked,
    baseStars: 3,
    stats: { hp: 362, atk: 54, def: 36, spd: 27, critRate: 15, headPower: 35, armsPower: 41 },
    partNames: {
      head: 'Schnabelmasken-Mutantenkopf',
      torso: 'Glaskolben-Rückentank',
      arms: 'Sprühschlauch-Injektorarme',
      legs: 'Gummistiefel-Mutantenläufe',
    },
    skillHead: 'Giftnebel-Atemventil',
    headSummary: 'Bläst ätzenden grünen Labornebel durch das Atemventil',
    headExtra: { dotDamage: 18, dotTurns: 2 },
    passiveTorso: 'Brodelnder Rückentank',
    passiveSummary: 'Mutagen-Druck steigert Gift- und Angriffswirkung (+21 %)',
    passiveType: 'mutagen_surge',
    passiveValue: 21,
    skillArms: 'Injektornadel-Stoß',
    armsSummary: 'Sticht mit unter Druck stehenden Seuchenspritzen zu',
    armsExtra: { dotDamage: 16, dotTurns: 2 },
    traitLegs: 'Säurefeste Schienen',
    materialIdentity: 'stoic symmetrical brass-and-leather alchemical guardian suit with calm glass diving-visor and luminous emerald nutrient vials',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT MASK HEAD ONLY: stoic symmetrical polished-brass alchemist diving-mask helm with calm emerald glass lenses and filter canister — no fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: symmetrical brass-and-dark-leather alchemist cuirass carrying twin intact glowing emerald glass nutrient vials on shoulders',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): brass-gauntleted alchemist arms fitted with calibrated glass-vial pressure injectors',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sturdy belted leather-and-brass alchemist boots with copper tubing',
    },
  },
  {
    archetypeId: 'saeurebluthybride',
    raceSlug: 'biohacked',
    archetypeName: 'Säureblut-Hybride',
    namePrefix: 'Säureblut',
    nameNoun: 'Hybride',
    race: RaceId.Biohacked,
    baseStars: 3,
    stats: { hp: 336, atk: 57, def: 31, spd: 34, critRate: 18, headPower: 36, armsPower: 42 },
    partNames: {
      head: 'Ätzkiefer-Spuckerschädel',
      torso: 'Säureadern-Rippenrumpf',
      arms: 'Ätzsekret-Klauenarme',
      legs: 'Sprungsehnen-Hybridenbeine',
    },
    skillHead: 'Säurespeier-Strahl',
    headSummary: 'Zersetzt feindliche Rüstung mit dampfendem Säureblut',
    headExtra: { defBreakTurns: 2, dotDamage: 16, dotTurns: 2 },
    passiveTorso: 'Ätzendes Blut',
    passiveSummary: 'Verspritzt bei erlittenen Treffern brennende Säure auf Angreifer',
    passiveType: 'thorn_venom',
    passiveValue: 20,
    skillArms: 'Säureklauen-Schlitzer',
    armsSummary: 'Schneller Doppelschnitt mit säuretriefenden Krallen',
    armsExtra: { speedBoostTurns: 1 },
    traitLegs: 'Sehnenfeder-Läufe',
    materialIdentity: 'lean mottled dark-teal and sickly chartreuse bio-engineered reptile-mutant hide with glowing acid-green veins',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: feral bio-engineered acid-hybrid head with split fanged mandibles, surgical skull-ports, and glowing chartreuse acid dripping from jaws',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sinewy dark-teal mutant chest crisscrossed by glowing acid-green veins and glass pressure ampoules',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): lean grafted hybrid forearms with glowing green acid-veins and dripping bone-talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: digitigrade bio-hybrid hindlegs with exposed tendon-tubes, acid-green veins, and barbed tail',
    },
  },
  {
    archetypeId: 'knochenklingensubjekt',
    raceSlug: 'biohacked',
    archetypeName: 'Knochenklingen-Subjekt',
    namePrefix: 'Knochenklingen',
    nameNoun: 'Subjekt',
    race: RaceId.Biohacked,
    baseStars: 4,
    stats: { hp: 368, atk: 64, def: 36, spd: 36, critRate: 22, headPower: 40, armsPower: 48 },
    partNames: {
      head: 'Maulkorb-Subjektschädel',
      torso: 'Wirbeldorn-chirurgierumpf',
      arms: 'Ausfahrbare Knochenschwerter',
      legs: 'Klingensporn-Hetzerbeine',
    },
    skillHead: 'Maulkorb-Sprengbiss',
    headSummary: 'Reißt mit eisenbewehrtem Kiefer tiefe Rüstungslücken',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Adrenalin-Pumpenstoß',
    passiveSummary: '+23 % Mutagen-Schub auf Angriff und Krit-Bereitschaft',
    passiveType: 'mutagen_surge',
    passiveValue: 23,
    skillArms: 'Knochenschwert-Kreuzschnitt',
    armsSummary: ' Rasiermesserscharfe Unterarm-Knochenklingen schneiden durch Deckung',
    armsExtra: { defBreakTurns: 2, speedBoostTurns: 2 },
    traitLegs: 'Fersensporn-Sprint',
    materialIdentity: 'scarred grey-olive lab-subject flesh pierced by hyper-grown ivory bone-blades, iron restraint collars, and serum tubes',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: furious lab-experiment mutant head bursting through a broken iron muzzle-cage with bone brow-spikes and glowing teal eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sinewy scarred mutant torso with hyper-grown serrated ivory spine-blades erupting through surgical metal ports',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): muscular grafted mutant forearms with long razor-sharp ivory bone-swords protruding from the wrists and elbows',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: agile scarred bio-subject legs with protruding bone shin-blades and broken iron ankle shackles',
    },
  },
  {
    archetypeId: 'vielaugenhomunkulus',
    raceSlug: 'biohacked',
    archetypeName: 'Vielaugen-Homunkulus',
    namePrefix: 'Vielaugen',
    nameNoun: 'Homunkulus',
    race: RaceId.Biohacked,
    baseStars: 4,
    stats: { hp: 374, atk: 60, def: 37, spd: 34, critRate: 23, headPower: 41, armsPower: 45 },
    partNames: {
      head: 'Dutzendaugen-Alchemiekopf',
      torso: 'Augenknospen-Alchemierumpf',
      arms: 'Greiftentakel-Sondenarme',
      legs: 'Retorten-Schreitbeine',
    },
    skillHead: 'Hypnose-Vielaugenstrahl',
    headSummary: 'Dutzende starrende Augen decken jede Schwachstelle auf',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 2 },
    passiveTorso: 'Rundum-Wahrnehmung',
    passiveSummary: '+22 % Blitz-Reaktion, da kein Angriff unbemerkt bleibt',
    passiveType: 'counter_haste',
    passiveValue: 22,
    skillArms: 'Alchemiesonden-Peitsche',
    armsSummary: 'entzieht dem Ziel Lebensessenz über chirurgische Fangarme',
    armsExtra: { selfHeal: 25 },
    traitLegs: 'Spinnenartige Laborläufe',
    materialIdentity: 'alchemical vat-grown pale flesh studded with asymmetric glowing golden-and-green eyeballs, brass monocle rings, and dark veins',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: uncanny alchemical homunculus head covered with a cluster of asymmetric glowing golden and emerald eyes in brass socket-rings',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: stitched alchemical flesh torso with embedded brass-rimmed blinking eyes, copper tubes, and glowing green vials',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): multi-jointed grafted homunculus arms with small eyes on the shoulders ending in surgical claw-hands',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sinewy vat-grown homunculus legs strapped with leather alchemist belts and brass knee-valves',
    },
  },
  {
    archetypeId: 'aetzgiftmutant',
    raceSlug: 'biohacked',
    archetypeName: 'Ätzgift-Mutant',
    namePrefix: 'Ätzgift',
    nameNoun: 'Mutant',
    race: RaceId.Biohacked,
    baseStars: 4,
    stats: { hp: 396, atk: 62, def: 38, spd: 30, critRate: 17, headPower: 39, armsPower: 46 },
    partNames: {
      head: 'Nahtnarben-Mutantenkopf',
      torso: 'Serumkolben-Muskelrumpf',
      arms: 'Schlauchklauen-Pranken',
      legs: 'Nahtkoloss-Stampfer',
    },
    skillHead: 'Ätzgift-Schwall',
    headSummary: 'Speit hochkonzentriertes grünes Ätzgift auf den Feind',
    headExtra: { dotDamage: 21, dotTurns: 2 },
    passiveTorso: 'Serum-Kolbenpuls',
    passiveSummary: 'Serum-Pumpe steigert Angriff und Giftwirkung um +24 %',
    passiveType: 'mutagen_surge',
    passiveValue: 24,
    skillArms: 'Mutantenklauen-Zerreißer',
    armsSummary: 'Brutaler Klauenhieb mit Rüstungsbruch',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Mutagen-Sprungkraft',
    materialIdentity: 'muscular stitched green alchemical mutant hide with brass neck-collars, black rubber hoses, and glowing green serum vials',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: hulking stitched green-skinned alchemical mutant head with surgical scars, bared fangs, and riveted brass neck-collar',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: muscular stitched green mutant torso with glowing green glass mutagen serum vials and black rubber hoses on the back',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): massive stitched green alchemical-mutant arms wired with brass couplings and pressurized green serum tubing',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: heavy stitched green mutant legs with surgical staples clad in a tattered dark alchemist loincloth',
    },
  },
  {
    archetypeId: 'elektrohirnexperiment',
    raceSlug: 'biohacked',
    archetypeName: 'Elektro-Hirn-Experiment',
    namePrefix: 'Synapsen',
    nameNoun: 'Experiment',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: { hp: 408, atk: 69, def: 40, spd: 37, critRate: 24, headPower: 46, armsPower: 50 },
    partNames: {
      head: 'Glaskuppel-Großhirnkopf',
      torso: 'Elektroden-Wirbelsäulentank',
      arms: 'Synapsenblitz-Spulenarme',
      legs: 'Nervenkabel-Schwebeleib',
    },
    skillHead: 'Psionischer Synapsenblitz',
    headSummary: 'Überlädt feindliche Nerven mit bioelektrischen Blitzen',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 2 },
    passiveTorso: 'Hochspannungs-Nährlösung',
    passiveSummary: '+27 % bioelektrischer Mutagen-Schub & Schildresonanz',
    passiveType: 'mutagen_surge',
    passiveValue: 27,
    skillArms: 'Nervensturm-Entladung',
    armsSummary: 'Entfesselt bioelektrische Blitzbögen über alle Gegner',
    armsExtra: { aoe: true, selfShield: 30 },
    traitLegs: 'Elektro-Levitation',
    materialIdentity: 'curious floating alchemical brain-dome construct encased in clear glass, polished brass rings, and glowing emerald-cyan preservation fluid',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS DOME HEAD ONLY: luminous intact crystal-glass sphere housing a glowing emerald-veined brain in brass gimbal rings — no face or jaws',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: spherical brass-and-copper alchemical containment pod with glowing green glass core-window and rubber conduits',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): articulated brass servo-tentacle arms tipped with glowing green glass syringe-pipettes',
      legs: 'ISOLATED 3/4-RIGHT FLOATING LOWER BODY ONLY: hovering brass anti-gravity coil ring trailing copper cables and small stabilizer thrusters',
    },
  },
  {
    archetypeId: 'stimmberserker',
    raceSlug: 'biohacked',
    archetypeName: 'Stimm-Berserker',
    namePrefix: 'Überdosis',
    nameNoun: 'Berserker',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: { hp: 446, atk: 72, def: 42, spd: 34, critRate: 22, headPower: 44, armsPower: 54 },
    partNames: {
      head: 'Injektorhelm-Rasereikopf',
      torso: 'Überdruck-Stimmpumpenbrust',
      arms: 'Kolossale Stimmfaust-Arme',
      legs: 'Hydrauliksehnen-Stampfer',
    },
    skillHead: 'Stimm-Rauschgebrüll',
    headSummary: 'Pumpt Kampfdrogen direkt ins Blut für +Tempo und Rüstungsbruch',
    headExtra: { speedBoostTurns: 2, defBreakTurns: 2 },
    passiveTorso: 'Tödliche Überdosis',
    passiveSummary: '+30 % Exekutions-Wucht im entfesselten Stimm-Blutrausch',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Stimmfaust-Vernichter',
    armsSummary: 'Rasende Schläge zermalmen das Ziel und heilen durch Adrenalin',
    armsExtra: { selfHeal: 30 },
    traitLegs: 'Unaufhaltsamer Rauschansturm',
    materialIdentity: 'hyper-muscular scarred crimson-and-olive bio-berserker flesh pumped full of glowing neon-emerald stim-injectors and iron harnesses',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: raging bio-stim berserker head with iron jaw-plate, glowing emerald stim-tubes plugged into temples, and roaring fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: hyper-muscular scarred mutant chest rigged with a rack of six glowing green stim-syringes and brass heart-pump',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): colossal vein-bulging bio-berserker arms with iron knuckle-plates and auto-injector pistons in the biceps',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: massive muscular stitched berserker legs reinforced with iron piston-braces and broken chain shackles',
    },
  },

  // ==========================================================================
  // 7. AQUATISCH (Tiefsee: 3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'muraene',
    raceSlug: 'aquatisch',
    archetypeName: 'Muräne',
    namePrefix: 'Riffschlund',
    nameNoun: 'Muräne',
    race: RaceId.Aquatisch,
    baseStars: 3,
    stats: { hp: 332, atk: 56, def: 29, spd: 36, critRate: 19, headPower: 36, armsPower: 41 },
    partNames: {
      head: 'Doppelkiefer-Muränenkopf',
      torso: 'Schleimschuppen-Aalrumpf',
      arms: 'Flossendorn-Reißarme',
      legs: 'Peitschenflossen-Aalschwanz',
    },
    skillHead: 'Schlundkiefer-Nachbiss',
    headSummary: 'Zweiter Rachenkiefer schnellt vor und reißt tiefe Wunden',
    headExtra: { dotDamage: 17, dotTurns: 2 },
    passiveTorso: 'Glatter Riffschleim',
    passiveSummary: '+19 % Ausweich- und Kontertempo im Nahkampf',
    passiveType: 'counter_haste',
    passiveValue: 19,
    skillArms: 'Dornenflossen-Schlitzer',
    armsSummary: 'Schneller Schnitt mit giftigen Flossenstacheln',
    armsExtra: { defBreakTurns: 1 },
    traitLegs: 'Aalwindungs-Schwanz',
    materialIdentity: 'mottled abyssal dark-teal and electric-ochre moray eel skin with dorsal fin-crests and translucent glass-like fangs',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ferocious deep-sea moray eel monster head with mottled dark-teal skin, secondary pharyngeal inner jaws, and needle glass-fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sinuous muscular dark-teal moray eel torso with jagged dorsal fin-crest running down the spine',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): sleek webbed abyssal-teal aquatic forearms armed with serrated fin-blades and hooked claws',
      legs: 'ISOLATED LOWER BODY ONLY (waist down, no torso): powerful coiled moray-eel tail lower body bordered by dark tattered fin-membranes',
    },
  },
  {
    archetypeId: 'koenigskrabbe',
    raceSlug: 'aquatisch',
    archetypeName: 'Königskrabbe',
    namePrefix: 'Riffpanzer',
    nameNoun: 'Königskrabbe',
    race: RaceId.Aquatisch,
    baseStars: 3,
    stats: { hp: 386, atk: 53, def: 46, spd: 23, critRate: 13, headPower: 33, armsPower: 44 },
    partNames: {
      head: 'Stielaugen-Krabbenkopf',
      torso: 'Seepocken-Krustenpanzer',
      arms: 'Brecherscheren-Krabbenarme',
      legs: 'Spinnenkrabben-Schreitbeine',
    },
    skillHead: 'Schaumblasen-Sprüher',
    headSummary: 'Salzschaum blendet das Ziel und schwächt die Rüstung',
    headExtra: { defBreakTurns: 1 },
    passiveTorso: 'Verkalkter Krustenpanzer',
    passiveSummary: 'Erzeugt zu Kampfbeginn +40 harten Muschelkalk-Schild',
    passiveType: 'steam_shield',
    passiveValue: 40,
    skillArms: 'Königsscheren-Knacker',
    armsSummary: 'Zermalmt Rüstungsplatten mit schwerer Brecherschere',
    armsExtra: { defBreakTurns: 2, selfShield: 22 },
    traitLegs: 'Sechsbein-Riffgang',
    materialIdentity: 'spiny dark rust-red and barnacle-encrusted deep-sea king crab shell with heavy crushing pincers',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: armored spiny dark-crimson king-crab monster head encrusted with barnacles, stalked black eyes, and foaming mouthparts',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: broad spiny rust-red crustacean carapace breastplate covered in sea-barnacles and jagged shell spikes',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): heavy spiny red-and-charcoal crab limbs ending in massive asymmetrical barnacle-covered crusher claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: armored crustacean waist with six long spiny king-crab walking legs',
    },
  },
  {
    archetypeId: 'panzerschildkroete',
    raceSlug: 'aquatisch',
    archetypeName: 'Panzer-Schildkröte',
    namePrefix: 'Schnapppanzer',
    nameNoun: 'Schildkröte',
    race: RaceId.Aquatisch,
    baseStars: 3,
    stats: { hp: 408, atk: 49, def: 49, spd: 20, critRate: 11, headPower: 34, armsPower: 40 },
    partNames: {
      head: 'Schnappschnabel-Krötenkopf',
      torso: 'Zackenpanzer-Rückenwall',
      arms: 'Schuppenschaufel-Pranken',
      legs: 'Ankerklauen-Stampfbeine',
    },
    skillHead: 'Eisenschnabel-Schnappbiss',
    headSummary: 'Scharfer Hornschnabel trennt Rüstungsplatten auf',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Undurchdringlicher Rückenschild',
    passiveSummary: 'Gewährt zu Kampfbeginn +44 gezackten Schildkröten-Panzer',
    passiveType: 'steam_shield',
    passiveValue: 44,
    skillArms: 'Flossenschild-Ramme',
    armsSummary: 'Schwerer Schildstoß verstärkt die eigene Barriere',
    armsExtra: { selfShield: 32 },
    traitLegs: 'Tiefsee-Standanker',
    materialIdentity: 'ancient stoic mossy sea-turtle guardian with emerald kelp, coral inlays, and calm wise golden eyes',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ancient wise sea-turtle head with calm golden eyes, smooth armored beak, and small barnacle-crown',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: broad domed emerald-and-slate sea-turtle carapace overgrown with lush sea-moss and glowing pearl-coral',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): sturdy armored sea-turtle flipper-gauntlets inlaid with coral plates',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: heavy stoic sea-turtle pillar legs with mossy shell-greaves',
    },
  },
  {
    archetypeId: 'hammerhai',
    raceSlug: 'aquatisch',
    archetypeName: 'Hammerhai',
    namePrefix: 'Sturmflut',
    nameNoun: 'Hammerhai',
    race: RaceId.Aquatisch,
    baseStars: 4,
    stats: { hp: 388, atk: 63, def: 38, spd: 34, critRate: 20, headPower: 40, armsPower: 47 },
    partNames: {
      head: 'Breitschädel-Hammerhaikopf',
      torso: 'Rückenflossen-Kiemenrumpf',
      arms: 'Klingenflossen-Pranken',
      legs: 'Sichelflossen-Jägerbeine',
    },
    skillHead: 'Breitschädel-Rammbiss',
    headSummary: 'Wuchtiger Hammerkopf-Stoß mit anschließendem Reißzahnbiss',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Blutwitterungs-Rausch',
    passiveSummary: '+25 % Exekutions-Schaden sobald Feinde Blut verlieren',
    passiveType: 'ember_exec',
    passiveValue: 25,
    skillArms: 'Flossenklingen-Wirbel',
    armsSummary: 'Peitschender Rundumschlag durch das feindliche Team',
    armsExtra: { aoe: true },
    traitLegs: 'Strömungs-Sprint',
    materialIdentity: 'battle-scarred slate-blue and pale-grey sharkskin with gill slits, dorsal fin, and rows of serrated triangular teeth',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: menacing hammerhead-shark monster head with wide T-shaped cephalofoil, scarred slate-blue skin, gill slits, and rows of serrated teeth',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: muscular battle-scarred slate-blue shark torso with rib-gills and a tall notched dorsal fin on the back',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): powerful sharkskin brawler arms with sharp pectoral fin-blades on the forearms and webbed claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: muscular aquatic predator hindlegs with finned calves and a powerful crescent shark-tail',
    },
  },
  {
    archetypeId: 'tiefseeanglerfisch',
    raceSlug: 'aquatisch',
    archetypeName: 'Tiefsee-Anglerfisch',
    namePrefix: 'Abgrundlicht',
    nameNoun: 'Anglerfisch',
    race: RaceId.Aquatisch,
    baseStars: 4,
    stats: { hp: 376, atk: 62, def: 35, spd: 31, critRate: 22, headPower: 42, armsPower: 45 },
    partNames: {
      head: 'Köderlaternen-Nadelmaul',
      torso: 'Tiefseedruck-Schlundrumpf',
      arms: 'Leuchtdorn-Greifarme',
      legs: 'Abgrundflossen-Lauerbeine',
    },
    skillHead: 'Irrlicht-Nadelkieferbiss',
    headSummary: 'Lockt das Ziel ins Leuchtlicht und schnappt gnadenlos zu',
    headExtra: { defBreakTurns: 2, selfHeal: 22 },
    passiveTorso: 'Abgrund-Verschlinger',
    passiveSummary: 'Entzieht Gegnern 22 % Lebensessenz im Dunkel der Tiefsee',
    passiveType: 'soul_leech',
    passiveValue: 22,
    skillArms: 'Stachelflossen-Riss',
    armsSummary: 'Reißt tiefe blutende Wunden mit glasartigen Flossendornen',
    armsExtra: { dotDamage: 19, dotTurns: 2 },
    traitLegs: 'Schlicklauer-Flossen',
    materialIdentity: 'abyssal pitch-indigo scaly skin, milky blind deep-sea eyes, long translucent needle teeth, and glowing cyan bioluminescent lure',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: horrifying abyssal anglerfish head with cavernous jaw full of long translucent needle-fangs, milky eyes, and glowing cyan forehead lantern-lure',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: bloated scarred abyssal-indigo deep-sea monster torso with glowing cyan bioluminescent spots and spiny fin-rays',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): gnarly abyssal-indigo webbed arms sprouted with glowing cyan fin-spines and long hooked talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: squat powerful deep-sea monster legs with tattered luminescent fins and barbed tail',
    },
  },
  {
    archetypeId: 'krokodil',
    raceSlug: 'aquatisch',
    archetypeName: 'Krokodil',
    namePrefix: 'Todesrollen',
    nameNoun: 'Krokodil',
    race: RaceId.Aquatisch,
    baseStars: 4,
    stats: { hp: 418, atk: 63, def: 45, spd: 26, critRate: 17, headPower: 41, armsPower: 47 },
    partNames: {
      head: 'Panzerschnauzen-Krokodilkopf',
      torso: 'Knochenschuppen-Rückenkamm',
      arms: 'Sumpfpranken-Reißarme',
      legs: 'Panzerschwanz-Stampfbeine',
    },
    skillHead: 'Todesrollen-Kieferbruch',
    headSummary: 'Klemmt das Ziel ein und zerreißt Rüstung in einer Todesrolle',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Osteoderm-Schuppenpanzer',
    passiveSummary: 'Verknöcherte Rückenschuppen bilden +42 Schutzschild',
    passiveType: 'steam_shield',
    passiveValue: 42,
    skillArms: 'Sumpfklauen-Zermalmer',
    armsSummary: 'Brutaler Klauenhieb mit blutigem Nachschaden',
    armsExtra: { dotDamage: 18, dotTurns: 2 },
    traitLegs: 'Peitschen-Panzerschwanz',
    materialIdentity: 'heavy dark swamp-olive and mud-charcoal crocodilian osteoderm armor scales with jagged conical teeth',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ferocious giant saltwater-crocodile head with long armored snout, slit golden eyes, and interlocking rows of conical white fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: hulking dark-olive crocodilian torso armored in raised square bone-scutes and pale ribbed belly-scales',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): muscular heavily-scaled crocodile forearms with ridged scutes and thick black rending claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: powerful scaly crocodile hindlegs and a massive serrated armor-plated crocodilian tail',
    },
  },
  {
    archetypeId: 'riesenkrake',
    raceSlug: 'aquatisch',
    archetypeName: 'Riesenkrake',
    namePrefix: 'Tiefsee',
    nameNoun: 'Krake',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: { hp: 438, atk: 67, def: 43, spd: 32, critRate: 20, headPower: 44, armsPower: 51 },
    partNames: {
      head: 'Krakenmantel-Schnabelhaupt',
      torso: 'Tiefseedruck-Tintenrumpf',
      arms: 'Saugnapf-Würgetentakel',
      legs: 'Achtarm-Tentakelgewirr',
    },
    skillHead: 'Abgrundtinte & Papageienschnabel',
    headSummary: 'Hüllt Gegner in Tiefseetinte und zerbricht Rüstung mit dem Hornschnabel',
    headExtra: { defBreakTurns: 2, dotDamage: 22, dotTurns: 2 },
    passiveTorso: 'Mahlstrom-Lebenssog',
    passiveSummary: 'Saugnäpfe entziehen Gegnern 25 % Lebensessenz',
    passiveType: 'soul_leech',
    passiveValue: 25,
    skillArms: 'Schiffbrecher-Tentakelpeitsche',
    armsSummary: 'Peitscht mit gewaltigen Tentakeln über das gesamte Gegnerteam',
    armsExtra: { aoe: true, selfHeal: 24 },
    traitLegs: 'Tentakel-Umschlingung',
    materialIdentity: 'rubbery deep crimson-purple and abyssal-slate cephalopod skin lined with toothed suction cups and glowing bioluminescent rings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: menacing kraken cephalopod head with bulbous scarred crimson-slate mantle hood, glaring yellow octopus eyes, and facial mouth-tentacles around a dark beak',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: muscular abyssal-crimson and slate-blue kraken torso encrusted with barnacles, bioluminescent pores, and coiled mantle-ridges',
      arms: 'ISOLATED PAIR OF TENTACLE ARMS ONLY (left and right limbs side-by-side, no torso): massive muscular kraken whip-tentacle arms lined with heavy toothed suction cups',
      legs: 'ISOLATED TENTACLE LOWER BODY ONLY (waist down, no torso, no human legs): writhing mass of thick powerful giant-squid and octopus tentacles with barbed suckers coiled as lower body',
    },
  },
  {
    archetypeId: 'weisserhai',
    raceSlug: 'aquatisch',
    archetypeName: 'Weißer Hai',
    namePrefix: 'Blutrausch',
    nameNoun: 'Megalodon',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: { hp: 448, atk: 72, def: 44, spd: 35, critRate: 24, headPower: 46, armsPower: 53 },
    partNames: {
      head: 'Reißzahnschlund-Haikopf',
      torso: 'Narbenflossen-Megalodonrumpf',
      arms: 'Ankerklingen-Haipranken',
      legs: 'Sturmflosse-Jägerläufe',
    },
    skillHead: 'Megalodon-Entzweibiss',
    headSummary: 'Kolossaler Kiefer zermalmt Schilde und verursacht schwere Blutung',
    headExtra: { defBreakTurns: 2, dotDamage: 24, dotTurns: 2 },
    passiveTorso: 'Ozean-Exekutionsrausch',
    passiveSummary: '+30 % Exekutions-Schaden gegen blutende oder geschwächte Feinde',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Blutflut-Klauensturm',
    armsSummary: 'Brutale Prankenhiebe mit Tempo-Schub',
    armsExtra: { speedBoostTurns: 2, selfHeal: 24 },
    traitLegs: 'Torpedo-Vortrieb',
    materialIdentity: 'battle-scarred deep ocean-grey upper sharkskin and stark bone-white underbelly with harpoon scars and rows of giant serrated white teeth',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: terrifying great-white megalodon shark head with scarred steel-grey snout, white jaws, black predator eyes, and triple rows of serrated fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: massive muscular steel-grey and bone-white shark chest crossed by old harpoon scars with a tall battle-notched dorsal fin',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): colossal scarred grey-and-white shark-brawler arms with serrated fin-edges and hooked claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: powerful muscular shark-predator hindlegs with fin-spurs and a sweeping caudal shark tail',
    },
  },

  // ==========================================================================
  // 8. DRAKONISCH (Lüfte: 3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'schattenrabe',
    raceSlug: 'drakonisch',
    archetypeName: 'Schattenrabe',
    namePrefix: 'Galgen',
    nameNoun: 'Rabe',
    race: RaceId.Drakonisch,
    baseStars: 3,
    stats: { hp: 312, atk: 55, def: 28, spd: 39, critRate: 20, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Pechschnabel-Rabenhaupt',
      torso: 'Nachtgefieder-Schwingenrumpf',
      arms: 'Federklingen-Krallenarme',
      legs: 'Galgenkrallen-Vogelläufe',
    },
    skillHead: 'Augenpicker-Schnabelstoß',
    headSummary: 'Präziser Schnabelhieb mit hoher Krit-Gefahr',
    headExtra: { defBreakTurns: 1, speedBoostTurns: 2 },
    passiveTorso: 'Omen-Schwingen',
    passiveSummary: '+19 % Konter-Initiative aus dem dunklen Höhenwind',
    passiveType: 'counter_haste',
    passiveValue: 19,
    skillArms: 'Schwarzfeder-Klingenwurf',
    armsSummary: 'Schleudert messerscharfe Schwungfedern auf alle Feinde',
    armsExtra: { aoe: true },
    traitLegs: 'Sturzflug-Fänge',
    materialIdentity: 'iridescent pitch-black raven plumage with dark-slate beak, bone trinkets, and razor black talons',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ominous giant shadow-raven head with glossy pitch-black feathers, long sharp slate-black beak, and piercing amber-red eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: dark feathered avian-harpy chest with bone talismans and spread iridescent black raven wings on the back',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): black-feathered avian forearms tapering into scaly dark-grey talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: digitigrade scaly black bird-of-prey hindlegs with sharp grasping raven talons and fan of black tail feathers',
    },
  },
  {
    archetypeId: 'knochengeier',
    raceSlug: 'drakonisch',
    archetypeName: 'Knochengeier',
    namePrefix: 'Aas',
    nameNoun: 'Geier',
    race: RaceId.Drakonisch,
    baseStars: 3,
    stats: { hp: 344, atk: 54, def: 33, spd: 33, critRate: 17, headPower: 35, armsPower: 41 },
    partNames: {
      head: 'Hakenschnabel-Geierschädel',
      torso: 'Knochenkragen-Schwingenbrust',
      arms: 'Aasreißer-Schwingenarme',
      legs: 'Schlachtfeld-Greiffänge',
    },
    skillHead: 'Knochenbrecher-Schnabelhieb',
    headSummary: 'Spaltet Rüstungsplatten wie spröde Markknochen',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Aaskreisen-Exekution',
    passiveSummary: '+22 % Zusatzschaden gegen bereits geschwächte Beute',
    passiveType: 'ember_exec',
    passiveValue: 22,
    skillArms: 'Reißklauen-Sturz',
    armsSummary: 'Stürzt sich auf verwundete Gegner und heilt sich',
    armsExtra: { selfHeal: 22 },
    traitLegs: 'Sehnige Geierfänge',
    materialIdentity: 'ragged ash-brown vulture feathers, bone-white skull collar ruff, and scarred hooked carrion beak',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: carrion bone-vulture head with wrinkled pale-grey skin, heavy hooked bone-crushing beak, and ragged ash-feather neck ruff',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: rugged brown-and-ash feathered vulture chest adorned with bone trophy necklace and wide tattered scavenger wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): sinewy feathered vulture forearms with bone wrist-guards and hooked carrion talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: scaly ash-grey avian vulture hindlegs with long curved talons and ragged tail plumes',
    },
  },
  {
    archetypeId: 'nachteule',
    raceSlug: 'drakonisch',
    archetypeName: 'Nacht-Eule',
    namePrefix: 'Lautlos',
    nameNoun: 'Eule',
    race: RaceId.Drakonisch,
    baseStars: 3,
    stats: { hp: 336, atk: 53, def: 32, spd: 36, critRate: 19, headPower: 34, armsPower: 40 },
    partNames: {
      head: 'Federohr-Eulenhaupt',
      torso: 'Mondgefieder-Schwingenrumpf',
      arms: 'Samtschwingen-Fangarme',
      legs: 'Nachtjäger-Greifkrallen',
    },
    skillHead: 'Durchdringender Nachtblick',
    headSummary: 'Erspäht jede Lücke in der Dunkelheit und beschleunigt',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Lautloses Samtgefieder',
    passiveSummary: 'Reinigt 1 Debuff und gewährt +14 % Nachtwind-Schutz',
    passiveType: 'radiant_ward',
    passiveValue: 14,
    skillArms: 'Lautloser Fänge-Griff',
    armsSummary: 'Überraschender Klauengriff aus dem Schatten',
    armsExtra: { defBreakTurns: 1, selfShield: 20 },
    traitLegs: 'Wende-Greiffänge',
    materialIdentity: 'mottled silver-ash and dark-umber horned owl plumage with luminous golden moon-eyes and black curved talons',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: fierce horned great-owl head with tall ear-tuft feathers, large glowing golden eyes, and sharp black hooked beak',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: thick mottled silver-ash and dark-brown feathered owl chest with wide silent-flight wings spread behind',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): heavily feathered silver-and-umber owl forearms ending in powerful black raptor talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: feathered owl-raptor hindlegs down to massive curved black talons and barred tail feathers',
    },
  },
  {
    archetypeId: 'vampirfledermaus',
    raceSlug: 'drakonisch',
    archetypeName: 'Vampir-Fledermaus',
    namePrefix: 'Nachtschwingen',
    nameNoun: 'Fledermaus',
    race: RaceId.Drakonisch,
    baseStars: 4,
    stats: { hp: 358, atk: 62, def: 33, spd: 40, critRate: 22, headPower: 39, armsPower: 46 },
    partNames: {
      head: 'Schallohr-Fledermauskopf',
      torso: 'Lederhaut-Flügelbrust',
      arms: 'Flughaut-Krallenarme',
      legs: 'Hängekrallen-Nachtbeine',
    },
    skillHead: 'Ultraschall-Kreischbiss',
    headSummary: 'Betäubende Schallwelle gefolgt von blutsaugendem Biss',
    headExtra: { defBreakTurns: 2, selfHeal: 22 },
    passiveTorso: 'Blutdurst der Lüfte',
    passiveSummary: 'Saugt mit jedem Angriff 22 % Lebensessenz aus dem Gegner',
    passiveType: 'soul_leech',
    passiveValue: 22,
    skillArms: 'Flughaut-Schallsturm',
    armsSummary: 'Schneidende Schallwellen treffen alle Feinde',
    armsExtra: { aoe: true },
    traitLegs: 'Kopfüber-Sprungkrallen',
    materialIdentity: 'dark charcoal-furred chiropteran beast hide with large ribbed ribbed bat ears, crimson fangs, and leathery wing membranes',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: ferocious giant vampire-bat monster head with tall ribbed bat ears, leaf-nose snout, red eyes, and bared blood-fangs',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: muscular dark-charcoal furred bat-beast chest with wide leathery clawed bat-wings folded behind the shoulders',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): sinewy chiropteran forearms with scalloped dark leather wing-membranes and hooked thumb-claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: agile furred bat-beast hindlegs ending in five curved hanging talons',
    },
  },
  {
    archetypeId: 'sturmkondor',
    raceSlug: 'drakonisch',
    archetypeName: 'Sturm-Kondor',
    namePrefix: 'Sturmschwingen',
    nameNoun: 'Kondor',
    race: RaceId.Drakonisch,
    baseStars: 4,
    stats: { hp: 382, atk: 61, def: 38, spd: 39, critRate: 21, headPower: 39, armsPower: 46 },
    partNames: {
      head: 'Gipfelsturm-Kondorhaupt',
      torso: 'Orkanfeder-Brustpanzer',
      arms: 'Aufwind-Schwingenklingen',
      legs: 'Felsklippen-Adlerfänge',
    },
    skillHead: 'Sturmböen-Schnabelsturz',
    headSummary: 'Stürzt mit Orkanwucht herab und gewährt dem Träger Tempo',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Aufwind-Schild',
    passiveSummary: 'Reinigt 1 Debuff und hüllt sich in +18 % Sturmwind-Barriere',
    passiveType: 'radiant_ward',
    passiveValue: 18,
    skillArms: 'Orkanschwingen-Feger',
    armsSummary: 'Peitscht eine schneidende Windhose über alle Gegner',
    armsExtra: { aoe: true, selfShield: 22 },
    traitLegs: 'Gipfelsturm-Fänge',
    materialIdentity: 'storm-slate and bronze-tipped giant condor plumage with crackling amber-gold wind-sparks and bronze talon guards',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: noble fierce storm-condor raptor head with slate-grey crest feathers, white neck-ruff, and sharp bronze-sheathed beak',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: armored bronze-and-slate feathered raptor chest with vast sweeping condor storm-wings on the back',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): powerful slate-feathered condor forearms armored with engraved bronze vambraces and sharp talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sturdy feathered avian raptor hindlegs with bronze greaves, golden talons, and wide tail-feathers',
    },
  },
  {
    archetypeId: 'basilisk',
    raceSlug: 'drakonisch',
    archetypeName: 'Basilisk',
    namePrefix: 'starrblick',
    nameNoun: 'Basilisk',
    race: RaceId.Drakonisch,
    baseStars: 4,
    stats: { hp: 398, atk: 63, def: 42, spd: 33, critRate: 20, headPower: 41, armsPower: 47 },
    partNames: {
      head: 'Hahnenkamm-Basiliskenkopf',
      torso: 'Giftfeder-Drachenschuppenrumpf',
      arms: 'Steinblick-Drachenklauen',
      legs: 'Schuppenschweif-Hühnerfänge',
    },
    skillHead: 'Versteinernder Giftbiss',
    headSummary: 'Starrer Blick und Giftzähne brechen Rüstung und vergiften',
    headExtra: { defBreakTurns: 2, dotDamage: 20, dotTurns: 2 },
    passiveTorso: 'Basaltschuppen-Gefieder',
    passiveSummary: 'Giftige Schuppenfedern verletzen jeden Nahkampf-Angreifer',
    passiveType: 'thorn_venom',
    passiveValue: 22,
    skillArms: 'Basilisken-Reißklaue',
    armsSummary: 'Schwerer Klauenhieb gegen geschwächte Ziele',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Dornenschweif-Läufer',
    materialIdentity: 'hybrid dark-emerald dragon scales and ragged crimson cockatrice feathers with petrifying glowing yellow eyes',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: sinister basilisk-cockatrice head with jagged crimson comb-crest, hooked venomous beak-fangs, and glowing petrifying yellow eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: armored dark-emerald reptile scales blended with ragged crimson feathers and spiny draconic half-wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): scaly emerald-and-crimson feathered draconic forearms ending in long black talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: powerful scaly avian-reptile hindlegs with spurred talons and a long barbed serpent-dragon tail',
    },
  },
  {
    archetypeId: 'greifadler',
    raceSlug: 'drakonisch',
    archetypeName: 'Greif-Adler',
    namePrefix: 'Königsgreifen',
    nameNoun: 'Greif',
    race: RaceId.Drakonisch,
    baseStars: 5,
    stats: { hp: 428, atk: 68, def: 43, spd: 39, critRate: 23, headPower: 44, armsPower: 51 },
    partNames: {
      head: 'Goldkronen-Greifenhaupt',
      torso: 'Sturmschwingen-Greifenharnisch',
      arms: 'Adlerklauen-Prankenarme',
      legs: 'Löwengreifen-Hinterläufe',
    },
    skillHead: 'Königsgreifen-Sturzstoß',
    headSummary: 'Blitzschneller Schnabelsturz bricht Deckung und beschleunigt',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 2 },
    passiveTorso: 'Erhabene Greifenschwingen',
    passiveSummary: 'Reinigt 1 Debuff und schirmt mit +24 % Sturmbarriere ab',
    passiveType: 'radiant_ward',
    passiveValue: 24,
    skillArms: 'Goldklauen-Kreuzsturz',
    armsSummary: 'Fegt mit Schwingen und Fängen über alle Feinde hinweg',
    armsExtra: { aoe: true, selfShield: 28 },
    traitLegs: 'Greifen- Königssprung',
    materialIdentity: 'regal ivory-and-bronze eagle feathers merged with golden lion-hide and engraved antique-gold war armor',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: majestic ferocious royal griffin-eagle head with ivory-and-bronze feathers, feathered ear-crests, and razor gilded eagle beak',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: engraved antique-gold and bronze chestplate over feathered griffin breast with grand sweeping eagle wings on the back',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): armored feathered griffin forearms with bronze pauldrons ending in deadly curved golden eagle talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: muscular golden-furred and feathered griffin hindlegs with clawed paws, bronze greaves, and tufted tail',
    },
  },
  {
    archetypeId: 'wyverndrache',
    raceSlug: 'drakonisch',
    archetypeName: 'Wyvern-Drache',
    namePrefix: 'Drachenfeuer',
    nameNoun: 'Wyvern',
    race: RaceId.Drakonisch,
    baseStars: 5,
    stats: { hp: 458, atk: 73, def: 47, spd: 36, critRate: 24, headPower: 47, armsPower: 54 },
    partNames: {
      head: 'Hörnerkronen-Drachenhaupt',
      torso: 'Drachenschuppen-Flügelbrust',
      arms: 'Flammenklauen-Drachenarme',
      legs: 'Dornenschweif-Drachenläufe',
    },
    skillHead: 'Aschenfeuer-Drachenodem',
    headSummary: 'Lodernder Drachenatem verbrennt das Ziel und schmilzt Rüstung',
    headExtra: { dotDamage: 26, dotTurns: 2, defBreakTurns: 2 },
    passiveTorso: 'Drachenherz-Glut',
    passiveSummary: '+30 % vernichtender Drachenzorn gegen angeschlagene Gegner',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Wyvernklauen-Feuersturm',
    armsSummary: 'Zerreißt die gesamte Feindreihe in einem Sturm aus Klauen und Glut',
    armsExtra: { aoe: true },
    traitLegs: 'Stachelschweif-Schwung',
    materialIdentity: 'jagged charcoal-obsidian and smoldering crimson dragon scales with swept horns, ember-glowing throat plates, and tattered wyvern wings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: apex wyvern-dragon head with swept obsidian horns, crimson-black scales, amber dragon eyes, and smoking maw',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: scaled obsidian-and-crimson dragon chest with warm ember throat-seams and clawed wyvern wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): muscular dragon-scaled forearms plated in dark scutes ending in curved dragon talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY & LEGS ONLY: digitigrade dragon-scaled hindlegs with heavy talons and a long wyvern tail',
    },
  },

  // ==========================================================================
  // 9. HIMMLISCH (Strenge, erhabene Pracht: 3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'glockenwaechter',
    raceSlug: 'himmlisch',
    archetypeName: 'Heiligtums-Glocke',
    namePrefix: 'Glocken',
    nameNoun: 'Wächter',
    race: RaceId.Himmlisch,
    baseStars: 3,
    stats: { hp: 372, atk: 46, def: 42, spd: 26, critRate: 12, headPower: 31, armsPower: 37 },
    partNames: {
      head: 'Gloriolen-Glockenkrone',
      torso: 'Messingglocken-Klangkörper',
      arms: 'Seidenband-Schwingarme',
      legs: 'Schwebeglocken-Saum',
    },
    skillHead: 'Resonanz-Bußschlag',
    headSummary: 'Tiefer Glockenschlag erschüttert gegnerische Rüstung',
    headExtra: { defBreakTurns: 1 },
    passiveTorso: 'Heiligtums-Nachhall',
    passiveSummary: 'Gewährt einen schützenden Klangschild zu Kampfbeginn',
    passiveType: 'radiant_ward',
    passiveValue: 22,
    skillArms: 'Schwingenband-Segen',
    armsSummary: 'Lichtbänder schlagen zu und stärken den eigenen Schild',
    armsExtra: { selfShield: 22 },
    traitLegs: 'Schwebende Glockenruhe',
    materialIdentity: 'burnished temple-bronze bell metal, ivory angelic wings, floating golden halo crown, and inscribed silk prayer ribbons',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: floating ornate golden sun-halo crown above a polished bronze bell-cap crest, serene and faceless',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: engraved temple-bronze sanctuary bell torso framed by white feathered wing-shoulders and golden silk ribbons',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): graceful white-feathered wing-arms trailing inscribed golden silk ribbons',
      legs: 'ISOLATED 3/4-RIGHT FLOATING LOWER BODY ONLY: wide flared bronze bell skirt rim with suspended golden clapper floating serenely above ground',
    },
  },
  {
    archetypeId: 'lichthirsch',
    raceSlug: 'himmlisch',
    archetypeName: 'Astral-Hirsch',
    namePrefix: 'Astral',
    nameNoun: 'Hirsch',
    race: RaceId.Himmlisch,
    baseStars: 3,
    stats: { hp: 348, atk: 52, def: 31, spd: 37, critRate: 16, headPower: 34, armsPower: 39 },
    partNames: {
      head: 'Goldgeweih-Hirschhaupt',
      torso: 'Elfenbeinfell-Brustschmuck',
      arms: 'Lichthuf-Vorderläufe',
      legs: 'Sternenpfad-Hirschkörper',
    },
    skillHead: 'Lichtkronen-Stoß',
    headSummary: 'Anmutiger Geweihstoß mit heilendem Sternenglanz',
    headExtra: { selfHeal: 18 },
    passiveTorso: 'Reinheits-Aura',
    passiveSummary: 'Sanfter Lichtschleier dämpft eingehende Treffer',
    passiveType: 'radiant_ward',
    passiveValue: 20,
    skillArms: 'Silberhuf-Sprung',
    armsSummary: 'Schneller Vorderhuf-Hieb mit Tempo-Segen',
    armsExtra: { speedBoostTurns: 2 },
    traitLegs: 'Astraler Vierbeiner-Lauf',
    materialIdentity: 'immaculate pearl-white deer coat, luminous golden branching antlers, sapphire-inlaid gold collar, and pale-gold hooves',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: noble serene white stag head with calm sapphire eyes, closed muzzle, and radiant golden branching antlers',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sleek pearl-white fur chest adorned with an ornate gold-and-sapphire celestial pectoral collar',
      arms: 'ISOLATED 3/4-RIGHT FORELIMBS (BACK & FRONT): slender white cervine forelimbs with golden filigree bracers and polished gold hooves',
      legs: 'ISOLATED 3/4-RIGHT CENTAUR LOWER BODY ONLY: graceful pearl-white stag quadruped centaur body with golden hooves and soft celestial glow',
    },
  },
  {
    archetypeId: 'porzellaneule',
    raceSlug: 'himmlisch',
    archetypeName: 'Kronen-Eule',
    namePrefix: 'Weisheits',
    nameNoun: 'Eule',
    race: RaceId.Himmlisch,
    baseStars: 3,
    stats: { hp: 336, atk: 53, def: 33, spd: 35, critRate: 18, headPower: 35, armsPower: 39 },
    partNames: {
      head: 'Diadem-Schleiereulenhaupt',
      torso: 'Goldfiligran-Federharnisch',
      arms: 'Schwingenfeder-Greifklauen',
      legs: 'Elfenbeinkrallen-Stand',
    },
    skillHead: 'Allsehender Sternenblick',
    headSummary: 'Durchdringender Blick deckt gegnerische Schwächen auf',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Stille Wacht',
    passiveSummary: '+18 % Initiative-Reaktion durch lautlose Schwingen',
    passiveType: 'counter_haste',
    passiveValue: 18,
    skillArms: 'Goldfeder-Streich',
    armsSummary: 'Präziser Schwingenhieb aus der Höhe',
    armsExtra: { selfShield: 18 },
    traitLegs: 'Lautloser Krallenstand',
    materialIdentity: 'snow-white and warm-taupe owl plumage armored in delicate engraved gold filigree plates and floating crown diadem',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: dignified barn-owl guardian head with calm golden eyes, smooth beak, and floating golden crown diadem',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: layered white-and-gold feathered chest armored in finely engraved golden filigree breastplate',
      arms: 'ISOLATED 3/4-RIGHT WING-ARMS (BACK & FRONT): regal feathered owl wing-arms edged with golden filigree pauldrons and ivory talons',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: sturdy feathered owl legs with gold-ringed greaves and polished ivory talons',
    },
  },
  {
    archetypeId: 'marmorkoloss',
    raceSlug: 'himmlisch',
    archetypeName: 'Marmor-Wächter',
    namePrefix: 'Marmor',
    nameNoun: 'Wächter',
    race: RaceId.Himmlisch,
    baseStars: 4,
    stats: { hp: 432, atk: 56, def: 48, spd: 23, critRate: 12, headPower: 37, armsPower: 45 },
    partNames: {
      head: 'Alabaster-Visierhelm',
      torso: 'Saphirrunen-Marmorbrust',
      arms: 'Säulenstein-Schildfäuste',
      legs: 'Tempelpfeiler-Standbeine',
    },
    skillHead: 'Urteil des Schweigens',
    headSummary: 'Wuchtiger Lichtimpuls aus dem geschlossenen Visier',
    headExtra: { selfShield: 28 },
    passiveTorso: 'Geweihter Alabaster',
    passiveSummary: 'Massiver Licht- und Steinschild schützt vor Treffern',
    passiveType: 'radiant_ward',
    passiveValue: 26,
    skillArms: 'Tempelsäulen-Schmetterhieb',
    armsSummary: 'Zerschmetternder Marmorfäuste-Schlag bricht Deckung',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Unerschütterliches Fundament',
    materialIdentity: 'carved white Carrara marble plates trimmed in antique gold relief and glowing sky-blue sapphire runes',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: stoic smooth white marble guardian helm with a narrow glowing sky-blue T-visor slit and gold trim',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: broad carved white marble cuirass inlaid with antique gold trim and glowing sapphire rune-stones',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): heavy sculpted white marble gauntleted arms with golden pauldrons and sapphire knuckle-gems',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: monumental white marble pillar-greaves with gold-trimmed knee guards and heavy stone sabatons',
    },
  },
  {
    archetypeId: 'sonnenphoenix',
    raceSlug: 'himmlisch',
    archetypeName: 'Sonnen-Phönix',
    namePrefix: 'Sonnen',
    nameNoun: 'Phönix',
    race: RaceId.Himmlisch,
    baseStars: 4,
    stats: { hp: 368, atk: 63, def: 32, spd: 39, critRate: 20, headPower: 40, armsPower: 46 },
    partNames: {
      head: 'Sonnenkamm-Phönixhaupt',
      torso: 'Goldgefieder-Lichtbrust',
      arms: 'Glutschwingen-Fächerarme',
      legs: 'Lichtschweif-Schwebegefieder',
    },
    skillHead: 'Morgenröte-Strahl',
    headSummary: 'Reines Sonnenfeuer verbrennt Feinde und heilt leicht',
    headExtra: { dotDamage: 20, dotTurns: 2, selfHeal: 16 },
    passiveTorso: 'Wiedergeburts-Wärme',
    passiveSummary: 'Regeneriert stetig Lebenskraft im heiligen Licht',
    passiveType: 'regen_spore',
    passiveValue: 24,
    skillArms: 'Sonnenfächer-Sturm',
    armsSummary: 'Weitreichende Lichtwelle über alle Gegner',
    armsExtra: { aoe: true },
    traitLegs: 'Schwebender Lichtschweif',
    materialIdentity: 'radiant white-gold and warm amber plumage with luminous sun-halo crest and trailing golden tail ribbons',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: majestic serene phoenix head in cream-white and gold feathers crowned by a radiant sun-halo crest',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: noble white-and-gold feathered avian chest glowing softly with warm dawn light',
      arms: 'ISOLATED 3/4-RIGHT WING-ARMS (BACK & FRONT): sweeping golden-white phoenix wings with luminous amber feather tips',
      legs: 'ISOLATED 3/4-RIGHT FLOATING LOWER BODY ONLY: hovering golden phoenix talons and long flowing radiant tail-plumes',
    },
  },
  {
    archetypeId: 'alabastereinhorn',
    raceSlug: 'himmlisch',
    archetypeName: 'Alabaster-Pegasus',
    namePrefix: 'Alabaster',
    nameNoun: 'Einhorn',
    race: RaceId.Himmlisch,
    baseStars: 4,
    stats: { hp: 386, atk: 58, def: 37, spd: 38, critRate: 17, headPower: 39, armsPower: 44 },
    partNames: {
      head: 'Spiralhorn-Pegasushaupt',
      torso: 'Schwingenharnisch-Brust',
      arms: 'Goldhuf-Lanzenarme',
      legs: 'Wolkenstürmer-Zentaurenleib',
    },
    skillHead: 'Sternenhorn-Lanzenstoß',
    headSummary: 'Durchbohrt feindliche Rüstung mit reinem Lichthorn',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Himmelsritt-Anmut',
    passiveSummary: '+20 % Initiative-Schub nach gegnerischen Aktionen',
    passiveType: 'counter_haste',
    passiveValue: 20,
    skillArms: 'Flügelhuf-Segensstoß',
    armsSummary: 'Kraftvoller Hufschlag mit heilendem Lichtimpuls',
    armsExtra: { selfHeal: 22 },
    traitLegs: 'Geflügelter Zentaurengalopp',
    materialIdentity: 'silky pearl-white equine coat, spiraled ivory-gold unicorn horn, feathered wings, and gold-filigree barding',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: noble calm white unicorn head with spiraled golden horn, flowing silver-white mane, and gentle blue eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: graceful white-and-gold armored centaur chest flanked by swept white feathered wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): armored ivory-and-gold paladin gauntlets adorned with small white feather-crests',
      legs: 'ISOLATED 3/4-RIGHT CENTAUR LOWER BODY ONLY: majestic white winged equine centaur body with golden barding straps and gleaming gold hooves',
    },
  },
  {
    archetypeId: 'ophanimseraph',
    raceSlug: 'himmlisch',
    archetypeName: 'Ophanim-Seraph',
    namePrefix: 'Ophanim',
    nameNoun: 'Seraph',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: { hp: 438, atk: 68, def: 46, spd: 34, critRate: 19, headPower: 45, armsPower: 51 },
    partNames: {
      head: 'Augenring-Sphärenkrone',
      torso: 'Uhrwerk-Seraphenharnisch',
      arms: 'Lichtreif-Schwingenarme',
      legs: 'Ophanim-Kreiselringe',
    },
    skillHead: 'Tausendaugen-Offenbarung',
    headSummary: 'Brennendes Sphärenlicht durchdringt jede Deckung',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Ewige Sphärenharmonie',
    passiveSummary: 'Mächtiger Lichtschild umhüllt das Wesen im Kampf',
    passiveType: 'radiant_ward',
    passiveValue: 30,
    skillArms: 'Seraphenring-Entladung',
    armsSummary: 'Konzentrische Goldringe entladen heiliges Licht auf alle Feinde',
    armsExtra: { aoe: true, selfShield: 24 },
    traitLegs: 'Schwebende Ophanim-Räder',
    materialIdentity: 'interlocking concentric engraved gold rings set with calm sapphire eyes, radiant core light, ivory plate, and six golden wings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: sublime interlocking golden Ophanim gyroscope rings studded with calm sapphire eyes around a radiant light core',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sacred ivory-and-gold inscribed celestial armor chest flanked by small golden seraph wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): articulated ivory-and-gold mechanical seraph arms encircled by floating halos of light',
      legs: 'ISOLATED 3/4-RIGHT FLOATING LOWER BODY ONLY: hovering concentric golden eye-studded Ophanim wheels draped by folded golden seraph wings',
    },
  },
  {
    archetypeId: 'erzengelmonarch',
    raceSlug: 'himmlisch',
    archetypeName: 'Porzellan-Erzengel',
    namePrefix: 'Gloriolen',
    nameNoun: 'Erzengel',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: { hp: 452, atk: 66, def: 49, spd: 32, critRate: 18, headPower: 44, armsPower: 52 },
    partNames: {
      head: 'Sonnenkranz-Porzellanmaske',
      torso: 'Elfenbein-Erzengelharnisch',
      arms: 'Goldschwingen-Richterarme',
      legs: 'Heiligtums-Plattenbeine',
    },
    skillHead: 'Stilles Urteil der Gloriole',
    headSummary: 'blendender Sonnenkranz schwächt Gegner und schützt',
    headExtra: { selfShield: 30, defBreakTurns: 1 },
    passiveTorso: 'Unantastbare Pracht',
    passiveSummary: 'Erhabener Segensschild der oberen Sphäre',
    passiveType: 'radiant_ward',
    passiveValue: 32,
    skillArms: 'Sonnenklingen-Richtspruch',
    armsSummary: 'Goldene Lichtklinge richtet über die gesamte Feindreihe',
    armsExtra: { aoe: true },
    traitLegs: 'Erhabener Tempelschritt',
    materialIdentity: 'smooth white porcelain mask with gold filigree, radiant sun-ray halo, ivory-and-gold plate armor, and tall golden-white wings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT MASK HEAD ONLY: serene white porcelain angel mask with gold filigree forehead motifs and a radiant spiked golden sun-halo',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: regal ivory-and-gold engraved plate cuirass with wax purity seal and grand golden-white feathered wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): noble ivory-and-gold plate gauntlets embossed with winged emblems',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: dignified ivory-and-gold paladin tassets, winged knee-plates, and white tabard',
    },
  },

  // ==========================================================================
  // 10. DÄMONISCH (Dekadenter Adel & Abgrund-Unholde: 3× 3★, 3× 4★, 2× 5★)
  // ==========================================================================
  {
    archetypeId: 'spiegelimp',
    raceSlug: 'daemonisch',
    archetypeName: 'Masken-Kobold',
    namePrefix: 'Spiegel',
    nameNoun: 'Kobold',
    race: RaceId.Daemonisch,
    baseStars: 3,
    stats: { hp: 312, atk: 56, def: 25, spd: 40, critRate: 22, headPower: 34, armsPower: 40 },
    partNames: {
      head: 'Halbmond-Narrenmaske',
      torso: 'Samtwams-Schellenbrust',
      arms: 'Spiegelscherben-Greifer',
      legs: 'Bocksfuß-Sprungstelzen',
    },
    skillHead: 'Spottspiegel-Blendung',
    headSummary: 'Trügerisches Spiegelspiel bringt Gegner aus dem Gleichgewicht',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Hofnarren-Tücke',
    passiveSummary: '+19 % Initiative-Schub durch unberechenbare Sprünge',
    passiveType: 'counter_haste',
    passiveValue: 19,
    skillArms: 'Scherbenfächer-Wurf',
    armsSummary: 'Scharfe Siegelscherben ritzen feindliche Rüstung auf',
    armsExtra: { defBreakTurns: 1 },
    traitLegs: 'Schwebender Bocksfuß-Tanz',
    materialIdentity: 'split gold-and-onyx theater mask, plum-velvet court doublet with brass bells, violet illusory flames, and nimble cloven hooves',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT MASK HEAD ONLY: whimsical split gold-and-onyx crescent theater mask with curled brass hornlets and sly painted smile',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: dapper plum-and-crimson velvet jester doublet trimmed with gold braid and small brass court bells',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): nimble indigo-skinned imp arms in velvet cuffs holding floating mirror-glass shards',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: agile digitigrade cloven demon legs hovering lightly over wisps of violet court-flame',
    },
  },
  {
    archetypeId: 'samtspinne',
    raceSlug: 'daemonisch',
    archetypeName: 'Rubin-Abgrundspinne',
    namePrefix: 'Samt',
    nameNoun: 'Spinne',
    race: RaceId.Daemonisch,
    baseStars: 3,
    stats: { hp: 342, atk: 55, def: 31, spd: 35, critRate: 18, headPower: 34, armsPower: 41 },
    partNames: {
      head: 'Rubinaugen-Spinnenkrone',
      torso: 'Purpursamt-Chitinkorsett',
      arms: 'Goldfaden-Weberklauen',
      legs: 'Achtbein-Samtleib',
    },
    skillHead: 'Seidenbiss-Paralyse',
    headSummary: 'Ätzender Giftbiss aus juwelenbesetzten Cheliceren',
    headExtra: { dotDamage: 18, dotTurns: 2 },
    passiveTorso: 'Karmesin-Seidennetz',
    passiveSummary: 'Vergiftet Angreifer in klebrigen Abgrundfäden',
    passiveType: 'thorn_venom',
    passiveValue: 19,
    skillArms: 'Purpurfaden-Schnitt',
    armsSummary: 'Rasiermesserscharfe Seidenfäden schneiden durch Rüstung',
    armsExtra: { defBreakTurns: 1 },
    traitLegs: 'Achtbein-Abgrundschritt',
    materialIdentity: 'velvety midnight-violet and obsidian arachnid carapace inlaid with faceted ruby eye-gems and fine gold filigree',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: regal abyssal spider head in midnight-violet velvet chitin set with cluster of faceted ruby-gem eyes and gold hornlets',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sculpted obsidian-and-burgundy velvet chitin corset inlaid with delicate golden web-filigree',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): slender obsidian arachnid weaver-arms spinning taut golden-crimson silk threads between razor claws',
      legs: 'ISOLATED 3/4-RIGHT ARACHNID LOWER BODY ONLY: eight-legged midnight-violet velvet spider body and jewelled abdomen with raised V-pelvis socket',
    },
  },
  {
    archetypeId: 'rauchthurifer',
    raceSlug: 'daemonisch',
    archetypeName: 'Weihrauch-Kultist',
    namePrefix: 'Weihrauch',
    nameNoun: 'Thurifer',
    race: RaceId.Daemonisch,
    baseStars: 3,
    stats: { hp: 354, atk: 51, def: 34, spd: 31, critRate: 15, headPower: 33, armsPower: 39 },
    partNames: {
      head: 'Rauchkessel-Gitterhelm',
      torso: 'Brokatmantel-Rauchgefäß',
      arms: 'Schwenkkessel-Kettenarme',
      legs: 'Schattenrauch-Schleppe',
    },
    skillHead: 'Schlummerrauch-Wolke',
    headSummary: 'Schwerer Purpurrauch benebelt und verbrennt das Ziel',
    headExtra: { dotDamage: 17, dotTurns: 2 },
    passiveTorso: 'Verschleiernder Weihrauch',
    passiveSummary: 'Dichter Duftnebel entzieht Angreifern Lebenskraft',
    passiveType: 'soul_leech',
    passiveValue: 18,
    skillArms: 'Rauchfass-Schwungschlag',
    armsSummary: 'Schweres goldenes Rauchfass trifft und heilt leicht',
    armsExtra: { selfHeal: 18 },
    traitLegs: 'Schwebende Rauchschleppe',
    materialIdentity: 'ornate perforated brass incense censer metal, deep crimson-black brocade robes, and swirling plum-violet incense smoke',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT FACELESS HEAD ONLY: ornate dome-shaped perforated golden-brass censer helm exhaling curling wisps of violet incense smoke, completely faceless',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: ceremonial crimson-and-gold brocade vestments over a glowing brass incense furnace core',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): robed brass-gauntleted arms swinging ornate golden temple censers',
      legs: 'ISOLATED 3/4-RIGHT FLOATING LOWER BODY ONLY: trailing dark-crimson brocade hem dissolving into swirling purple-ash smoke coils',
    },
  },
  {
    archetypeId: 'klingenhetzer',
    raceSlug: 'daemonisch',
    archetypeName: 'Sichel-Tänzer',
    namePrefix: 'Sichel',
    nameNoun: 'Tänzer',
    race: RaceId.Daemonisch,
    baseStars: 4,
    stats: { hp: 352, atk: 65, def: 29, spd: 41, critRate: 24, headPower: 40, armsPower: 48 },
    partNames: {
      head: 'Doppelhorn-Kriegsmaske',
      torso: 'Klingenrippen-Lederharnisch',
      arms: ' Halbmond-Zwillingsgleven',
      legs: 'Klingenstelzen-Sprungbeine',
    },
    skillHead: 'Blutwirbel-Kopfstoß',
    headSummary: 'Rasender Vorstoß bricht die Deckung des Ziels',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Klingentanz-Rausch',
    passiveSummary: '+24 % Exekutions-Schaden gegen verwundete Feinde',
    passiveType: 'ember_exec',
    passiveValue: 24,
    skillArms: 'Kreuzgleven-Wirbelsturm',
    armsSummary: 'Wirbelnde Sichelklingen treffen die gesamte Feindreihe',
    armsExtra: { aoe: true },
    traitLegs: 'Federnder Klingensprung',
    materialIdentity: 'crimson demon hide, dark bronze bladed harness, swept black horns, and curved gilded crescent glaives',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: fierce horned crimson-skinned blade-dancer demon head with swept black horns and intense golden predator eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: lithe muscular crimson demon torso strapped in dark-bronze bladed duelist harness',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): agile demon duelist arms wielding ornate curved gilded crescent glaive-blades',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: acrobatic digitigrade demon legs fitted with sharpened bronze blade-greaves',
    },
  },
  {
    archetypeId: 'schlundfuerst',
    raceSlug: 'daemonisch',
    archetypeName: 'Bankett-Moloch',
    namePrefix: 'Schlund',
    nameNoun: 'Moloch',
    race: RaceId.Daemonisch,
    baseStars: 4,
    stats: { hp: 446, atk: 60, def: 41, spd: 22, critRate: 14, headPower: 38, armsPower: 46 },
    partNames: {
      head: 'Goldreif-Prasserkopf',
      torso: 'Bauchschlund-Prunkwams',
      arms: 'Pokalbrecher-Pranken',
      legs: 'Thronsäulen-Stampfer',
    },
    skillHead: 'Gieriger Verschlinger-Schrei',
    headSummary: 'Einschüchterndes Gebrüll raubt Mut und Deckung',
    headExtra: { defBreakTurns: 1, selfHeal: 20 },
    passiveTorso: 'Unersättlicher Bauchschlund',
    passiveSummary: 'Heilt sich durch geraubte Lebensessenz bei jedem Schlag',
    passiveType: 'soul_leech',
    passiveValue: 23,
    skillArms: 'Festtafel-Zerschmetterer',
    armsSummary: 'Schwere goldberingte Fäuste schmettern auf den Gegner',
    armsExtra: { selfShield: 24 },
    traitLegs: 'Bebender Kolossschritt',
    materialIdentity: 'heavy burgundy-red demon hide draped in opulent gold medallions, velvet sash, and glowing furnace belly-maw',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: decadent rotund demon glutton-lord head wearing a crooked gold circlet with smug grin and curved bull-horns',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: massive rotund demon belly draped in gold medallions and velvet sash opening into a glowing furnace belly-maw',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): thick muscular burgundy demon arms adorned with heavy gold rings and brass wrist-guards',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: heavy pillar-like cloven demon legs wrapped in gilded velvet loincloth',
    },
  },
  {
    archetypeId: 'abgrundviper',
    raceSlug: 'daemonisch',
    archetypeName: 'Kronen-Abgrundnaga',
    namePrefix: 'Abgrund',
    nameNoun: 'Naga',
    race: RaceId.Daemonisch,
    baseStars: 4,
    stats: { hp: 374, atk: 63, def: 34, spd: 37, critRate: 21, headPower: 40, armsPower: 45 },
    partNames: {
      head: 'Diademhorn-Vipernhaupt',
      torso: 'Rubinschuppen-Korsett',
      arms: 'Goldklauen-Schlangenarme',
      legs: 'Obsidian-Nagawindungen',
    },
    skillHead: 'Rubingift-Kuss',
    headSummary: 'Verführerisch schneller Biss mit brennendem Abgrundgift',
    headExtra: { dotDamage: 22, dotTurns: 2 },
    passiveTorso: 'Spiegelschuppen-Anmut',
    passiveSummary: 'Glatte Rubinschuppen vergiften Nahkämpfer bei Kontakt',
    passiveType: 'thorn_venom',
    passiveValue: 22,
    skillArms: 'Schlangenreif-Klingenstreich',
    armsSummary: 'Elegante Krallenhiebe durchdringen Rüstungslücken',
    armsExtra: { defBreakTurns: 2 },
    traitLegs: 'Hypnotische Nagawindung',
    materialIdentity: 'glossy obsidian-black and ruby-crimson iridescent serpent scales adorned with golden tiara-horns and ruby jewelry',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: regal horned abyssal serpent-noble head with glossy black-and-ruby scales, golden tiara-horns, and calm slit golden eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: sleek obsidian-scaled naga torso fitted with glowing ruby ventral plates and golden collar jewelry',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): graceful black-scaled naga arms wearing golden serpent-coil bracelets and crimson talons',
      legs: 'ISOLATED 3/4-RIGHT SERPENT NAGA LOWER BODY ONLY: thick coiled glossy obsidian-and-ruby naga serpent tail with raised V-pelvis collar',
    },
  },
  {
    archetypeId: 'scharlachmarquis',
    raceSlug: 'daemonisch',
    archetypeName: 'Scharlach-Marquis',
    namePrefix: 'Scharlach',
    nameNoun: 'Marquis',
    race: RaceId.Daemonisch,
    baseStars: 5,
    stats: { hp: 416, atk: 71, def: 38, spd: 38, critRate: 25, headPower: 46, armsPower: 53 },
    partNames: {
      head: 'Goldhorn-Adelsantlitz',
      torso: 'Karmesinsamt-Hofharnisch',
      arms: 'Filigrandegen-Duellklauen',
      legs: 'Sporenstiefel-Hofschritt',
    },
    skillHead: 'Gebot des Tiefen Hofes',
    headSummary: 'Kalter Herrenblick bricht Deckung und beschleunigt',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Blutadel-Souveränität',
    passiveSummary: 'Entzieht geschwächten Gegnern mit edler Kälte Lebenskraft',
    passiveType: 'soul_leech',
    passiveValue: 28,
    skillArms: 'Scharlachfinale-Klingensturm',
    armsSummary: 'Blitzschnelle Duellhiebe über die gesamte Feindreihe',
    armsExtra: { aoe: true },
    traitLegs: 'Unnahbarer Adelsschritt',
    materialIdentity: 'aristocratic pale-obsidian demon nobility in tailored crimson velvet coat, intricate gold filigree armor, and gold-ringed swept horns',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: aristocratic handsome abyssal marquis head with calm arrogant golden gaze, closed lips, silver hair, and gold-ringed obsidian horns',
      torso: 'ISOLATED 3/4-RIGHT TORSO ONLY: opulent crimson-velvet and black-steel noble breastplate embroidered with gold filigree and ruby brooch',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): refined black-and-gold filigree duelist gauntlets with crimson velvet cuffs and slender rapier-claws',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: tailored crimson-velvet noble coat-tails over articulated obsidian-and-gold spurred greaves',
    },
  },
  {
    archetypeId: 'finsternistyrann',
    raceSlug: 'daemonisch',
    archetypeName: 'Abgrund-Erzdämon',
    namePrefix: 'Abgrund',
    nameNoun: 'Tyrann',
    race: RaceId.Daemonisch,
    baseStars: 5,
    stats: { hp: 468, atk: 72, def: 45, spd: 30, critRate: 21, headPower: 46, armsPower: 54 },
    partNames: {
      head: 'Kronenhorn-Erzdämonenhaupt',
      torso: 'Schwingenplatten-Abgrundbrust',
      arms: 'finstere Großklauen-Brecher',
      legs: 'Obsidianhuf-Herrscherbeine',
    },
    skillHead: 'Finsternis-Edikt',
    headSummary: 'Dunkle Druckwelle versengt das Ziel und bricht Rüstung',
    headExtra: { dotDamage: 25, dotTurns: 2, defBreakTurns: 2 },
    passiveTorso: 'Abgrundthron-Macht',
    passiveSummary: '+30 % vernichtender Schaden gegen angeschlagene Gegner',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Höllenklauen-Verheerung',
    armsSummary: 'Gewaltiger Schwingen- und Klauensturm auf alle Gegner',
    armsExtra: { aoe: true },
    traitLegs: 'Erschütternder Huftritt',
    materialIdentity: 'towering charcoal-obsidian archdemon hide, shattered floating golden crown between great curved horns, dark-violet energy veins, and bat-wings',
    visuals: {
      head: 'ISOLATED 3/4-RIGHT HEAD ONLY: imposing archdemon sovereign head in dark obsidian with great curved horns, floating broken gold crown, and stern violet-gold eyes',
      torso: 'ISOLATED 3/4-RIGHT TORSO & WINGS ONLY: powerful obsidian-armored archdemon chest with subtle violet rune-seams and sweeping dark leathery wings',
      arms: 'ISOLATED 3/4-RIGHT ARMS (BACK & FRONT): massive bronze-and-obsidian clawed archdemon gauntlets crackling with dark-violet energy',
      legs: 'ISOLATED 3/4-RIGHT LOWER BODY ONLY: towering digitigrade obsidian cloven-hoofed demon legs plated in antique bronze tassets',
    },
  },
];

// ============================================================================
// DERIVED 320-PART (10-FACTION) CATALOG & FAST LOOKUP MAPS
// ============================================================================

export const UR_CHARACTERS_BY_ID: ReadonlyMap<string, UrCharacterBlueprint> =
  new Map(UR_CHARACTER_CATALOG.map((c) => [c.archetypeId, c]));

export function getUrCharactersByRace(
  race: RaceId
): readonly UrCharacterBlueprint[] {
  return UR_CHARACTER_CATALOG.filter((c) => c.race === race);
}

export function getPartIdsForCharacter(
  archetypeId: string
): Record<BodyZoneId, string> | null {
  const char = UR_CHARACTERS_BY_ID.get(archetypeId);
  if (!char) return null;
  return {
    head: `part_${char.raceSlug}_head_${char.archetypeId}`,
    torso: `part_${char.raceSlug}_torso_${char.archetypeId}`,
    arms: `part_${char.raceSlug}_arms_${char.archetypeId}`,
    legs: `part_${char.raceSlug}_legs_${char.archetypeId}`,
  };
}

export const BASE_PART_CATALOG: readonly BasePartDefinition[] =
  UR_CHARACTER_CATALOG.flatMap((arch) =>
    ALL_BODY_ZONES.map((zone): BasePartDefinition => ({
      partId: `part_${arch.raceSlug}_${zone}_${arch.archetypeId}`,
      archetypeId: arch.archetypeId,
      archetypeName: arch.archetypeName,
      partName: arch.partNames[zone],
      race: arch.race,
      zone,
      baseStars: arch.baseStars,
      skillOrPassive:
        zone === 'head'
          ? arch.skillHead
          : zone === 'torso'
            ? arch.passiveTorso
            : zone === 'arms'
              ? arch.skillArms
              : arch.traitLegs,
      visualPrompt: arch.visuals[zone],
    }))
  );

export const BASE_PARTS_BY_ID: ReadonlyMap<string, BasePartDefinition> = new Map(
  BASE_PART_CATALOG.map((p) => [p.partId, p])
);

// ============================================================================
// BACKWARDS-COMPATIBLE LEGACY PART-ID REMAPPING (16 -> 64 ARCHETYPES)
// Guarantees 0 lost parts or AI images from existing IndexedDB / JSON saves!
// ============================================================================

const LEGACY_ARCHETYPE_REMAP: Record<
  string,
  { raceSlug: string; archetypeId: string }
> = {
  silberruecken: { raceSlug: 'natuerlich', archetypeId: 'gorilla' },
  eisenhorn: { raceSlug: 'natuerlich', archetypeId: 'nashorn' },
  dampfraeumer: { raceSlug: 'mechanisch', archetypeId: 'kettenpanzerlaeufer' },
  aetherspule: { raceSlug: 'mechanisch', archetypeId: 'lichtbogenwaechter' },
  seelenlich: { raceSlug: 'untot', archetypeId: 'phylakteriumlich' },
  gruftritter: { raceSlug: 'untot', archetypeId: 'gruftklingenritter' },
  seraphimgreif: { raceSlug: 'drakonisch', archetypeId: 'greifadler' },
  sonnenarchon: { raceSlug: 'drakonisch', archetypeId: 'sturmkondor' },
  magmamoloch: { raceSlug: 'drakonisch', archetypeId: 'wyverndrache' },
  abgrundschlaechter: { raceSlug: 'drakonisch', archetypeId: 'basilisk' },
  klingenmantis: { raceSlug: 'insekt', archetypeId: 'gottesanbeterin' },
  skarabaeus: { raceSlug: 'insekt', archetypeId: 'hirschkaefer' },
  dornenhirsch: { raceSlug: 'pflanzlich', archetypeId: 'dorneneiche' },
  sporenkoloss: { raceSlug: 'pflanzlich', archetypeId: 'sporenpilz' },
  alchemiemutant: { raceSlug: 'biohacked', archetypeId: 'aetzgiftmutant' },
  virenkolben: { raceSlug: 'biohacked', archetypeId: 'seuchentanktraeger' },
};

export function remapLegacyPartId(rawPartId: string): string {
  if (!rawPartId || typeof rawPartId !== 'string') return rawPartId;
  if (BASE_PARTS_BY_ID.has(rawPartId)) return rawPartId;

  const match = rawPartId.match(
    /^part_([a-z]+)_(head|torso|arms|legs)_([a-z0-9]+)$/
  );
  if (!match) return rawPartId;
  const [, , zone, oldArch] = match;
  const mapped = LEGACY_ARCHETYPE_REMAP[oldArch];
  if (!mapped) return rawPartId;
  const candidate = `part_${mapped.raceSlug}_${zone}_${mapped.archetypeId}`;
  return BASE_PARTS_BY_ID.has(candidate) ? candidate : rawPartId;
}

export function remapLegacyChimeraComboKey(rawComboKey: string): string {
  if (!rawComboKey || typeof rawComboKey !== 'string') return rawComboKey;
  const matches = rawComboKey.match(
    /part_[a-z]+_(?:head|torso|arms|legs)_[a-z0-9]+/g
  );
  if (!matches || matches.length !== 4) return rawComboKey;
  return matches.map((pid) => remapLegacyPartId(pid)).join('_');
}

export function computePromotedStars(
  baseStars: 3 | 4 | 5,
  level: number
): 3 | 4 | 5 {
  let s: number = baseStars;
  if (level >= 3 && s < 4) s = 4;
  if (level >= 6 && s < 5) s = 5;
  return Math.min(5, Math.max(3, s)) as 3 | 4 | 5;
}

const FALLBACK_BASE_KEY_BY_RACE: Record<RaceId, string> = {
  [RaceId.Natuerlich]: 'silberruecken',
  [RaceId.Insekt]: 'chitinmantis',
  [RaceId.Pflanzlich]: 'dornenschlund',
  [RaceId.Mechanisch]: 'eisenkiefer',
  [RaceId.Untot]: 'skelettritter',
  [RaceId.Biohacked]: 'virenspleisser',
  [RaceId.Aquatisch]: 'aschenteufel',
  [RaceId.Drakonisch]: 'aureolengreif',
  [RaceId.Himmlisch]: 'seraphwaechter',
  [RaceId.Daemonisch]: 'abgrundmarquis',
};

export interface ForgedChimeraPreview {
  ready: boolean;
  name: string;
  comboKey: string;
  isPureblood: boolean;
  pureArchetypeId?: string;
  synergyBonusPct: number;
  synergyLabel: string;
  raceSetBonuses: ActiveRaceSetBonus[];
  raceCounts: Partial<Record<RaceId, number>>;
  totalBonusPct: Record<StatKey, number>;
  primaryRace: RaceId;
  secondaryRace?: RaceId;
  stars: 3 | 4 | 5;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critChance: number;
  attack1: AttackDef;
  attack2: AttackDef;
  passiveCore: PassiveCoreDef;
  partLevels: Record<BodyZoneId, number>;
  partStars: Record<BodyZoneId, 3 | 4 | 5>;
}

export function buildChimeraComboKey(
  equipped: Record<BodyZoneId, string>
): string {
  return `${equipped.head}_${equipped.torso}_${equipped.arms}_${equipped.legs}`;
}

export function buildChimeraDisplayName(
  headPart: BasePartDefinition,
  torsoPart: BasePartDefinition,
  armsPart: BasePartDefinition,
  legsPart: BasePartDefinition
): string {
  const uniqueArchetypes = Array.from(
    new Set([
      headPart.archetypeId,
      torsoPart.archetypeId,
      armsPart.archetypeId,
      legsPart.archetypeId,
    ])
  );
  if (uniqueArchetypes.length === 1) {
    return headPart.archetypeName;
  }

  const headArch = UR_CHARACTERS_BY_ID.get(headPart.archetypeId);
  const torsoArch = UR_CHARACTERS_BY_ID.get(torsoPart.archetypeId);
  const armsArch = UR_CHARACTERS_BY_ID.get(armsPart.archetypeId);

  const prefixSource =
    torsoPart.archetypeId !== headPart.archetypeId ? torsoArch : armsArch;
  const rawPrefix =
    prefixSource?.namePrefix ?? torsoPart.archetypeName.split('-')[0];
  const prefix =
    rawPrefix.charAt(0).toUpperCase() + rawPrefix.slice(1).trim();
  const noun = (headArch?.nameNoun ?? headPart.archetypeName).trim();

  if (prefix.toLowerCase() === noun.toLowerCase()) {
    return `${prefix}-Chimäre`;
  }
  return `${prefix}-${noun}`;
}

export function computeForgedPreviewFromEquippedParts(
  equipped: Record<BodyZoneId, string | null>,
  ownedParts: OwnedPartsMap
): ForgedChimeraPreview | null {
  if (!equipped.head || !equipped.torso || !equipped.arms || !equipped.legs) {
    return null;
  }
  const headDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.head));
  const torsoDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.torso));
  const armsDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.arms));
  const legsDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.legs));

  if (!headDef || !torsoDef || !armsDef || !legsDef) {
    return null;
  }

  const headArch = UR_CHARACTERS_BY_ID.get(headDef.archetypeId)!;
  const torsoArch = UR_CHARACTERS_BY_ID.get(torsoDef.archetypeId)!;
  const armsArch = UR_CHARACTERS_BY_ID.get(armsDef.archetypeId)!;
  const legsArch = UR_CHARACTERS_BY_ID.get(legsDef.archetypeId)!;

  // Read canonical races & base stars from spielstand-daten.json manifest when loaded
  const headManifest = getBundledPartManifestEntry(headDef.partId);
  const torsoManifest = getBundledPartManifestEntry(torsoDef.partId);
  const armsManifest = getBundledPartManifestEntry(armsDef.partId);
  const legsManifest = getBundledPartManifestEntry(legsDef.partId);

  const headRace = headManifest?.normalizedRace ?? headDef.race;
  const torsoRace = torsoManifest?.normalizedRace ?? torsoDef.race;
  const armsRace = armsManifest?.normalizedRace ?? armsDef.race;
  const legsRace = legsManifest?.normalizedRace ?? legsDef.race;

  const headOwn = ownedParts[headDef.partId];
  const torsoOwn = ownedParts[torsoDef.partId];
  const armsOwn = ownedParts[armsDef.partId];
  const legsOwn = ownedParts[legsDef.partId];

  const partLevels: Record<BodyZoneId, number> = {
    head: headOwn?.level ?? 0,
    torso: torsoOwn?.level ?? 0,
    arms: armsOwn?.level ?? 0,
    legs: legsOwn?.level ?? 0,
  };

  const partStars: Record<BodyZoneId, 3 | 4 | 5> = {
    head:
      headOwn?.stars ??
      computePromotedStars(headManifest?.stars ?? headDef.baseStars, partLevels.head),
    torso:
      torsoOwn?.stars ??
      computePromotedStars(torsoManifest?.stars ?? torsoDef.baseStars, partLevels.torso),
    arms:
      armsOwn?.stars ??
      computePromotedStars(armsManifest?.stars ?? armsDef.baseStars, partLevels.arms),
    legs:
      legsOwn?.stars ??
      computePromotedStars(legsManifest?.stars ?? legsDef.baseStars, partLevels.legs),
  };

  const starMult = (s: 3 | 4 | 5) => (s === 5 ? 1.38 : s === 4 ? 1.18 : 1.0);
  const lvMult = (lv: number) => 1 + lv * PART_LEVEL_STAT_BONUS;

  const headScale = starMult(partStars.head) * lvMult(partLevels.head);
  const torsoScale = starMult(partStars.torso) * lvMult(partLevels.torso);
  const armsScale = starMult(partStars.arms) * lvMult(partLevels.arms);
  const legsScale = starMult(partStars.legs) * lvMult(partLevels.legs);

  const rawHp =
    torsoArch.stats.hp * 1.16 * torsoScale +
    headArch.stats.hp * 0.16 * headScale +
    armsArch.stats.hp * 0.14 * armsScale +
    legsArch.stats.hp * 0.16 * legsScale;

  const rawDef =
    torsoArch.stats.def * 1.14 * torsoScale +
    legsArch.stats.def * 0.22 * legsScale +
    armsArch.stats.def * 0.16 * armsScale;

  const rawAtk =
    armsArch.stats.atk * 1.14 * armsScale +
    headArch.stats.atk * 0.34 * headScale +
    torsoArch.stats.atk * 0.14 * torsoScale;

  const rawSpd =
    legsArch.stats.spd * 1.16 * legsScale +
    armsArch.stats.spd * 0.16 * armsScale +
    headArch.stats.spd * 0.14 * headScale;

  const uniqueArchetypes = Array.from(
    new Set([
      headDef.archetypeId,
      torsoDef.archetypeId,
      armsDef.archetypeId,
      legsDef.archetypeId,
    ])
  );
  const equippedRaces: RaceId[] = [headRace, torsoRace, armsRace, legsRace];
  const distinctRaces = Array.from(new Set(equippedRaces));

  // REINFORM BONUS: All 4 slots belong to the exact same Ur-Charakter
  const isPureblood = uniqueArchetypes.length === 1;

  // RASSEN-SET-BONI (2, 3 oder 4 Teile derselben Rasse + 2+2 Doppel-Set + Reinform)
  const raceSet = computeRaceSetBonuses(equippedRaces, isPureblood);

  const baseHp = Math.round(rawHp);
  const baseDef = Math.round(rawDef);
  const baseAtk = Math.round(rawAtk);
  const baseSpd = Math.round(rawSpd);

  const hp = Math.round(rawHp * (1 + raceSet.totalPctByStat.hp / 100));
  const def = Math.round(rawDef * (1 + raceSet.totalPctByStat.def / 100));
  const atk = Math.round(rawAtk * (1 + raceSet.totalPctByStat.atk / 100));
  const spd = Math.round(rawSpd * (1 + raceSet.totalPctByStat.spd / 100));

  const atkSynergyMult = 1 + raceSet.totalPctByStat.atk / 100;

  const critChance = Math.max(
    8,
    Math.min(
      58,
      Math.round(
        legsArch.stats.critRate * (1 + partLevels.legs * 0.04) +
          (partStars.head - 3) * 3 +
          partLevels.head * 1.2
      )
    )
  );

  const headCritBonusPct = 15 + (partStars.head - 3) * 8 + partLevels.head * 3;
  const headDamage = Math.round(
    headArch.stats.headPower *
      headScale *
      atkSynergyMult *
      (1 + headCritBonusPct / 200)
  );
  const attack1: AttackDef = {
    name: headDef.skillOrPassive,
    damage: headDamage,
    cooldown: 0,
    summary: `${headArch.headSummary} (+${headCritBonusPct} % Krit-Wucht)`,
    ...headArch.headExtra,
  };

  const armsDamage = Math.round(
    armsArch.stats.armsPower * armsScale * atkSynergyMult
  );
  const attack2: AttackDef = {
    name: armsDef.skillOrPassive,
    damage: armsDamage,
    cooldown: 2,
    summary: `${armsArch.armsSummary} (${armsDef.partName})`,
    ...armsArch.armsExtra,
  };

  const passiveCore: PassiveCoreDef = {
    name: torsoDef.skillOrPassive,
    summary: torsoArch.passiveSummary,
    effectType: torsoArch.passiveType,
    value: Math.round(torsoArch.passiveValue * torsoScale),
  };

  const avgStars = Math.max(
    3,
    Math.min(
      5,
      Math.round(
        (partStars.head + partStars.torso + partStars.arms + partStars.legs) / 4
      )
    )
  ) as 3 | 4 | 5;

  // Primary race prefers the dominant active set race (if >=2), otherwise torso race
  const primaryRace = raceSet.activeSets[0]?.race ?? torsoRace;
  const secondaryRace = distinctRaces.find((r) => r !== primaryRace);
  const name = buildChimeraDisplayName(headDef, torsoDef, armsDef, legsDef);
  const comboKey = buildChimeraComboKey({
    head: headDef.partId,
    torso: torsoDef.partId,
    arms: armsDef.partId,
    legs: legsDef.partId,
  });

  return {
    ready: true,
    name,
    comboKey,
    isPureblood,
    pureArchetypeId: isPureblood ? headDef.archetypeId : undefined,
    synergyBonusPct: raceSet.headlineBonusPct,
    synergyLabel: raceSet.synergyLabel,
    raceSetBonuses: raceSet.activeSets,
    raceCounts: raceSet.raceCounts,
    totalBonusPct: raceSet.totalPctByStat,
    primaryRace,
    secondaryRace,
    stars: avgStars,
    baseHp,
    baseAtk,
    baseDef,
    baseSpd,
    hp,
    atk,
    def,
    spd,
    critChance,
    attack1,
    attack2,
    passiveCore,
    partLevels,
    partStars,
  };
}

export function createUrCodexSpecimen(
  arch: UrCharacterBlueprint,
  imageUrl = ''
): CreatureSpecimen {
  const parts = getPartIdsForCharacter(arch.archetypeId)!;
  const preview = computeForgedPreviewFromEquippedParts(parts, {})!;
  const speciesKey =
    FALLBACK_BASE_KEY_BY_RACE[arch.race] ?? 'eisenkiefer';

  return {
    uid: `urcodex_${arch.archetypeId}`,
    speciesKey,
    name: arch.archetypeName,
    primaryRace: arch.race,
    dnaLabel: `Ur-Wesen · ${arch.race} · REINFORM (+15 % Alle Werte)`,
    generation: 0,
    stars: arch.baseStars,
    awakening: 0,
    hp: preview.hp,
    maxHp: preview.hp,
    atk: preview.atk,
    def: preview.def,
    speed: preview.spd,
    critChance: preview.critChance,
    passiveCore: preview.passiveCore,
    organSlots: {
      head: arch.archetypeName,
      dorsal: arch.archetypeName,
      limbs: arch.archetypeName,
      arms: arch.archetypeName,
      legs: arch.archetypeName,
    },
    imageUrl,
    accentType: 'amber',
    fieldTraits: [preview.synergyLabel, `${arch.baseStars}★ Ur-Kodex`],
    canBreakGate: arch.baseStars >= 4,
    attack1: preview.attack1,
    attack2: preview.attack2,
    isAiForged: Boolean(imageUrl),
    aiModel: imageUrl ? 'local-2d-layer-fusion' : undefined,
    forgedPartIds: parts,
    forgedPartLevels: { head: 0, torso: 0, arms: 0, legs: 0 },
    anatomyNotes: [
      {
        title: `Kopf: ${arch.partNames.head}`,
        detail: `${arch.baseStars}★ ${arch.race} · Spezial: ${arch.skillHead}.`,
      },
      {
        title: `Rumpf: ${arch.partNames.torso}`,
        detail: `${arch.baseStars}★ ${arch.race} · Passiv: ${arch.passiveTorso}.`,
      },
      {
        title: `Arme: ${arch.partNames.arms}`,
        detail: `${arch.baseStars}★ ${arch.race} · Schlag: ${arch.skillArms}.`,
      },
      {
        title: `Beine: ${arch.partNames.legs}`,
        detail: `${arch.baseStars}★ ${arch.race} · ${arch.traitLegs} (${preview.spd} SPD · ${preview.critChance} % Krit).`,
      },
    ],
  };
}

export function createForgedChimeraSpecimen(params: {
  uid: string;
  pngDataUrl: string;
  equipped: Record<BodyZoneId, string>;
  preview: ForgedChimeraPreview;
  generatedAt?: number;
}): CreatureSpecimen {
  const { uid, pngDataUrl, equipped, preview, generatedAt } = params;
  const headDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.head))!;
  const torsoDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.torso))!;
  const armsDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.arms))!;
  const legsDef = BASE_PARTS_BY_ID.get(remapLegacyPartId(equipped.legs))!;

  const canonicalEquipped: Record<BodyZoneId, string> = {
    head: headDef.partId,
    torso: torsoDef.partId,
    arms: armsDef.partId,
    legs: legsDef.partId,
  };

  const fmtLv = (lv: number) => (lv > 0 ? ` +${lv}` : '');
  const maxLv = Math.max(
    preview.partLevels.head,
    preview.partLevels.torso,
    preview.partLevels.arms,
    preview.partLevels.legs
  );
  const speciesKey =
    FALLBACK_BASE_KEY_BY_RACE[preview.primaryRace] ?? 'eisenkiefer';

  return {
    uid,
    speciesKey,
    name: preview.name,
    primaryRace: preview.primaryRace,
    secondaryRace: preview.secondaryRace,
    dnaLabel: preview.isPureblood
      ? preview.synergyLabel
      : preview.secondaryRace
        ? `Chimäre · ${preview.primaryRace} × ${preview.secondaryRace} · ${preview.synergyLabel}`
        : preview.synergyLabel,
    generation: preview.isPureblood ? 0 : 1,
    stars: preview.stars,
    awakening: Math.min(5, Math.floor(maxLv / 2)),
    hp: preview.hp,
    maxHp: preview.hp,
    atk: preview.atk,
    def: preview.def,
    speed: preview.spd,
    critChance: preview.critChance,
    passiveCore: preview.passiveCore,
    organSlots: {
      head: headDef.archetypeName,
      dorsal: torsoDef.archetypeName,
      limbs: armsDef.archetypeName,
      arms: armsDef.archetypeName,
      legs: legsDef.archetypeName,
    },
    imageUrl: pngDataUrl,
    accentType: preview.secondaryRace ? 'dual' : 'amber',
    fieldTraits: [
      preview.synergyLabel,
      `${preview.stars}★ Schmiede`,
      '2D-Fusion',
    ],
    canBreakGate: true,
    attack1: preview.attack1,
    attack2: preview.attack2,
    isAiForged: true,
    aiModel: 'local-2d-layer-fusion',
    aiGeneratedAt: generatedAt ?? Date.now(),
    forgedPartIds: canonicalEquipped,
    forgedPartLevels: { ...preview.partLevels },
    anatomyNotes: [
      {
        title: `Kopf: ${headDef.partName}${fmtLv(preview.partLevels.head)}`,
        detail: `${preview.partStars.head}★ ${headDef.race} · Spezial: ${headDef.skillOrPassive}.`,
      },
      {
        title: `Rumpf: ${torsoDef.partName}${fmtLv(preview.partLevels.torso)}`,
        detail: `${preview.partStars.torso}★ ${torsoDef.race} · Passiv: ${torsoDef.skillOrPassive}.`,
      },
      {
        title: `Arme: ${armsDef.partName}${fmtLv(preview.partLevels.arms)}`,
        detail: `${preview.partStars.arms}★ ${armsDef.race} · ${armsDef.skillOrPassive}.`,
      },
      {
        title: `Beine: ${legsDef.partName}${fmtLv(preview.partLevels.legs)}`,
        detail: `${preview.partStars.legs}★ ${legsDef.race} · ${preview.spd} SPD & ${preview.critChance} % Krit.`,
      },
    ],
  };
}

/**
 * Resolves 4 valid catalog `partId`s for any specimen (exact `forgedPartIds` if present,
 * legacy remapped IDs, or best matching catalog parts) for Bestiarium re-forging.
 */
export function resolveCatalogPartIdsForSpecimen(
  specimen: CreatureSpecimen
): {
  equipped: Record<BodyZoneId, string>;
  partLevels: Record<BodyZoneId, number>;
} {
  if (specimen.forgedPartIds) {
    const h = remapLegacyPartId(specimen.forgedPartIds.head);
    const t = remapLegacyPartId(specimen.forgedPartIds.torso);
    const a = remapLegacyPartId(specimen.forgedPartIds.arms);
    const l = remapLegacyPartId(specimen.forgedPartIds.legs);
    if (
      BASE_PARTS_BY_ID.has(h) &&
      BASE_PARTS_BY_ID.has(t) &&
      BASE_PARTS_BY_ID.has(a) &&
      BASE_PARTS_BY_ID.has(l)
    ) {
      return {
        equipped: { head: h, torso: t, arms: a, legs: l },
        partLevels: specimen.forgedPartLevels
          ? { ...specimen.forgedPartLevels }
          : { head: 0, torso: 0, arms: 0, legs: 0 },
      };
    }
  }

  const cleanPrimary = normalizeLegacyRace(specimen.primaryRace);
  const cleanSecondary = specimen.secondaryRace
    ? normalizeLegacyRace(specimen.secondaryRace)
    : cleanPrimary;

  const findForZone = (
    zone: BodyZoneId,
    slotHint: string | undefined,
    fallbackRace: RaceId
  ): string => {
    const zoneParts = BASE_PART_CATALOG.filter((p) => p.zone === zone);
    if (slotHint) {
      const clean = slotHint.trim().toLowerCase();
      const byName = zoneParts.find(
        (p) =>
          p.partId.toLowerCase() === clean ||
          p.archetypeId.toLowerCase() === clean ||
          p.archetypeName.toLowerCase() === clean ||
          clean.includes(p.archetypeName.toLowerCase()) ||
          p.partName.toLowerCase().includes(clean)
      );
      if (byName) return byName.partId;
    }
    const byRace = zoneParts.find((p) => p.race === fallbackRace);
    return byRace?.partId ?? zoneParts[0].partId;
  };

  const lv = Math.max(0, specimen.awakening * 2);
  return {
    equipped: {
      head: findForZone('head', specimen.organSlots.head, cleanSecondary),
      torso: findForZone('torso', specimen.organSlots.dorsal, cleanPrimary),
      arms: findForZone(
        'arms',
        specimen.organSlots.arms ?? specimen.organSlots.limbs,
        cleanSecondary
      ),
      legs: findForZone(
        'legs',
        specimen.organSlots.legs ?? specimen.organSlots.limbs,
        cleanPrimary
      ),
    },
    partLevels: specimen.forgedPartLevels ?? {
      head: lv,
      torso: lv,
      arms: lv,
      legs: lv,
    },
  };
}
