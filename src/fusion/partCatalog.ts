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
    materialIdentity: 'weathered russet-red and charcoal forest fox fur with scarred dark leather straps and bone talismans',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): cunning grimdark red-and-charcoal fox head with sharp tall ears, scarred snout, amber predator eyes, and bared white fangs, clean neck cut',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): lean sinewy russet-and-ash fox fur chest with dark leather hunter harness and white chest ruff',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso, no head): agile charcoal-furred vulpine forearms ending in wicked black digging claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): digitigrade russet-and-black fox hindlegs with swift clawed paws and a thick bushy ash-tipped fox tail',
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
    materialIdentity: 'stark bone-white and soot-black striped wild zebra hide with battle scars and rawhide bindings',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): fierce grimdark war-zebra head with spiked upright mohawk mane, soot-black and bone-white stripes, scarred muzzle, and bared teeth',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): muscular black-and-white striped equine war-torso strapped with weathered rawhide belts and bone buckles',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right forelimbs side-by-side, no torso): powerful striped brawler forelimbs reinforced with iron-shod striking hooves',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): swift muscular black-and-white striped equine hindlegs with dark iron hooves and coarse tufted tail',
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
    materialIdentity: 'ochre-tan hide patterned with dark jagged umber polygons, bone ossicones, and scarred savanna leather',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): battle-scarred grimdark giraffe head with armored bone-tipped ossicone horns, long muscular neck collar, and glaring dark eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): tall sinewy ochre-and-umber spotted hide torso reinforced with bone-studded leather shoulder straps',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right limbs side-by-side, no torso): long powerful spotted beast forearms ending in heavy sharpened cloven striking hooves',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): tall sturdy spotted savanna pillar-hindlegs with heavy dark hooves and tasseled tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): menacing grimdark hooded king-viper serpent head with flared cobra-viper scales, slit golden eyes, and dripping curved venom fangs',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): muscular coiled dark olive-and-bronze serpent-scaled chest armor with ribbed ventral plates',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): sinewy viper-scaled reptilian arms with venomous hooked talons and coiled scale ridges',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): colossal grimdark war-rhinoceros head with massive notched twin nose-horns, thick folded slate-grey armor hide, and furious small eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): hulking layered slate-grey rhino-hide torso resembling natural plate armor with battle scars and iron rivets',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): massive thick-skinned rhinoceros brawler arms plated in heavy grey hide folds ending in three-toed crusher fists',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): stocky pillar-like armoured grey rhinoceros hindlegs with heavy three-toed feet and short tough tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): snarling dark charcoal-furred silverback gorilla head with heavy brow ridge, scarred muzzle, and bared white fangs, clean neck cut',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): massive muscular charcoal-and-silver-furred silverback ape chest and broad primal shoulders with battle scars',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): colossal dark-furred gorilla knuckle-brawling arms with corded muscle and clenched crushing fists',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): sturdy dark-furred primal ape hindlegs from waist down with grasping clawed feet',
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
    materialIdentity: 'tawny golden-ochre lion hide crowned with a thick dark-umber and bronze battle-braided mane and deep claw scars',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): majestic ferocious grimdark apex lion head with massive flowing dark-umber and golden mane, battle-scarred nose, roaring jaws and long white fangs',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): powerful muscular golden-ochre lion chest draped with thick dark shoulder-mane ruff and bone-clasped war harness',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): muscular golden-furred lion forearms with dark fur tufts and razor-sharp extended ivory claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): powerful digitigrade golden lion hindlegs with heavy clawed paws and a long tufted lion tail',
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
    materialIdentity: 'weathered wrinkled ash-grey war-elephant hide with iron-banded ivory tusks and dark bronze war-chains',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): monumental grimdark war-elephant head with curled muscular trunk, wide tattered ears, and twin giant iron-banded ivory tusks',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): colossal wrinkled ash-grey elephant hide torso reinforced with dark iron chains and scarred leather war-plates',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): massive wrinkled grey pachyderm brawler arms banded with iron rings and heavy crushing knuckles',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): monumental tree-trunk war-elephant pillar legs with thick grey skin, heavy toenails, and iron ankle cuffs',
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
    materialIdentity: 'velvety soot-brown and bone-ash moth fur-chitin with feathery antennae and skull-patterned dusty wings',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): eerie grimdark death-head moth insect head with large dark multifaceted eyes, wide feathery antennae, and fuzzy ash-grey collar',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): fuzzy dark-brown chitin thorax bearing spread tattered moth wings marked with bone-pale skull patterns',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): slender dark chitin-and-velvet insectoid arms ending in hooked barbed tarsal claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): segmented fuzzy ash-brown moth abdomen and delicate clawed insect legs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ferocious grimdark antlion predator head with enorme curved serrated sickle-mandibles and beady black eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): broadsegmented dusty ochre-and-charcoal bristled chitin thorax plated for sand burrowing',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): stocky spiny insectoid digging forearms armed with serrated chitin spades and hooks',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): bulbous segmented sand-colored insect abdomen with six sturdy barbed burrowing legs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): predatory grimdark giant centipede head in dark crimson-and-black chitin with long segmented antennae and venomous forcipule pincers',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): interlocking lacquer-black and dark-red centipede carapace plates lined with lateral chitin spines',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): segmented centipede-chitin arms lined with rows of sharp orange-tipped centipede legs and hooked claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): long curving segmented centipede lower body with dozens of sharp black-and-red walking legs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): fierce grimdark giant hornet head in obsidian-black and amber-yellow chitin with huge crimson compound eyes and sharp mandibles',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): armored black-and-amber striped wasp thorax with four smoky translucent veined insect wings on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): sleek black-and-yellow chitin forearms armed with long venomous stinger-lance blades',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): banded amber-and-black wasp abdomen tapering to a wicked dripping stinger with four barbed insect legs',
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
    materialIdentity: 'heavy burnished mahogany-bronze and black stag-beetle carapace with branching antler-mandibles',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): imposing grimdark stag-beetle head in burnished mahogany-black chitin sporting gigantic branched antler-like pincer mandibles',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): thick domed bronze-and-ebony beetle carapace thorax with heavy split armored elytra wing-shells',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): heavy segmented dark-bronze beetle arms ending in crushing serrated pincer claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): sturdy four-legged armored stag-beetle chitin lower body with hooked tarsal spurs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): terrifying grimdark giant tarantula head covered in coarse charcoal-and-rust bristles with cluster of eight glossy eyes and downward venom fangs',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): thick bristled black-and-amber arachnid cephalothorax armor with silk-webbing wraps',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): hairy rust-banded tarantula pedipalp arms ending in sharp curved arachnid claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): bulbous bristled tarantula abdomen with spinnerets supported by thick banded arachnid legs',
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
    materialIdentity: 'razor-edged dark olive-emerald and bronze praying mantis chitin with amber compound eyes and translucent wings',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): predatory olive-emerald grimdark praying mantis head with triangular face, huge glowing amber compound eyes, and serrated mandibles',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): elongated segmented dark-emerald chitin mantis thorax with folded veined leaf-wings on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): folded raptorial mantis forearms armed with cruel barbed spines and razor scythe-blades',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): sleek segmented emerald-bronze mantis abdomen perched on four long bladed insectoid walking legs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): armored obsidian-black emperor scorpion monster head with jagged chelicerae pincers, ridge-plated hood, and glowing amber eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): heavy interlocking black-and-bronze scorpion carapace breastplate with spiked dorsal ridges',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): massive armored black scorpion limbs ending in colossal serrated crushing pincer claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): multi-legged black scorpion arachnid lower body with a high-arching segmented tail ending in a dripping venom stinger',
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
    materialIdentity: 'rotten swamp-wood and pale fibrous fungal mycelium crowned with dark violet-brown spotted toadstool caps and glowing green spores',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grimdark fungal monster head crowned with a wide spotted dark mushroom cap, glowing bioluminescent green eyes, and wooden fang-maw',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): fibrous pale-grey mycelium and moss-covered bark torso sprouting shelf-fungi and glowing spore gills',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): knotted swamp-wood club arms overgrown with clusters of toxic mushrooms and moss',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): thick braided fungal-root pillar legs covered in shelf mushrooms and trailing mycelium tendrils',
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
    materialIdentity: 'ribbed dark desert-green saguaro cactus flesh bristling with long bone-white needles and dark crimson cactus blossoms',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): menacing grimdark ribbed cactus monster head topped with a dark blood-red desert flower, hollow carved eye sockets, and long needle-teeth',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): barrel-chested ribbed dark-green saguaro cactus torso armed with rows of long bone-white spines',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): thick segmented prickly-pear and saguaro cactus club arms bristling with long sharp needles',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): sturdy ribbed cactus lower body branching into gnarled desert taproot legs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): twisted grimdark deadwood briar-spirit head formed of knotted dark roots, glowing amber sap eyes, and jagged thorn-horns',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): interwoven dark hardwood roots and wicked black briar thorns forming a hollow ribcage filled with amber resin',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): braided ironwood root forearms bristling with hooked black thorns and splintered wooden claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): digitigrade legs woven from thick twisted roots and thorny brambles',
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
    materialIdentity: 'ancient fissured swamp-grey weeping willow bark draped with curtains of pale-olive hanging willow fronds',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): haunting grimdark weeping-willow treant head carved in cracked grey bark with glowing pale-teal hollow eyes veiled by hanging willow branches',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): gnarled hollow grey willow-trunk chest draped with cascading curtains of hanging pale-green willow vines',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): long twisted grey willow-branch arms trailing whip-like bundles of thorny hanging shoots',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): wide arching swamp-willow root legs covered in damp moss and trailing bark strips',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): predatory plant-horror head woven tightly from thick jungle strangler-vines with wooden fang jaws and fierce yellow eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): anatomical musculature formed entirely of coiled green-and-brown strangler lianas and barbed tendrils',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): long muscular coiled vine-tentacle arms ending in barbed grappling whips and wooden claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): powerful braided strangler-vine hindlegs with prehensile root-toes',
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
    materialIdentity: 'velvety deep blood-crimson rose petals contrasted against dark emerald-black stems armed with hooked scarlet thorns',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): sinister grimdark carnivorous blood-rose blossom head with layered dark-crimson petals opening around a fanged maw and emerald eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): armoured calyx cuirass of dark-green rose stems, hooked scarlet thorns, and blood-red petal pauldrons',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): thorny dark-green rose-briar forearms blooming with small blood-roses and razor thorn-blades',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): graceful yet deadly braided rose-stem legs with petal skirt-plates and sharp thorn spurs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): monstrous grimdark giant Venus flytrap jaw-head with crimson inner mouth, long interlocking green marginal spikes, and dripping digestive acid',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): thick ribbed carnivorous plant stem-torso armored in overlapping spiky green-and-crimson leaf plates',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): muscular plant-stalk arms each ending in a snapping toothed Venus-flytrap maw instead of hands',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): bulbous carnivorous bulb-waist and thick prehensile swamp-root legs with spiky leaf greaves',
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
    materialIdentity: 'ancient craggy dark oak bark with iron-hard heartwood, black briar thorns, and glowing autumn-amber foliage',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ancient grimdark oak-treant king head carved from craggy dark oak bark with grand branching wooden antlers and autumn-red leaves',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): colossal fortress-like gnarled oak-bark torso sprouting jagged branches, black thorns, and autumn foliage',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): monumental knotted oak-timber brawler arms wrapped in thorny vines ending in heavy wooden crusher claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): massive ancient oak tree-trunk and braided taproot legs with bark knee-plates and autumn leaves',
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
    materialIdentity: 'soot-blackened sheet iron and tarnished copper gas tanks with glowing blue-orange blowtorch nozzles',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): industrial grimdark welding-drone automaton head with brass multi-lens welding goggles and iron gas-mask nozzle',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): riveted soot-iron chassis strapped with twin pressurized copper acetylene gas tanks and gauges on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): articulated iron mechanical arms ending in heavy brass blowtorch nozzles and clamp pincers',
      legs: 'ISOLATED LOWER CHASSIS ONLY (waist down, no torso): industrial four-legged hydraulic iron spider-strider legs with brass pistons',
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
    materialIdentity: 'heavily riveted rusted cast-iron tank plating with smoking exhaust pipes and heavy steel treads',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): riveted rusted-iron steampunk tank-automaton turret head with steel jaw-grille and glowing amber vision slit',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): heavy riveted rust-iron boiler chest with pressure gauge and twin smoking iron exhaust chimneys on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): hydraulic rusted-iron piston arms ending in heavy toothed excavator-shovel crusher claws',
      legs: 'ISOLATED LOWER CHASSIS ONLY (waist down, no torso): armored steampunk caterpillar tank-tread drive chassis with heavy iron cogwheels',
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
    materialIdentity: 'sleek blackened gunmetal and engraved antique brass clockwork gears with razor steel blades',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): sleek grimdark clockwork assassin automaton mask-head in gunmetal and brass with glowing red targeting monocle eye',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): articulated dark-steel and brass clockwork torso exposing tightly wound golden mainspring gears inside the ribs',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): slender articulated brass-and-gunmetal arms fitted with folding wrist-stiletto blades',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): agile spring-loaded bladed clockwork strider legs in blackened steel and brass',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): brutal grimdark iron lumber-automaton head with rotary grinder-teeth jaw, cage visor, and glowing furnace eye',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): heavy oil-stained cast-iron engine torso driven by exposed chain-belts and spinning dorsal flywheel gears',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): heavy hydraulic iron forearms terminating in twin oversized jagged circular buzzsaw blades',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): heavy spiked iron piston legs with anchoring claw-spurs and chain drives',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grimdark mechanical centurion helmet-head in black iron with brass transverse crest and glowing amber rangefinder visor',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): heavy riveted legionary iron cuirass with twin short-barreled siege mortars mounted over the shoulders',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): armored iron gauntlet arms integrated with heavy smoking rotary autocannon barrels',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): thick bronze-trimmed iron siege-greave legs with deployable recoil anchor spades',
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
    materialIdentity: 'ornate dark bronze and gunmetal sentinel plating wound with copper Tesla coils and crackling cyan electric arcs',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ornate dark-brass clockwork sentinel helmet head with glowing cyan arc-lens visor and copper Tesla prongs',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): dark bronze-and-steel cuirass revealing a glowing cyan aether-coil reactor core and dorsal copper dynamo rings',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): articulated bronze-and-iron mechanical arms wound with copper Tesla coils and shock-hammer fists',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): heavy articulated brass-and-steel mechanical strider legs with ceramic insulators and iron talons',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): colossal riveted iron dreadnought automaton head with brass steam-whistle horns, barred furnace jaw, and glowing amber eyes',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): monumental steampunk iron boiler chest with brass pressure dials, thick pipes, and four smoking smokestacks',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): gigantic multi-piston hydraulic iron arms ending in colossal flat-faced siege-hammer fists',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): massive industrial hydraulic pillar-legs plated in riveted iron with heavy stamping foot-pads',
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
    materialIdentity: 'blackened cast-iron foundry armor glowing bright molten-orange from an internal blast-furnace core',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): menacing blackened cast-iron foundry golem head with barred iron grate face blazing with bright molten-orange furnace fire inside',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): massive black iron blast-furnace chest with an iron grate belly glowing with molten metal and smoking slag-stacks',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right mechanical arms side-by-side, no torso): heavy cast-iron golem arms glowing red-hot at the seams ending in white-hot blacksmith pincer-fists',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): monumental anvil-shaped black cast-iron golem legs with glowing ember vents at the knees',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): gaunt snarling grimdark undead plague-ghoul head with sunken glowing green eyes, tattered ears, and needle-fanged corpse jaw',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): hunched emaciated corpse-grey undead ribcage torso with bone spines piercing the spine and frayed burial bindings',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): long sinewy pallid ghoul forearms ending in filthy elongated black corpse-claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): crouched sinewy undead ghoul hindlegs wrapped in grave-rags with clawed bare feet',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): terrifying grimdark screaming undead banshee head veiled in tattered mourning lace with hollow cyan-glowing eyes and floating spectral hair',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): translucent skeletal ribcage shrouded in dark tattered funeral robes and swirling cyan soul-mist',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): ghostly pale spectral arms trailing ragged veil sleeves ending in glowing cyan phantom claws',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ancient grimdark undead mummy-priest head wrapped in rune-marked linen bandages with cracked tarnished-gold funerary headdress and glowing teal eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): desiccated undead chest tightly bound in ancient linen wrappings and a corroded bronze tomb-pectoral collar',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): mummified skeletal arms trailing loose rune-inscribed linen bandages and bronze wrist-cuffs',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): bandaged undead mummy legs draped in a tattered hieroglyph-marked tomb kilt',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grimdark undead executioner revenant head wearing a stitched black leather hangman hood over a skull face with glowing pale-cyan eye slits',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): hulking undead torso bound in heavy rusted iron gallows chains, spiked leather straps, and exposed ribs',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): massive gauntleted undead arms chained to notched black-iron executioner cleaver-axes',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): heavy iron-shackled undead boots and blood-stained tattered leather executioner apron',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): cracked black-iron death-knight crown helmet fused onto a grinning bleached skull with eerie ghostly teal eye-glow',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): battered gothic black-iron breastplate reinforced with rib-bones, tattered grave-cloak, and dorsal bone spikes',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): spiked black-iron skeletal knight arms with rune-etched gauntlets and fused bone-blade forearms',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): heavy corroded gothic plate-armored skeletal knight legs with skull knee-guards and tattered chainmail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): colossal horned giant skull head fused from multiple smaller bleached skulls bound in iron bands with cyan soul-fire eyes',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): massive fortress-chest built from dozens of fused giant ribcages and skulls glowing internally with ghostly cyan flame',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): hulking construct arms formed of braided femur-bones and iron chains ending in spiked bone-mace fists',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): thick pillar legs constructed from fused skeletal bones, skulls, and dark iron clamps',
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
    materialIdentity: 'ornate fluted dark-crimson and black gothic vampire plate armor, aristocratic pale vampire skin, and leathery bat-cloak wings',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): aristocratic feral grimdark vampire lord head with chalk-pale skin, swept white hair, glowing blood-red eyes, and bared elongated fangs',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): ornate fluted blood-crimson gothic plate cuirass with high bat-collar and tattered black bat-membrane cape-wings',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): engraved crimson-and-black gauntleted vampire arms ending in long razor blood-stained talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): gothic fluted dark-crimson plate greaves and tattered black nobleman coat-tails',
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
    materialIdentity: 'horned ancient bleached lich-skull bone, spiked dark-iron gothic necro-plate, chains, and blazing cyan soul-fire',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): horned ancient undead arch-lich skull crown head with blazing cyan soul-fire burning inside eye sockets and fanged jaw',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): spiked dark-iron gothic necro-armor ribcage torso exposing a glowing cyan soul-flame phylactery lantern heart',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): gauntleted skeletal undead arms wrapped in dark iron chains ending in razor bony claws',
      legs: 'ISOLATED LOWER BODY ONLY (waist down, no torso): levitating tattered dark burial shroud robes dissolving into swirling spectral cyan soul-mist tendrils instead of legs',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grotesque grimdark stitched flesh-amalgam mutant head patched with heavy surgical staples, brass bolts, and uneven bared fangs',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): hulking patchwork grafted olive-and-pale muscle torso stitched with coarse black suture cord and brass fluid valves',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): oversized stitched mutant brawler arms reinforced with iron bone-staples and heavy clawed hands',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): stocky stitched patchwork mutant legs with surgical braces and tattered lab-canvas loincloth',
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
    materialIdentity: 'pale-green mutated flesh strapped in copper harnesses carrying bubbling emerald-green glass plague vats and black rubber hoses',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grimdark bio-mutant head wearing a cracked brass respirator snout pierced by mutated fangs and glowing green glass lenses',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): stitched pale-green mutant chest strapped with a large bubbling emerald-green glass plague tank on the spine',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): grafted mutant forearms fitted with brass syringe-injectors and pressurized green fluid hoses',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): stitched mutant legs reinforced with copper braces, rubber tubing, and heavy iron-soled boots',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): feral bio-engineered acid-hybrid head with split fanged mandibles, surgical skull-ports, and glowing chartreuse acid dripping from jaws',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): sinewy dark-teal mutant chest crisscrossed by glowing acid-green veins and glass pressure ampoules',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): lean grafted hybrid forearms with glowing green acid-veins and dripping bone-talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): digitigrade bio-hybrid hindlegs with exposed tendon-tubes, acid-green veins, and barbed tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): furious grimdark lab-experiment mutant head bursting through a broken iron muzzle-cage with bone brow-spikes and glowing teal eyes',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): sinewy scarred mutant torso with hyper-grown serrated ivory spine-blades erupting through surgical metal ports',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): muscular grafted mutant forearms with long razor-sharp ivory bone-swords protruding from the wrists and elbows',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): agile scarred bio-subject legs with protruding bone shin-blades and broken iron ankle shackles',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): uncanny grimdark alchemical homunculus head covered with a cluster of asymmetric glowing golden and emerald eyes in brass socket-rings',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): stitched alchemical flesh torso with embedded brass-rimmed blinking eyes, copper tubes, and glowing green vials',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): multi-jointed grafted homunculus arms with small eyes on the shoulders ending in surgical claw-hands',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): sinewy vat-grown homunculus legs strapped with leather alchemist belts and brass knee-valves',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): hulking stitched green-skinned alchemical mutant head with surgical scars, bared fangs, and riveted brass neck-collar',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): muscular stitched green mutant torso with glowing green glass mutagen serum vials and black rubber hoses on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): massive stitched green alchemical-mutant arms wired with brass couplings and pressurized green serum tubing',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): heavy stitched green mutant legs with surgical staples clad in a tattered dark alchemist loincloth',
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
    materialIdentity: 'exposed oversized bioluminescent cyan-green brain inside a brass-rimmed glass dome wired to pale mutated flesh and copper electrodes',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grimdark bio-experiment head with an oversized glowing cyan-green brain encased in a cracked brass-rimmed glass dome above a fanged face',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): pale grafted mutant chest wired with copper spinal electrodes, glowing fluid tubes, and crackling bio-electric nodes',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): grafted bio-cybernetic arms with copper electrode gauntlets and crackling cyan nerve-lightning claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): mutated legs wired with heavy insulated nerve-cables, brass braces, and glowing serum ampoules',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): raging grimdark bio-stim berserker head with iron jaw-plate, glowing emerald stim-tubes plugged into temples, and roaring fangs',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): hyper-muscular scarred mutant chest rigged with a rack of six glowing green stim-syringes and brass heart-pump',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): colossal vein-bulging bio-berserker arms with iron knuckle-plates and auto-injector pistons in the biceps',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): massive muscular stitched berserker legs reinforced with iron piston-braces and broken chain shackles',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ferocious grimdark deep-sea moray eel monster head with mottled dark-teal skin, secondary pharyngeal inner jaws, and needle glass-fangs',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): sinuous muscular dark-teal moray eel torso with jagged dorsal fin-crest running down the spine',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): sleek webbed abyssal-teal aquatic forearms armed with serrated fin-blades and hooked claws',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): armored spiny dark-crimson king-crab monster head encrusted with barnacles, stalked black eyes, and foaming mouthparts',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): broad spiny rust-red crustacean carapace breastplate covered in sea-barnacles and jagged shell spikes',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): heavy spiny red-and-charcoal crab limbs ending in massive asymmetrical barnacle-covered crusher claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): armored crustacean waist with six long spiny king-crab walking legs',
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
    materialIdentity: 'ancient craggy dark sea-slate snapping-turtle shell covered in keel-spikes, kelp, and thick leathery scales',
    visuals: {
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ancient grimdark alligator-snapping-turtle monster head with hooked razor beak, armored brow-scales, and fierce yellow eyes',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): massive spiked dark-slate snapping-turtle carapace shell with bone plastron chestplate and barnacles',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): thick armored scaly turtle forelimbs with heavy stone-like shield plates and digging claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): stocky heavily-scaled snapping-turtle hindlegs with clawed feet and spiked prehistoric tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): menacing grimdark hammerhead-shark monster head with wide T-shaped cephalofoil, scarred slate-blue skin, gill slits, and rows of serrated teeth',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): muscular battle-scarred slate-blue shark torso with rib-gills and a tall notched dorsal fin on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): powerful sharkskin brawler arms with sharp pectoral fin-blades on the forearms and webbed claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): muscular aquatic predator hindlegs with finned calves and a powerful crescent shark-tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): horrifying grimdark abyssal anglerfish head with cavernous jaw full of long translucent needle-fangs, milky eyes, and glowing cyan forehead lantern-lure',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): bloated scarred abyssal-indigo deep-sea monster torso with glowing cyan bioluminescent spots and spiny fin-rays',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): gnarly abyssal-indigo webbed arms sprouted with glowing cyan fin-spines and long hooked talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): squat powerful deep-sea monster legs with tattered luminescent fins and barbed tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ferocious grimdark giant saltwater-crocodile head with long armored snout, slit golden eyes, and interlocking rows of conical white fangs',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): hulking dark-olive crocodilian torso armored in raised square bone-scutes and pale ribbed belly-scales',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): muscular heavily-scaled crocodile forearms with ridged scutes and thick black rending claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): powerful scaly crocodile hindlegs and a massive serrated armor-plated crocodilian tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): menacing grimdark kraken cephalopod head with bulbous scarred crimson-slate mantle hood, glaring yellow octopus eyes, and facial mouth-tentacles around a dark beak',
      torso: 'ISOLATED TORSO ONLY (no head, no arms, no legs): muscular abyssal-crimson and slate-blue kraken torso encrusted with barnacles, bioluminescent pores, and coiled mantle-ridges',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): terrifying grimdark great-white megalodon shark head with scarred steel-grey snout, white jaws, black predator eyes, and triple rows of serrated fangs',
      torso: 'ISOLATED TORSO & BACK ONLY (no head, no arms, no legs): massive muscular steel-grey and bone-white shark chest crossed by old harpoon scars with a tall battle-notched dorsal fin',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): colossal scarred grey-and-white shark-brawler arms with serrated fin-edges and hooked claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): powerful muscular shark-predator hindlegs with fin-spurs and a sweeping caudal shark tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ominous grimdark giant shadow-raven head with glossy pitch-black feathers, long sharp slate-black beak, and piercing amber-red eyes',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): dark feathered avian-harpy chest with bone talismans and spread iridescent black raven wings on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): black-feathered avian forearms tapering into scaly dark-grey talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): digitigrade scaly black bird-of-prey hindlegs with sharp grasping raven talons and fan of black tail feathers',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): grimdark carrion bone-vulture head with wrinkled pale-grey skin, heavy hooked bone-crushing beak, and ragged ash-feather neck ruff',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): rugged brown-and-ash feathered vulture chest adorned with bone trophy necklace and wide tattered scavenger wings',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): sinewy feathered vulture forearms with bone wrist-guards and hooked carrion talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): scaly ash-grey avian vulture hindlegs with long curved talons and ragged tail plumes',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): fierce grimdark horned great-owl head with tall ear-tuft feathers, large glowing golden eyes, and sharp black hooked beak',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): thick mottled silver-ash and dark-brown feathered owl chest with wide silent-flight wings spread behind',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): heavily feathered silver-and-umber owl forearms ending in powerful black raptor talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): feathered owl-raptor hindlegs down to massive curved black talons and barred tail feathers',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ferocious grimdark giant vampire-bat monster head with tall ribbed bat ears, leaf-nose snout, red eyes, and bared blood-fangs',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): muscular dark-charcoal furred bat-beast chest with wide leathery clawed bat-wings folded behind the shoulders',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): sinewy chiropteran forearms with scalloped dark leather wing-membranes and hooked thumb-claws',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): agile furred bat-beast hindlegs ending in five curved hanging talons',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): noble fierce grimdark storm-condor raptor head with slate-grey crest feathers, white neck-ruff, and sharp bronze-sheathed beak',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): armored bronze-and-slate feathered raptor chest with vast sweeping condor storm-wings on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): powerful slate-feathered condor forearms armored with engraved bronze vambraces and sharp talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): sturdy feathered avian raptor hindlegs with bronze greaves, golden talons, and wide tail-feathers',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): sinister grimdark basilisk-cockatrice head with jagged crimson comb-crest, hooked venomous beak-fangs, and glowing petrifying yellow eyes',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): armored dark-emerald reptile scales blended with ragged crimson feathers and spiny draconic half-wings',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): scaly emerald-and-crimson feathered draconic forearms ending in long black talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): powerful scaly avian-reptile hindlegs with spurred talons and a long barbed serpent-dragon tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): majestic ferocious grimdark royal griffin-eagle head with ivory-and-bronze feathers, feathered ear-crests, and razor gilded eagle beak',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): engraved antique-gold and bronze chestplate over feathered griffin breast with grand sweeping eagle wings on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): armored feathered griffin forearms with bronze pauldrons ending in deadly curved golden eagle talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): muscular golden-furred and feathered griffin hindlegs with clawed paws, bronze greaves, and tufted tail',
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
      head: 'ISOLATED HEAD ONLY (no torso, no arms, no legs): ferocious grimdark apex wyvern-dragon head with swept-back obsidian horns, armored crimson-black scales, glowing molten eyes, and smoke-breathing fanged maw',
      torso: 'ISOLATED TORSO & WINGS ONLY (no head, no arms, no legs): heavily scaled obsidian-and-crimson dragon chest with glowing ember throat-seams and vast clawed leathery wyvern wings on the back',
      arms: 'ISOLATED PAIR OF ARMS ONLY (left and right arms side-by-side, no torso): muscular dragon-scaled forearms plated in jagged black scutes ending in wicked curved dragon talons',
      legs: 'ISOLATED LOWER BODY & LEGS ONLY (waist down, no torso): powerful digitigrade dragon-scaled hindlegs with heavy talons and a long spiked wyvern tail',
    },
  },
];

// ============================================================================
// DERIVED 256-PART CATALOG & FAST LOOKUP MAPS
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
