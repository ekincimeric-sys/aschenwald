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
// HERO-FIRST LIVE CATALOG (NANO BANANA -> RIG-V7.1 -> 1024x1024 HIDPI WEBP)
// Exclusively verified Hero-First Gacha Heroes (36 Heroes = 144 pullable parts:
// Complete Natürlich 8/8, Biohack 8/8, Aquatisch 8/8, Himmlisch 8/8 + 4 Vanguards).
// ============================================================================

export const UR_CHARACTER_CATALOG: readonly UrCharacterBlueprint[] = [
  // ==========================================================================
  // FRAKTION 1/10 KOMPLETT: NATÜRLICH (8/8 HERO-FIRST HELDEN)
  // ==========================================================================

  // 1. König Kavir (Natürlich #1)
  {
    archetypeId: 'loewe',
    raceSlug: 'natuerlich',
    archetypeName: 'König Kavir',
    namePrefix: 'Wüstenkönig',
    nameNoun: 'Kavir',
    race: RaceId.Natuerlich,
    baseStars: 5,
    stats: {
      hp: 452,
      atk: 69,
      def: 44,
      spd: 33,
      critRate: 19,
      headPower: 45,
      armsPower: 52,
    },
    partNames: {
      head: 'Rubinkronen-Löwenhaupt',
      torso: 'Vernarbte Sonnenkönig-Brust & Fangzahnkette',
      arms: 'Groß-Krummsäbel & Sonnenfeuer-Klaue',
      legs: 'Löwenkopf-Gürtel & Krallenpranken',
    },
    skillHead: 'Gebrüll des Wüstenthrons',
    headSummary: 'Erschütterndes Königsgebrüll bricht gegnerische Deckung',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Nackte Wüstenmajestät',
    passiveSummary: '+26 % Gegenangriffs-Initiative und unerschütterliche Präsenz',
    passiveType: 'counter_haste',
    passiveValue: 26,
    skillArms: 'Sonnenfeuer-Richtstreich',
    armsSummary: 'Gewaltiger Krummsäbel-Hieb gefolgt von lodernder Sonnenfeuer-Klaue',
    armsExtra: { selfShield: 40 },
    traitLegs: 'Aufrechter Königssprung',
    materialIdentity:
      'bare-chested scarred upright bipedal grimdark-inked Desert-Lion War-King Kavir with ruby-gold crown, fang necklace, crimson shoulder clasp, notched golden executioner great-scimitar, and blazing solar-fire claw gauntlet (0 quadruped, 0 saddle)',
    visuals: {
      head: 'Hero-First 3/4-right King Kavir roaring scarred golden-maned lion monarch head with ruby crown',
      torso: 'Hero-First 3/4-right King Kavir bare muscular scarred lion chest with fang necklace and crimson shoulder mantle',
      arms: 'Hero-First 3/4-right King Kavir colossal sun-gold great-scimitar and blazing solar-fire claw gauntlet',
      legs: 'Hero-First 3/4-right King Kavir upright bipedal lion legs with golden lion belt-girdle and crimson war-kilt',
    },
  },

  // 2. Kriegsherr Ganeshvara (Natürlich #2)
  {
    archetypeId: 'elefant',
    raceSlug: 'natuerlich',
    archetypeName: 'Kriegsherr Ganeshvara',
    namePrefix: 'Elfenbein',
    nameNoun: 'Ganeshvara',
    race: RaceId.Natuerlich,
    baseStars: 5,
    stats: {
      hp: 486,
      atk: 65,
      def: 51,
      spd: 27,
      critRate: 15,
      headPower: 43,
      armsPower: 51,
    },
    partNames: {
      head: 'Jadekronen-Stoßzahnhaupt',
      torso: 'Kaiserjade & Sonnengold-Belagerungskürass',
      arms: 'Jade-Belagerungsstreitkolben & Stoßzahnschild',
      legs: 'Eisenbeschlagene Elfenbein-Säulenbeine',
    },
    skillHead: 'Donnerruf des Elfenbeinthrons',
    headSummary: 'Kriegstrompete stärkt Abwehr und härtet die Frontlinie',
    headExtra: { selfShield: 44, selfHeal: 22 },
    passiveTorso: 'Kaiserjade-Bastion',
    passiveSummary: 'Erzeugt einen unerschütterlichen Jade-Schutzwall bei Rundenbeginn',
    passiveType: 'radiant_ward',
    passiveValue: 58,
    skillArms: 'Festungsbrecher-Keulenhieb',
    armsSummary: 'Zerschmetternder Belagerungsschlag hinter stoßzahnbewehrtem Turmschild',
    armsExtra: { aoe: true, selfShield: 30 },
    traitLegs: 'Unaufhaltsamer Säulenmarsch',
    materialIdentity:
      'colossal upright bipedal grimdark-inked Ivory Elephant Siege-Warlord Ganeshvara in sun-gold, imperial-jade, and crimson plate with iron-banded tusks, spiked jade-gold siege war-mace, and tusked crimson tower shield (0 quadruped, 0 saddle)',
    visuals: {
      head: 'Hero-First 3/4-right Warlord Ganeshvara jade-crowned scarred bull-elephant head with banded ivory tusks',
      torso: 'Hero-First 3/4-right Warlord Ganeshvara sun-gold and imperial-jade siege breastplate',
      arms: 'Hero-First 3/4-right Warlord Ganeshvara spiked jade-gold siege war-mace and tusked crimson tower shield',
      legs: 'Hero-First 3/4-right Warlord Ganeshvara upright bipedal iron-and-gold pillar greaves with crimson tabard',
    },
  },

  // 3. Sturmbrecher Rokhar (Natürlich #3)
  {
    archetypeId: 'nashorn',
    raceSlug: 'natuerlich',
    archetypeName: 'Sturmbrecher Rokhar',
    namePrefix: 'Donnerhorn',
    nameNoun: 'Rokhar',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: {
      hp: 474,
      atk: 68,
      def: 49,
      spd: 26,
      critRate: 16,
      headPower: 44,
      armsPower: 53,
    },
    partNames: {
      head: 'Eisenvisier-Doppelhornhaupt',
      torso: 'Glutriss-Eisenkürass & Türkiskette',
      arms: 'Bernsteinglut-Kriegshammer & Dornenschild',
      legs: 'Vernietete Aschesteppen-Stampfer',
    },
    skillHead: 'Donnerhorn-Rammstoß',
    headSummary: 'Zertrümmert feindliche Schilde mit eisenbeschlagenem Stirnhorn',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Glutriss-Stammespanzer',
    passiveSummary: 'Dämpft eingehende Treffer mit vernietetem Aschesteppen-Stahl',
    passiveType: 'steam_shield',
    passiveValue: 52,
    skillArms: 'Erdspalter-Beben',
    armsSummary: 'Schmettert den glühenden Bernstein-Runenhammer durch die Frontlinie',
    armsExtra: { aoe: true, selfShield: 32 },
    traitLegs: 'Unaufhaltsamer Stampfschritt',
    materialIdentity:
      'heavily armored upright bipedal grimdark-inked Rhino Ash-Steppe Storm-Breaker Rokhar in riveted iron-bronze plate with turquoise beads, glowing amber fissures, amber-rune siege warhammer, and spiked turquoise battering shield',
    visuals: {
      head: 'Hero-First 3/4-right Storm-Breaker Rokhar iron-visored horned rhino warlord head',
      torso: 'Hero-First 3/4-right Storm-Breaker Rokhar riveted iron cuirass with turquoise beads and amber fissures',
      arms: 'Hero-First 3/4-right Storm-Breaker Rokhar glowing amber-rune siege warhammer and spiked turquoise shield',
      legs: 'Hero-First 3/4-right Storm-Breaker Rokhar upright bipedal riveted iron greaves with crimson war-cloth',
    },
  },

  // 4. Schattenklinge Akiko (Natürlich #4)
  {
    archetypeId: 'fuchs',
    raceSlug: 'natuerlich',
    archetypeName: 'Schattenklinge Akiko',
    namePrefix: 'Blutschatten',
    nameNoun: 'Akiko',
    race: RaceId.Natuerlich,
    baseStars: 5,
    stats: {
      hp: 426,
      atk: 72,
      def: 39,
      spd: 41,
      critRate: 24,
      headPower: 46,
      armsPower: 53,
    },
    partNames: {
      head: 'Vernarbtes Rotfuchs-Assassinenhaupt',
      torso: 'Mitternachts-Shinobiweste & Karmesinschal',
      arms: 'Verfluchtes Blut-Ninjato & Kunai',
      legs: 'Bandagierte Kitsune-Shinobiläufe',
    },
    skillHead: 'Raubtierblick aus dem Schatten',
    headSummary: 'Durchschaut feindliche Deckung und beschleunigt den nächsten Zug',
    headExtra: { speedBoostTurns: 2, selfHeal: 20 },
    passiveTorso: 'Karmesin-Shinobigurt',
    passiveSummary: '+27 % blitzschnelle Konter-Initiative aus dem Hinterhalt',
    passiveType: 'counter_haste',
    passiveValue: 27,
    skillArms: 'Blutklingen-Kreuzschnitt',
    armsSummary: 'Lautloser Doppelschnitt aus Ninjato und gezacktem Kunai-Dolch',
    armsExtra: { aoe: true, dotDamage: 21, dotTurns: 2 },
    traitLegs: 'Lautloser Tabi-Schattensprung',
    materialIdentity:
      'tall upright adult 1:7.8 grimdark-inked Shinobi Kitsune Dual-Blade Assassin Akiko in sleeveless midnight-indigo ninja gi, blood-crimson scarf and kunai obi, bandaged shins, compact red fox tail, wielding dual crimson-glowing ninjato and reverse-grip kunai (0 shield, 0 lantern)',
    visuals: {
      head: 'Hero-First 3/4-right Shadow-Blade Akiko fierce scarred red-fox assassin head',
      torso: 'Hero-First 3/4-right Shadow-Blade Akiko sleeveless midnight-indigo shinobi vest with crimson scarf and obi',
      arms: 'Hero-First 3/4-right Shadow-Blade Akiko dual crimson-glowing ninjato sword and reverse-grip kunai arms',
      legs: 'Hero-First 3/4-right Shadow-Blade Akiko indigo shinobi trousers, bandaged shins, tabi, and compact fox tail',
    },
  },

  // 5. Priesterin Naja-Kali (Natürlich #5)
  {
    archetypeId: 'schlange',
    raceSlug: 'natuerlich',
    archetypeName: 'Priesterin Naja-Kali',
    namePrefix: 'Smaragdkobra',
    nameNoun: 'Naja-Kali',
    race: RaceId.Natuerlich,
    baseStars: 5,
    stats: {
      hp: 434,
      atk: 73,
      def: 40,
      spd: 37,
      critRate: 23,
      headPower: 46,
      armsPower: 54,
    },
    partNames: {
      head: 'Smaragdkronen-Kobrahaubenhaupt',
      torso: 'Türkisjuwelen-Schlangenschuppenmieder',
      arms: 'Zwillingszahn-Ritualglefe & Schlangenschild',
      legs: 'Zentrierter Smaragdkobra-Nagaleib',
    },
    skillHead: 'Hypnotischer Kobrablick',
    headSummary: 'Lähmt die Abwehr des Ziels und injiziert konzentriertes Kobragift',
    headExtra: { dotDamage: 25, dotTurns: 2, defBreakTurns: 1 },
    passiveTorso: 'Schlangentempel-Vergeltung',
    passiveSummary: 'Vergiftet Angreifer über den geweihten Smaragdschuppen-Harnisch',
    passiveType: 'thorn_venom',
    passiveValue: 27,
    skillArms: 'Ritualglefen-Giftwirbel',
    armsSummary: 'Weiter Zwillingszahn-Glefenschnitt durch die gesamte Gegnerreihe',
    armsExtra: { aoe: true, dotDamage: 19, dotTurns: 2 },
    traitLegs: 'Zentrierte Tempelwindung',
    materialIdentity:
      'stern gothic-noble grimdark-inked Serpent High-Priestess Naja-Kali with antique-gold and emerald flared cobra-hood crown, emerald-scale ritual cuirass, twin-fanged golden war-glaive, serpent sun-disc buckler, and centrally coiled emerald-gold Naga serpent body',
    visuals: {
      head: 'Hero-First 3/4-right Priestess Naja-Kali stern noble face with golden-emerald cobra-hood temple crown',
      torso: 'Hero-First 3/4-right Priestess Naja-Kali sleeveless emerald-scale and antique-gold ritual cuirass',
      arms: 'Hero-First 3/4-right Priestess Naja-Kali twin-fanged golden war-glaive and turquoise serpent sun-disc shield',
      legs: 'Hero-First 3/4-right Priestess Naja-Kali centrally coiled emerald-and-gold Naga serpent lower body',
    },
  },

  // 6. Totembrecher Korgath (Natürlich #6)
  {
    archetypeId: 'gorilla',
    raceSlug: 'natuerlich',
    archetypeName: 'Totembrecher Korgath',
    namePrefix: 'Totembrecher',
    nameNoun: 'Korgath',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: {
      hp: 468,
      atk: 74,
      def: 44,
      spd: 31,
      critRate: 21,
      headPower: 46,
      armsPower: 56,
    },
    partNames: {
      head: 'Blutbemaltes Silberrücken-Kriegshaupt',
      torso: 'Runenbemalte Urkraft-Brust & Zahnkette',
      arms: 'Angekettete Basaltstein-Brecherfäuste',
      legs: 'Jadegurt-Silberrückenpranken',
    },
    skillHead: 'Urzeitliches Kriegsgebrüll',
    headSummary: 'Wilder Schlachtruf zerschmettert Rüstung und entfacht Kampfrausch',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Blutrunen der Ahnen',
    passiveSummary: '+28 % Exekutions-Wucht im unbewaffneten Nahkampfrausch',
    passiveType: 'ember_exec',
    passiveValue: 28,
    skillArms: 'Doppelfaust-Erdbeben',
    armsSummary: 'Zerschmettert den Boden mit beiden angeketteten Basaltstein-Fäusten',
    armsExtra: { aoe: true },
    traitLegs: 'Bebender Urwaldstand',
    materialIdentity:
      'primal bare-furred upright bipedal grimdark-inked Silverback Gorilla Unarmed Totem-Brawler Korgath with glowing crimson skull-warpaint, fang necklace, jade-rope hide loincloth, and twin massive iron-chained ancestral basalt-stone rune fist-cestus gauntlets (0 shield)',
    visuals: {
      head: 'Hero-First 3/4-right Totem-Breaker Korgath snarling crimson-warpainted silverback head with fang circlet',
      torso: 'Hero-First 3/4-right Totem-Breaker Korgath bare muscular dark-furred chest with crimson runes and fang necklace',
      arms: 'Hero-First 3/4-right Totem-Breaker Korgath twin massive iron-chained basalt-stone rune fist-cestus gauntlets',
      legs: 'Hero-First 3/4-right Totem-Breaker Korgath upright dark-furred ape legs with jade-rope belt and hide loincloth',
    },
  },

  // 7. Klingenmeister Zafiro (Natürlich #7)
  {
    archetypeId: 'zebra',
    raceSlug: 'natuerlich',
    archetypeName: 'Klingenmeister Zafiro',
    namePrefix: 'Steppenwirbel',
    nameNoun: 'Zafiro',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: {
      hp: 438,
      atk: 70,
      def: 42,
      spd: 42,
      critRate: 22,
      headPower: 44,
      armsPower: 53,
    },
    partNames: {
      head: 'Türkisperlen-Steppenläuferhaupt',
      torso: 'Sonnengold-Brigantine & Karmesinschärpe',
      arms: 'Geschwungener Steppensäbel & Stammesschild',
      legs: 'Zweibeinige Steppenläufer-Hufschienen',
    },
    skillHead: 'Draufgänger-Grinsen der Steppe',
    headSummary: 'Verleiht stürmischen Temposchub für blitzschnelle Vorstöße',
    headExtra: { speedBoostTurns: 2 },
    passiveTorso: 'Sonnenrad der freien Steppe',
    passiveSummary: '+26 % Konter-Initiative durch ungebändigte Steppenfreiheit',
    passiveType: 'counter_haste',
    passiveValue: 26,
    skillArms: 'Wirbelnder Steppensäbel',
    armsSummary: 'Flinker Säbelstreich mit bunter Türkis-Stammesschildparade',
    armsExtra: { defBreakTurns: 1, selfShield: 34 },
    traitLegs: 'Aufrechter Steppensprint',
    materialIdentity:
      'charismatic grinning upright bipedal 1:7.8 grimdark-inked Steppe Zebra Blademaster Zafiro with turquoise-beaded mohawk mane, crimson sash over sun-gold brigandine, curved steppe sabre, and colorful turquoise-crimson tribal buckler (0 centaur, 0 saddle)',
    visuals: {
      head: 'Hero-First 3/4-right Blademaster Zafiro smirking striped zebra head with turquoise-beaded mohawk',
      torso: 'Hero-First 3/4-right Blademaster Zafiro sun-gold brigandine cuirass with turquoise medallions and crimson sash',
      arms: 'Hero-First 3/4-right Blademaster Zafiro curved steppe sabre and colorful turquoise-crimson tribal buckler',
      legs: 'Hero-First 3/4-right Blademaster Zafiro tall upright bipedal golden greaves and hoofed sabatons',
    },
  },

  // 8. Wächterfürst Kibo (Natürlich #8)
  {
    archetypeId: 'giraffe',
    raceSlug: 'natuerlich',
    archetypeName: 'Wächterfürst Kibo',
    namePrefix: 'Hochsteppen',
    nameNoun: 'Kibo',
    race: RaceId.Natuerlich,
    baseStars: 4,
    stats: {
      hp: 446,
      atk: 67,
      def: 44,
      spd: 36,
      critRate: 19,
      headPower: 45,
      armsPower: 50,
    },
    partNames: {
      head: 'Bronzekragen-Ödlandwächterhaupt',
      torso: 'Türkis-Sonnengold-Lamellenharnisch',
      arms: 'Ödland-Kriegshellebarde & Sonnenschild',
      legs: 'Zweibeinige Hochsteppen-Kriegsschienen',
    },
    skillHead: 'Wachblick über dem Ascheödland',
    headSummary: 'Überblickt das Schlachtfeld für Heilung und taktische Initiative',
    headExtra: { selfHeal: 28, speedBoostTurns: 1 },
    passiveTorso: 'Lamellenwall der Savanne',
    passiveSummary: 'Schützt mit schwerem Sonnengold- und Türkis-Lamellenpanzer',
    passiveType: 'radiant_ward',
    passiveValue: 50,
    skillArms: 'Hellebarden-Sonnenschlag',
    armsSummary: 'Weiter Hellebardenhieb hinter karmesin-türkisem Sonnenwappenschild',
    armsExtra: { aoe: true, selfHeal: 20 },
    traitLegs: 'Standfester Hochsteppenmarsch',
    materialIdentity:
      'imposing upright bipedal 1:7.8 grimdark-inked Giraffe Wasteland Sentinel-Lord Kibo with bronze-ringed ossicone horns, armored gorget, sun-gold and turquoise lamellar cuirass, notched wasteland war-halberd, and crimson-turquoise sun tower shield (0 quadruped, 0 lantern)',
    visuals: {
      head: 'Hero-First 3/4-right Sentinel-Lord Kibo stern scarred giraffe head with armored bronze collar',
      torso: 'Hero-First 3/4-right Sentinel-Lord Kibo sun-gold and tribal-turquoise lamellar cuirass',
      arms: 'Hero-First 3/4-right Sentinel-Lord Kibo wasteland war-halberd and crimson-turquoise sun tower shield',
      legs: 'Hero-First 3/4-right Sentinel-Lord Kibo tall upright bipedal sun-gold greaves with crimson war-cloth',
    },
  },

  // ==========================================================================
  // FRAKTION 2/10 KOMPLETT: BIOHACK (8/8 HERO-FIRST HELDEN)
  // ==========================================================================

  // 9. Dr. Moros (Biohack #1)
  {
    archetypeId: 'seuchentanktraeger',
    raceSlug: 'biohacked',
    archetypeName: 'Dr. Moros',
    namePrefix: 'Seuchenchirurg',
    nameNoun: 'Moros',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: {
      hp: 446,
      atk: 68,
      def: 43,
      spd: 31,
      critRate: 18,
      headPower: 44,
      armsPower: 51,
    },
    partNames: {
      head: 'Messingschnabel-Seuchenmaske',
      torso: 'Smaragdleder-Serumpumpenkürass',
      arms: 'Chirurgen-Knochensäge & Hochdruck-Injektor',
      legs: 'Smaragdleder-Chirurgenstiefel',
    },
    skillHead: 'Ätherdampf-Narkose',
    headSummary: 'Verströmt konzentrierten Alchemie-Nebel mit Ätzschaden',
    headExtra: { dotDamage: 24, dotTurns: 2 },
    passiveTorso: 'Reanimations-Serumkreislauf',
    passiveSummary: 'Regeneriert jede Runde Lebenspunkte aus den Neongrün-Serumpumpen',
    passiveType: 'mutagen_surge',
    passiveValue: 32,
    skillArms: 'Knochensäge & Hochdruck-Injektion',
    armsSummary: 'Verschießt brodelndes Neongrün-Serum und zersägt feindliche Deckung',
    armsExtra: { aoe: true, dotDamage: 18, dotTurns: 2 },
    traitLegs: 'Unerbittlicher Visitenmarsch',
    materialIdentity:
      'upright bipedal grimdark-inked Biopunk Plague Grand-Surgeon Dr. Moros in dark emerald surgical leather and tarnished brass plate with glowing neon-green serum cylinders, beaked brass plague mask, surgical bone-saw cleaver, and pressurized serum injector cannon (0 censer)',
    visuals: {
      head: 'Hero-First 3/4-right Dr. Moros riveted brass beaked plague-surgeon mask with glowing green lenses',
      torso: 'Hero-First 3/4-right Dr. Moros sleeveless brass and emerald-leather cuirass with neon-green serum vials',
      arms: 'Hero-First 3/4-right Dr. Moros notched surgical bone-saw cleaver and pressurized green serum injector cannon',
      legs: 'Hero-First 3/4-right Dr. Moros upright emerald surgical coat-tails and brass-greaved boots',
    },
  },

  // 10. Alchemie-Bomber Pippo (Biohack #2)
  {
    archetypeId: 'aetzgiftmutant',
    raceSlug: 'biohacked',
    archetypeName: 'Alchemie-Bomber Pippo',
    namePrefix: 'Trankbomber',
    nameNoun: 'Pippo',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: {
      hp: 472,
      atk: 67,
      def: 48,
      spd: 28,
      critRate: 16,
      headPower: 43,
      armsPower: 52,
    },
    partNames: {
      head: 'Laborbrillen-Amphibienhaupt',
      torso: 'Kupferharnisch & Neon-Trankbandelier',
      arms: 'Elixierkolben-Streitkolben & Phiolenbuckler',
      legs: 'Zweibeinige Kupfer-Amphibienschienen',
    },
    skillHead: 'Verschmitztes Bombenvisier',
    headSummary: 'Ätzender Alchemiedunst schwächt Rüstung und vergiftet',
    headExtra: { dotDamage: 22, dotTurns: 2, defBreakTurns: 1 },
    passiveTorso: 'Knallbuntes Reagenzbandelier',
    passiveSummary: 'Heilt jede Runde aus den leuchtenden Limetten- und Magenta-Phiolen',
    passiveType: 'mutagen_surge',
    passiveValue: 34,
    skillArms: 'Ätzkolben-Volltreffer',
    armsSummary: 'Schmettert glühendes Brauelixier über die gesamte Gegnerlinie',
    armsExtra: { aoe: true, dotDamage: 20, dotTurns: 2 },
    traitLegs: 'Aufrechter Bombersprung',
    materialIdentity:
      'tall upright adult 1:7.8 grimdark-inked bipedal Amphibian Toad-Warrior Alchemical Bomber Pippo with roguish grin, brass goggles, copper chestplate with glowing neon-lime and magenta potion bandolier, flask-core mace, and potion-vial copper buckler (0 quadruped saddle-toad)',
    visuals: {
      head: 'Hero-First 3/4-right Alchemy-Bomber Pippo grinning spotted green amphibian head with brass goggles',
      torso: 'Hero-First 3/4-right Alchemy-Bomber Pippo sleeveless copper breastplate with glowing lime and magenta flasks',
      arms: 'Hero-First 3/4-right Alchemy-Bomber Pippo glowing green flask-core war-mace and potion-strapped buckler',
      legs: 'Hero-First 3/4-right Alchemy-Bomber Pippo tall upright spotted amphibian legs with copper shin-greaves',
    },
  },

  // 11. Klingenfürst Malphas (Biohack #3)
  {
    archetypeId: 'knochenklingensubjekt',
    raceSlug: 'biohacked',
    archetypeName: 'Klingenfürst Malphas',
    namePrefix: 'Knochenklingen',
    nameNoun: 'Malphas',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: {
      hp: 434,
      atk: 74,
      def: 40,
      spd: 39,
      critRate: 25,
      headPower: 46,
      armsPower: 55,
    },
    partNames: {
      head: 'Dornenschädel-Vivisektionshelm',
      torso: 'Knochenrippen & Violettserum-Kürass',
      arms: 'Violettader-Knochengroßklinge & Klauenschild',
      legs: 'Zweibeinige Knochenrippen-Kriegsschienen',
    },
    skillHead: 'Todesblick der Violettadern',
    headSummary: 'Markiert anatomische Schwachstellen für verheerende Schnitte',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Verwachsener Rippenpanzer',
    passiveSummary: 'Pumpt Violettserum durch das Knochenexoskelett und kontert Angriffe',
    passiveType: 'thorn_venom',
    passiveValue: 27,
    skillArms: 'Vivisektions-Großklingenhieb',
    armsSummary: 'Brutaler Rundumhieb der verschmolzenen Knochen-Großklinge',
    armsExtra: { aoe: true },
    traitLegs: 'Aufrechter Knochensturm',
    materialIdentity:
      'menacing upright bipedal 1:7.8 grimdark-inked Biohacked Bone-Blade Vivisection Champion Malphas in grafted bone-ribcage and copper plate pumped with glowing neon-violet serum tubes, wielding a violet-veined bone greatsword and bone claw-shield (0 spider legs)',
    visuals: {
      head: 'Hero-First 3/4-right Blade-Lord Malphas spiked bone skull-visor helm with glowing neon-violet eyes',
      torso: 'Hero-First 3/4-right Blade-Lord Malphas sleeveless bone-ribcage and copper cuirass with violet serum tubes',
      arms: 'Hero-First 3/4-right Blade-Lord Malphas colossal violet-veined bone greatsword and spiked bone claw-shield',
      legs: 'Hero-First 3/4-right Blade-Lord Malphas upright bipedal bone-ribbed and copper armored greaves',
    },
  },

  // 12. Archont Volt-IX (Biohack #4)
  {
    archetypeId: 'elektrohirnexperiment',
    raceSlug: 'biohacked',
    archetypeName: 'Archont Volt-IX',
    namePrefix: 'Lichtbogen',
    nameNoun: 'Volt-IX',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: {
      hp: 428,
      atk: 73,
      def: 41,
      spd: 37,
      critRate: 22,
      headPower: 48,
      armsPower: 53,
    },
    partNames: {
      head: 'Panzerglas-Gehirnkuppel & Lupenokular',
      torso: 'Kupferspulen-Hochspannungskürass',
      arms: 'Tesla-Stimmgabellanze & Kondensatorschild',
      legs: 'Isolierte Kupfer-Laborstiefel',
    },
    skillHead: 'Geniale Hochspannungs-Entladung',
    headSummary: 'Überlädt feindliche Nervenbahnen aus der leuchtenden Gehirnkuppel',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Galvanischer Röhrenkreislauf',
    passiveSummary: 'Hüllt den Archonten in ein knisterndes Cyan-Lichtbogenfeld',
    passiveType: 'steam_shield',
    passiveValue: 54,
    skillArms: 'Resonanzblitz der Teslagabel',
    armsSummary: 'Entlädt grelle Cyan-Violett-Lichtbögen über das gesamte Gegnerteam',
    armsExtra: { aoe: true, speedBoostTurns: 1 },
    traitLegs: 'Geerdeter Hochspannungsschritt',
    materialIdentity:
      'tall upright adult 1:7.8 grimdark-inked eccentric mad-genius Biopunk Electro-Archon Volt-IX with wide grin, brass loupe lens, glowing cyan-violet armorglass brain-dome helmet, copper Tesla cuirass, crackling tuning-fork lightning lance, and copper capacitor wheel-shield',
    visuals: {
      head: 'Hero-First 3/4-right Archon Volt-IX grinning mad-genius head with glowing cyan-violet glass brain-dome',
      torso: 'Hero-First 3/4-right Archon Volt-IX sleeveless copper-brass Tesla cuirass with glowing cyan vacuum tubes',
      arms: 'Hero-First 3/4-right Archon Volt-IX crackling Tesla arc-lightning tuning-fork rod and copper capacitor shield',
      legs: 'Hero-First 3/4-right Archon Volt-IX tall upright emerald lab-trousers and insulated copper greaves',
    },
  },

  // 13. Henker Vexor (Biohack #5)
  {
    archetypeId: 'saeurebluthybride',
    raceSlug: 'biohacked',
    archetypeName: 'Henker Vexor',
    namePrefix: 'Säureblut',
    nameNoun: 'Vexor',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: {
      hp: 444,
      atk: 70,
      def: 43,
      spd: 35,
      critRate: 20,
      headPower: 45,
      armsPower: 53,
    },
    partNames: {
      head: 'Kapuzen-Gasmasken-Henkerhaupt',
      torso: 'Ätzschlauch-Kupferrichtkürass',
      arms: 'Säurekern-Dornenkolben & Phiolenturmschild',
      legs: 'Verätzte Kupfer-Henkerschienen',
    },
    skillHead: 'Toxischer Filterblick',
    headSummary: 'Ätzdämpfe zersetzen Deckung und speisen den eigenen Serumkreislauf',
    headExtra: { selfHeal: 32 },
    passiveTorso: 'Unter Druck stehendes Säureblut',
    passiveSummary: 'Absorbiert Vitalessenz über die leuchtenden Grün-Bernstein-Schläuche',
    passiveType: 'soul_leech',
    passiveValue: 27,
    skillArms: 'Säurekern-Zerschmetterer',
    armsSummary: 'Durchbricht Schilde mit unter Druck stehendem Neonsäure-Streitkolben',
    armsExtra: { dotDamage: 23, dotTurns: 2, selfHeal: 22 },
    traitLegs: 'Schwerer Richtgang',
    materialIdentity:
      'intimidating upright bipedal 1:7.8 grimdark-inked Acid-Blood Executioner Vexor with hooded brass respirator mask, acid-etched copper plate laced with glowing neon-green and amber serum hoses, spiked neon-acid core war-mace, and green-vial riot tower shield',
    visuals: {
      head: 'Hero-First 3/4-right Executioner Vexor hooded brass respirator mask with glowing toxic-green lenses',
      torso: 'Hero-First 3/4-right Executioner Vexor sleeveless copper cuirass laced with glowing neon-green serum hoses',
      arms: 'Hero-First 3/4-right Executioner Vexor spiked glowing neon-green acid-core war-mace and vial tower shield',
      legs: 'Hero-First 3/4-right Executioner Vexor upright copper-greaved executioner legs with green/amber belt vials',
    },
  },

  // 14. Juggernaut Goliath-IX (Biohack #6)
  {
    archetypeId: 'fleischamalgam',
    raceSlug: 'biohacked',
    archetypeName: 'Juggernaut Goliath-IX',
    namePrefix: 'Alchemiekessel',
    nameNoun: 'Goliath-IX',
    race: RaceId.Biohacked,
    baseStars: 4,
    stats: {
      hp: 482,
      atk: 71,
      def: 47,
      spd: 27,
      critRate: 17,
      headPower: 44,
      armsPower: 55,
    },
    partNames: {
      head: 'Vernieteter Kupferofen-Großhelm',
      torso: 'Bernsteinreaktor-Kesselkürass',
      arms: 'Dampf-Spaltbeil & Manometer-Turmschild',
      legs: 'Vernietete Kupferkessel-Stampfer',
    },
    skillHead: 'Glühendes Ofenvisier',
    headSummary: 'Überdruckstoß aus dem Kesselhelm bricht gegnerische Rüstung',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Brodelnder Elixierreaktor',
    passiveSummary: 'Pumpt Bernstein- und Smaragd-Elixier durch den vernieteten Koloss',
    passiveType: 'mutagen_surge',
    passiveValue: 35,
    skillArms: 'Dampfspalter-Rundumschlag',
    armsSummary: 'Zermalmender Hieb des kolossalen Kupfer-Alchemiespaltbeils',
    armsExtra: { aoe: true, selfShield: 30 },
    traitLegs: 'Eiserner Kesselstand',
    materialIdentity:
      'colossal heroic upright bipedal 1:7.8 grimdark-inked Brass-Alchemy Juggernaut Goliath-IX in riveted copper boiler-plate armor with glowing amber-emerald chest reactor window, furnace great-helm, colossal copper cleaver-maul, and pressure-gauge tower shield',
    visuals: {
      head: 'Hero-First 3/4-right Juggernaut Goliath-IX riveted copper furnace great-helm with glowing amber visor',
      torso: 'Hero-First 3/4-right Juggernaut Goliath-IX copper boiler-plate cuirass with glowing amber-emerald reactor',
      arms: 'Hero-First 3/4-right Juggernaut Goliath-IX colossal copper-steel cleaver-maul and pressure-gauge tower shield',
      legs: 'Hero-First 3/4-right Juggernaut Goliath-IX upright bipedal heavy riveted copper siege greaves',
    },
  },

  // 15. Alchemistin Lyra-VII (Biohack #7)
  {
    archetypeId: 'vielaugenhomunkulus',
    raceSlug: 'biohacked',
    archetypeName: 'Alchemistin Lyra-VII',
    namePrefix: 'Homunkulus',
    nameNoun: 'Lyra-VII',
    race: RaceId.Biohacked,
    baseStars: 5,
    stats: {
      hp: 448,
      atk: 70,
      def: 44,
      spd: 34,
      critRate: 23,
      headPower: 47,
      armsPower: 52,
    },
    partNames: {
      head: 'Smaragdokular-Astrolabiumkrone',
      torso: 'Smaragdleder & Violettphiolen-Korsett',
      arms: 'Smaragdprisma-Lanze & Homunkulus-Sphäre',
      legs: 'Schwebender Elixierschlauch-Alchemierock',
    },
    skillHead: 'Kühler Okularfokus',
    headSummary: 'Smaragdlinsen der Kupferkrone analysieren jede Schwachstelle',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Arkanes Elixierkorsett',
    passiveSummary: '+26 % präzise Gegenangriffs-Reaktion durch Homunkulus-Resonanz',
    passiveType: 'counter_haste',
    passiveValue: 26,
    skillArms: 'Prismalanzen-Extraktion',
    armsSummary: 'Bricht Smaragdenergie durch das Prisma über die gesamte Feindreihe',
    armsExtra: { aoe: true, dotDamage: 19, dotTurns: 2 },
    traitLegs: 'Schwerelose Elixierlevitation',
    materialIdentity:
      'cool hauntingly-elegant 1:7.8 grimdark-inked Arcane Bio-Alchemist Lyra-VII with pale gothic-noble face, copper emerald-ocular astrolabe halo crown, dark emerald-leather corset with violet vials, emerald prism lance, homunculus glass orb, and frontally symmetric hovering emerald-violet serum-ribbon skirt',
    visuals: {
      head: 'Hero-First 3/4-right Alchemist Lyra-VII pale noble face with copper emerald-ocular astrolabe crown',
      torso: 'Hero-First 3/4-right Alchemist Lyra-VII sleeveless dark emerald leather and copper corset with violet vials',
      arms: 'Hero-First 3/4-right Alchemist Lyra-VII emerald prism lance and brass-framed homunculus glass orb arms',
      legs: 'Hero-First 3/4-right Alchemist Lyra-VII frontally symmetric hovering emerald-violet robe and serum-tube skirt',
    },
  },

  // 16. Resonanzfürst Zerberus (Biohack #8)
  {
    archetypeId: 'stimmberserker',
    raceSlug: 'biohacked',
    archetypeName: 'Resonanzfürst Zerberus',
    namePrefix: 'Schallorgel',
    nameNoun: 'Zerberus',
    race: RaceId.Biohacked,
    baseStars: 4,
    stats: {
      hp: 454,
      atk: 75,
      def: 40,
      spd: 39,
      critRate: 25,
      headPower: 46,
      armsPower: 56,
    },
    partNames: {
      head: 'Messing-Reißwolfhelm',
      torso: 'Kupferorgel-Schallkragen & Violettseren',
      arms: 'Kolben-Schallfaust & Schockwellenschild',
      legs: 'Vernietete Resonanz-Kriegsschienen',
    },
    skillHead: 'Dröhnender Schallbiss',
    headSummary: 'Schalldruckwelle aus den Kupferhörnern zerreißt feindliche Deckung',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Überladene Violett-Resonanz',
    passiveSummary: '+30 % gnadenloser Exekutions-Schaden durch akustische Überladung',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Kolbenfaust-Schallbeben',
    armsSummary: 'Zerschmetternder Doppelschlag der violett gespeisten Kolben-Panzerfäuste',
    armsExtra: { aoe: true, dotDamage: 20, dotTurns: 2 },
    traitLegs: 'Schwerer Resonanzmarsch',
    materialIdentity:
      'imposing upright bipedal 1:7.8 grimdark-inked Sonic-Resonance Berserker Warlord Zerberus with brass hound-muzzle helm, massive copper organ-horn acoustic collar, glowing neon-violet serum canisters, and piston-driven copper siege power-gauntlet',
    visuals: {
      head: 'Hero-First 3/4-right Resonance-Lord Zerberus brass hound-muzzle war-helm with glowing violet eyes',
      torso: 'Hero-First 3/4-right Resonance-Lord Zerberus copper cuirass with acoustic organ-horn collar and violet vials',
      arms: 'Hero-First 3/4-right Resonance-Lord Zerberus piston-driven violet-serum siege power-gauntlet and shockwave buckler',
      legs: 'Hero-First 3/4-right Resonance-Lord Zerberus upright bipedal copper-and-slate armored siege legs',
    },
  },

  // ==========================================================================
  // VORHUT-HELDEN DER WEITEREN FRAKTIONEN (RIG-V7 HIDPI WEBP UPGRADED)
  // ==========================================================================

  // ==========================================================================
  // FRAKTION 3/10 KOMPLETT: AQUATISCH (8/8 HERO-FIRST HELDEN)
  // ==========================================================================

  // 17. Käpt'n Barnaby (Aquatisch #1)
  {
    archetypeId: 'tiefseeanglerfisch',
    raceSlug: 'aquatisch',
    archetypeName: "Käpt'n Barnaby",
    namePrefix: 'Tiefseekorsar',
    nameNoun: 'Barnaby',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: {
      hp: 462,
      atk: 67,
      def: 46,
      spd: 29,
      critRate: 17,
      headPower: 43,
      armsPower: 52,
    },
    partNames: {
      head: 'Köderlicht-Dreispitzhaupt',
      torso: 'Seepocken-Kapitänsmantel',
      arms: 'Harpunen-Büchse & Tiefseelaterne',
      legs: 'Salzverkrustete Korsarenstiefel',
    },
    skillHead: 'Locklicht des Mahlstroms',
    headSummary: 'Blendet Beute mit Tiefsee-Köderlicht und schwächt Abwehr',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Gezeitenpanzer des Korsaren',
    passiveSummary: 'Erzeugt bei Kampfbeginn einen salzverkrusteten Gezeitenschild',
    passiveType: 'steam_shield',
    passiveValue: 54,
    skillArms: 'Ankerharpunen-Breitseite',
    armsSummary: 'Durchbohrt das Ziel mit schwerer Korsaren-Harpunenbüchse',
    armsExtra: { selfHeal: 26 },
    traitLegs: 'Standfester Seebärenschritt',
    materialIdentity:
      'upright bipedal grimdark-inked abyssal anglerfish corsair captain Barnaby with barnacle tricorn hat, glowing bioluminescent lure, coral epaulettes, anchor-buckle naval coat, harpoon rifle, and his signature deep-sea cage lantern',
    visuals: {
      head: "Hero-First 3/4-right Captain Barnaby anglerfish tricorn corsair head with glowing lure",
      torso: "Hero-First 3/4-right Captain Barnaby barnacle-encrusted naval coat cuirass",
      arms: "Hero-First 3/4-right Captain Barnaby harpoon rifle and abyssal cage-lantern arms",
      legs: "Hero-First 3/4-right Captain Barnaby upright bipedal corsair coat-tails and sea-boots",
    },
  },

  // 18. Tiefsee-Fürst Muraenor (Aquatisch #2)
  {
    archetypeId: 'muraene',
    raceSlug: 'aquatisch',
    archetypeName: 'Tiefsee-Fürst Muraenor',
    namePrefix: 'Muränenfürst',
    nameNoun: 'Muraenor',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: {
      hp: 446,
      atk: 71,
      def: 43,
      spd: 37,
      critRate: 21,
      headPower: 46,
      armsPower: 53,
    },
    partNames: {
      head: 'Eisenkiefer-Muränenhaupt',
      torso: 'Ketten-Schuppenkürass',
      arms: 'Knochenglefe & Haikiefer-Schild',
      legs: 'Gepanzerter Muränen-Nagaleib',
    },
    skillHead: 'Raubstoß aus der Felsspalte',
    headSummary: 'Blitzschneller Muränenbiss stärkt Initiative und heilt im Blutrausch',
    headExtra: { selfHeal: 28, speedBoostTurns: 2 },
    passiveTorso: 'Vernietete Tiefseeschuppen',
    passiveSummary: 'Hüllt den Träger in einen zähen Abgrund-Schuppenpanzer',
    passiveType: 'radiant_ward',
    passiveValue: 55,
    skillArms: 'Knochenglefen-Mahlstrom',
    armsSummary: 'Reißt die gesamte Gegnerlinie mit gezackter Tiefseeglefe auf',
    armsExtra: { aoe: true, selfShield: 30 },
    traitLegs: 'Zentrierte Tiefseewindung',
    materialIdentity:
      'menacing grimdark-inked deep-sea moray-eel warlord Muraenor with riveted bronze snout-helm, chained bronze scale cuirass, serrated bone war-glaive, spiked shark-jaw shield, and centrally coiled armored moray Naga tail',
    visuals: {
      head: 'Hero-First 3/4-right Deep-Sea Lord Muraenor visored moray-eel warlord head',
      torso: 'Hero-First 3/4-right Deep-Sea Lord Muraenor chain-bound bronze scale cuirass',
      arms: 'Hero-First 3/4-right Deep-Sea Lord Muraenor serrated bone war-glaive and spiked jaw shield',
      legs: 'Hero-First 3/4-right Deep-Sea Lord Muraenor centrally coiled armored moray Naga lower body',
    },
  },

  // 19. Abyss-Kaiserin Aurelia (Aquatisch #3)
  {
    archetypeId: 'qualle',
    raceSlug: 'aquatisch',
    archetypeName: 'Abyss-Kaiserin Aurelia',
    namePrefix: 'Leuchtquallen',
    nameNoun: 'Aurelia',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: {
      hp: 432,
      atk: 72,
      def: 41,
      spd: 38,
      critRate: 22,
      headPower: 47,
      armsPower: 53,
    },
    partNames: {
      head: 'Gesprungene Porzellanmaske & Leuchtquallenkrone',
      torso: 'Abgrundchitin-Leuchtkernmieder',
      arms: 'Tiefsee-Dreizack & Blitzklaue',
      legs: 'Schwebender Dunkelquallen-Schleier',
    },
    skillHead: 'Stiller Blick der Abgrundmaske',
    headSummary: 'Biolumineszenter Impuls lähmt Rüstung und weckt Vorahnung',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Nesselnder Abgrundschleier',
    passiveSummary: 'Vergilt Angriffe mit lähmendem Tiefsee-Nesselgift',
    passiveType: 'thorn_venom',
    passiveValue: 26,
    skillArms: 'Blitzklauen-Dreizackwelle',
    armsSummary: 'Leuchtende Abgrundstöße durchfluten die gesamte Gegnerlinie',
    armsExtra: { aoe: true, dotDamage: 20, dotTurns: 2 },
    traitLegs: 'Schwerelose Tiefendrift',
    materialIdentity:
      'eerie grimdark-inked porcelain-masked Deep-Sea Jellyfish Empress Aurelia with glowing cyan bioluminescent jellyfish bell canopy, dark abyssal chitin corset, cyan-tipped abyssal trident, crackling bio-electric claw, and frontally symmetric tattered black jellyfish veil skirt',
    visuals: {
      head: 'Hero-First 3/4-right Abyss-Empress Aurelia cracked white porcelain mask beneath glowing cyan jellyfish dome',
      torso: 'Hero-First 3/4-right Abyss-Empress Aurelia dark abyssal chitin corset with glowing cyan core',
      arms: 'Hero-First 3/4-right Abyss-Empress Aurelia dark abyssal trident and crackling cyan electric claw arms',
      legs: 'Hero-First 3/4-right Abyss-Empress Aurelia frontally symmetric hovering tattered dark jellyfish veil',
    },
  },

  // 20. Riff-Schamane Lotl (Aquatisch #4)
  {
    archetypeId: 'axolotl',
    raceSlug: 'aquatisch',
    archetypeName: 'Riff-Schamane Lotl',
    namePrefix: 'Gezeitenschamane',
    nameNoun: 'Lotl',
    race: RaceId.Aquatisch,
    baseStars: 4,
    stats: {
      hp: 444,
      atk: 68,
      def: 44,
      spd: 36,
      critRate: 20,
      headPower: 43,
      armsPower: 51,
    },
    partNames: {
      head: 'Rosa Kiemenfeder-Axolotlhaupt',
      torso: 'Türkises Meeresseiden-Schamanentuch',
      arms: 'Rotkorallen-Perlenstab & Seesternwirbel',
      legs: 'Korallenreif-Amphibienläufe',
    },
    skillHead: 'Unverwüstliche Riff-Regeneration',
    headSummary: 'Wundersame Axolotl-Regeneration heilt Wunden mitten im Gefecht',
    headExtra: { selfHeal: 34, speedBoostTurns: 1 },
    passiveTorso: 'Gezeitensegen der Meeresseide',
    passiveSummary: '+25 % flinke Gezeiten- und Gegenangriffs-Initiative',
    passiveType: 'counter_haste',
    passiveValue: 25,
    skillArms: 'Perlenstab & Seesternstrudel',
    armsSummary: 'Beschwört heilende Gezeitenwirbel mit leuchtendem Rotkorallenstab',
    armsExtra: { defBreakTurns: 1, selfShield: 36 },
    traitLegs: 'Flinker Flossenschritt',
    materialIdentity:
      'tall upright adult 1:7.8 grimdark-inked unarmored Axolotl Tide-Shaman Lotl with friendly smiling pink axolotl head, vibrant coral-pink gill stalks, woven turquoise sea-silk shaman wraps, shell necklace, branching red-coral pearl staff, and swirling turquoise starfish water-vortex',
    visuals: {
      head: 'Hero-First 3/4-right Reef-Shaman Lotl friendly pink axolotl head with vibrant coral-pink gill stalks',
      torso: 'Hero-First 3/4-right Reef-Shaman Lotl sleeveless woven turquoise sea-silk shamanic wrap with shell necklace',
      arms: 'Hero-First 3/4-right Reef-Shaman Lotl branching red-coral pearl staff and swirling starfish water-vortex arms',
      legs: 'Hero-First 3/4-right Reef-Shaman Lotl tall bare spotted pink amphibian legs with coral anklets and finned tail',
    },
  },

  // 21. Panzerkoloss Morla-Kai (Aquatisch #5)
  {
    archetypeId: 'panzerschildkroete',
    raceSlug: 'aquatisch',
    archetypeName: 'Panzerkoloss Morla-Kai',
    namePrefix: 'Tiefseekoloss',
    nameNoun: 'Morla-Kai',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: {
      hp: 492,
      atk: 64,
      def: 54,
      spd: 24,
      critRate: 15,
      headPower: 43,
      armsPower: 51,
    },
    partNames: {
      head: 'Tiefseetaucher-Schildkrötenhelm',
      torso: 'Jade-Schildpatt & Manometer-Panzer',
      arms: 'Belagerungshammer & Schiffsplankenschild',
      legs: 'Vernietete Taucherbronze-Stampfer',
    },
    skillHead: 'Druckkuppel der Tiefsee',
    headSummary: 'Stärkt die eigene Verteidigung unter tonnenschwerem Tiefseedruck',
    headExtra: { selfShield: 46, selfHeal: 22 },
    passiveTorso: 'Unzerbrechliches Jade-Schildpatt',
    passiveSummary: 'Massiver Schildkröten- und Bronzepanzer fängt schwerste Treffer ab',
    passiveType: 'steam_shield',
    passiveValue: 62,
    skillArms: 'Wrackbrecher-Hammerschlag',
    armsSummary: 'Zerschmetternder Kriegshammer-Hieb hinter eisenbeschlagenem Schiffsschild',
    armsExtra: { aoe: true, defBreakTurns: 1 },
    traitLegs: 'Unverrückbarer Kolossstand',
    materialIdentity:
      'massive upright bipedal grimdark-inked deep-sea turtle colossus Morla-Kai in riveted diving-bronze armor and spiked jade carapace with caged diving helm, pressure-gauge chestplate, spiked siege warhammer, and barnacle hull-plank tower shield',
    visuals: {
      head: 'Hero-First 3/4-right Armor-Colossus Morla-Kai caged bronze diving-helm turtle head',
      torso: 'Hero-First 3/4-right Armor-Colossus Morla-Kai riveted bronze pressure-gauge cuirass with jade shell',
      arms: 'Hero-First 3/4-right Armor-Colossus Morla-Kai spiked siege warhammer and shipwreck hull-plank shield',
      legs: 'Hero-First 3/4-right Armor-Colossus Morla-Kai upright bipedal riveted diving-bronze colossus legs',
    },
  },

  // 22. Festungsritter Krustallos (Aquatisch #6)
  {
    archetypeId: 'koenigskrabbe',
    raceSlug: 'aquatisch',
    archetypeName: 'Festungsritter Krustallos',
    namePrefix: 'Karapaxritter',
    nameNoun: 'Krustallos',
    race: RaceId.Aquatisch,
    baseStars: 4,
    stats: {
      hp: 478,
      atk: 69,
      def: 51,
      spd: 26,
      critRate: 17,
      headPower: 44,
      armsPower: 53,
    },
    partNames: {
      head: 'Dornenhorn-Karapaxhelm',
      torso: 'Karmesin-Chitin-Kettenkürass',
      arms: 'Schiffsanker & Dornen-Karapaxschild',
      legs: 'Zweibeinige Königskrabben-Kriegsschienen',
    },
    skillHead: 'Blick aus der Chitinbastion',
    headSummary: 'Leuchtendes Karapaxvisier fixiert Schwachstellen und härtet den Panzer',
    headExtra: { defBreakTurns: 2, selfShield: 28 },
    passiveTorso: 'Dorniger Karapax-Wall',
    passiveSummary: 'Reflektiert Nahkampftreffer an scharfkantigem Krabbenchitin',
    passiveType: 'thorn_venom',
    passiveValue: 25,
    skillArms: 'Schiffsanker-Breitseite',
    armsSummary: 'Zermalmt Rüstungen zwischen eisernem Schiffsanker und Karapax-Turmschild',
    armsExtra: { aoe: true, selfShield: 32 },
    traitLegs: 'Aufrechter Brandungsmarsch',
    materialIdentity:
      'imposing upright bipedal grimdark-inked King-Crab Fortress Knight Krustallos in crimson-red spiked chitin plate bound in chains, wielding a heavy iron ship-anchor and barnacle-spiked carapace tower shield (0 multi-leg walker)',
    visuals: {
      head: 'Hero-First 3/4-right Fortress-Knight Krustallos horned crimson crab-chitin visor helm',
      torso: 'Hero-First 3/4-right Fortress-Knight Krustallos chain-bound crimson crab carapace cuirass',
      arms: 'Hero-First 3/4-right Fortress-Knight Krustallos iron ship-anchor and spiked carapace tower-shield arms',
      legs: 'Hero-First 3/4-right Fortress-Knight Krustallos upright bipedal crimson chitin and bronze war-legs',
    },
  },

  // 23. Kraken-Admiral Charybdor (Aquatisch #7)
  {
    archetypeId: 'riesenkrake',
    raceSlug: 'aquatisch',
    archetypeName: 'Kraken-Admiral Charybdor',
    namePrefix: 'Mahlstromadmiral',
    nameNoun: 'Charybdor',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: {
      hp: 468,
      atk: 74,
      def: 44,
      spd: 31,
      critRate: 21,
      headPower: 47,
      armsPower: 55,
    },
    partNames: {
      head: 'Korallenkronen-Krakenhaupt',
      torso: 'Ankerketten-Admiralskürass',
      arms: 'Harpunen-Hellebarde & Bullaugenschild',
      legs: 'Frontaler Riesenkraken-Tentakelmantel',
    },
    skillHead: 'Befehl aus dem Tiefseegraben',
    headSummary: 'Eiskalter Admiralsblick entzieht Lebenskraft und bricht Willen',
    headExtra: { selfHeal: 26, defBreakTurns: 2 },
    passiveTorso: 'Sog der Versunkenen Flotte',
    passiveSummary: 'Entzieht Angreifern Essenz über verfluchten Schiffswrack-Stahl',
    passiveType: 'soul_leech',
    passiveValue: 27,
    skillArms: 'Harpunenhellebarden-Sturm',
    armsSummary: 'Reißt alle Gegner mit Widerhaken-Hellebarde in den Mahlstrom',
    armsExtra: { aoe: true, dotDamage: 22, dotTurns: 2 },
    traitLegs: 'Symmetrischer Tentakelgriff',
    materialIdentity:
      'dread grimdark-inked Kraken Corsair Admiral Charybdor with barnacle gold crown, facial tentacles, anchor-chained bronze cuirass, barbed coral harpoon-halberd, chained porthole buckler, and frontally symmetric radial kraken tentacle lower body',
    visuals: {
      head: 'Hero-First 3/4-right Kraken-Admiral Charybdor coral-crowned Cthulhu-kraken admiral head',
      torso: 'Hero-First 3/4-right Kraken-Admiral Charybdor chain-bound shipwreck-bronze anchor cuirass',
      arms: 'Hero-First 3/4-right Kraken-Admiral Charybdor barbed harpoon-halberd and chained ship-shield arms',
      legs: 'Hero-First 3/4-right Kraken-Admiral Charybdor frontally symmetric radial kraken tentacles lower body',
    },
  },

  // 24. Korsarenfürst Carcharos (Aquatisch #8)
  {
    archetypeId: 'weisserhai',
    raceSlug: 'aquatisch',
    archetypeName: 'Korsarenfürst Carcharos',
    namePrefix: 'Blutflosse',
    nameNoun: 'Carcharos',
    race: RaceId.Aquatisch,
    baseStars: 5,
    stats: {
      hp: 458,
      atk: 76,
      def: 43,
      spd: 35,
      critRate: 24,
      headPower: 47,
      armsPower: 56,
    },
    partNames: {
      head: 'Vernarbtes Korsarenhai-Haupt',
      torso: 'Ketten-Enterharnisch',
      arms: 'Haizahn-Großschwert & Ketten-Enteranker',
      legs: 'Gepanzerte Haikorsaren-Stiefel',
    },
    skillHead: 'Blutrausch der Schwarzen Flotte',
    headSummary: 'Wittert verwundete Beute und entfesselt erbarmungslosen Jagdtrieb',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Geentert & Versenkt',
    passiveSummary: '+30 % vernichtender Exekutions-Schaden gegen angeschlagene Ziele',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Kielholen-Breitseite',
    armsSummary: 'Brutaler Doppelhieb aus gezacktem Haizahn-Großschwert und Enteranker',
    armsExtra: { aoe: true, dotDamage: 21, dotTurns: 2 },
    traitLegs: 'Raubhai-Sturmschritt',
    materialIdentity:
      'ferocious scarred upright bipedal grimdark-inked Great-White Shark Corsair Warlord Carcharos with skull bicorne hat, eyepatch, spiked iron-and-leather corsair harness, serrated shark-tooth greatsword, and chained grappling anchor',
    visuals: {
      head: 'Hero-First 3/4-right Corsair-Lord Carcharos scarred great-white shark head with eyepatch and bicorne',
      torso: 'Hero-First 3/4-right Corsair-Lord Carcharos chain-bound leather and iron corsair cuirass',
      arms: 'Hero-First 3/4-right Corsair-Lord Carcharos serrated shark-tooth greatsword and chained grappling anchor',
      legs: 'Hero-First 3/4-right Corsair-Lord Carcharos upright bipedal spiked corsair boots with compact shark tail',
    },
  },

  // ==========================================================================
  // FRAKTION 4/10 KOMPLETT: HIMMLISCH (8/8 TRUE HERO-FIRST GRIMDARK HELDEN)
  // ==========================================================================

  // 25. Richterin Astraea (Himmlisch #1)
  {
    archetypeId: 'alabastereinhorn',
    raceSlug: 'himmlisch',
    archetypeName: 'Richterin Astraea',
    namePrefix: 'Astralfechterin',
    nameNoun: 'Astraea',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: {
      hp: 448,
      atk: 68,
      def: 45,
      spd: 36,
      critRate: 20,
      headPower: 45,
      armsPower: 51,
    },
    partNames: {
      head: 'Einhornkrone & Eiserner Heiligenschein',
      torso: 'Königsblaue Duellanten-Brokatweste',
      arms: 'Sternenlicht-Stoßdegen & Parierdolch',
      legs: 'Königsblaue Fechterstiefel',
    },
    skillHead: 'Urteil der Sternenkrone',
    headSummary: 'Strenge Lichtstrenge läutert Verbündete und schärft die Initiative',
    headExtra: { selfHeal: 28, speedBoostTurns: 2 },
    passiveTorso: 'Gewandtheit der Astralklinge',
    passiveSummary: 'Königsblauer Duellantenmantel gewährt Lichtbarriere und Konterhaltung',
    passiveType: 'radiant_ward',
    passiveValue: 56,
    skillArms: 'Zenit-Stoßdegenausfall',
    armsSummary: 'Blitzschneller Ausfall aus Sternenlicht-Rapier und Parierdolch',
    armsExtra: { aoe: true, selfShield: 28 },
    traitLegs: 'Flinker Fechterschritt',
    materialIdentity:
      'agile upright bipedal grimdark-inked Astral Duelist Fencer Richterin Astraea in tailored royal-blue and ivory gold-embroidered duelist coat-vest and leather cavalier boots, wielding a glowing cyan starlight swept-hilt rapier and parrying dagger',
    visuals: {
      head: 'Hero-First 3/4-right Richterin Astraea scarred noble face with iron halo and unicorn horn crown',
      torso: 'Hero-First 3/4-right Richterin Astraea sleeveless royal-blue and ivory gold-embroidered duelist vest',
      arms: 'Hero-First 3/4-right Richterin Astraea glowing cyan starlight swept-hilt rapier and parrying dagger arms',
      legs: 'Hero-First 3/4-right Richterin Astraea upright duelist breeches, royal-blue coat-tails, and cavalier boots',
    },
  },

  // 26. Thronwächter Ophaniel (Himmlisch #2)
  {
    archetypeId: 'ophanimseraph',
    raceSlug: 'himmlisch',
    archetypeName: 'Thronwächter Ophaniel',
    namePrefix: 'Ophanim',
    nameNoun: 'Ophaniel',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: {
      hp: 454,
      atk: 72,
      def: 46,
      spd: 37,
      critRate: 21,
      headPower: 47,
      armsPower: 54,
    },
    partNames: {
      head: 'Rußige Ophanim-Astrolabiumringe',
      torso: 'Bußketten-Seraphkürass',
      arms: 'Astrolabium-Kriegsglefe & Heiligenscheinschild',
      legs: 'Schwebender Kathedral-Reliquiarrock',
    },
    skillHead: 'Eiskalter Sphärenblick',
    headSummary: 'Sternenaugen der Bronzeringe durchdringen jede Deckung',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Heiliges Reliquiar-Schildfeld',
    passiveSummary: 'Konzentrische Ophanim-Ringe dämpfen eingehenden Schaden hart ab',
    passiveType: 'radiant_ward',
    passiveValue: 58,
    skillArms: 'Astrolabium-Läuterungshieb',
    armsSummary: 'Weitreichender Kriegsglefen-Schnitt mit dornigem Heiligenscheinschild',
    armsExtra: { aoe: true, selfHeal: 22 },
    traitLegs: 'Schwerelose Reliquiar-Wacht',
    materialIdentity:
      'faceless grimdark Ophanim seraph inquisitor with tarnished dark-gold astrolabe rings, cracked alabaster chain-bound cuirass, astrolabe war-glaive, spiked iron halo shield, and frontally symmetric hovering cathedral reliquary throne-skirt',
    visuals: {
      head: 'Hero-First 3/4-right Throne-Warden Ophaniel tarnished Ophanim rings and spiked halo head',
      torso: 'Hero-First 3/4-right Throne-Warden Ophaniel cracked alabaster chain-bound seraph cuirass',
      arms: 'Hero-First 3/4-right Throne-Warden Ophaniel astrolabe war-glaive and spiked iron shield arms',
      legs: 'Hero-First 3/4-right Throne-Warden Ophaniel frontally symmetric hovering reliquary throne-skirt',
    },
  },

  // 27. Bollwerk-Kantor Campaniel (Himmlisch #3)
  {
    archetypeId: 'glockenwaechter',
    raceSlug: 'himmlisch',
    archetypeName: 'Bollwerk-Kantor Campaniel',
    namePrefix: 'Bußglocken',
    nameNoun: 'Campaniel',
    race: RaceId.Himmlisch,
    baseStars: 4,
    stats: {
      hp: 484,
      atk: 66,
      def: 53,
      spd: 26,
      critRate: 16,
      headPower: 44,
      armsPower: 52,
    },
    partNames: {
      head: 'Romanischer Bußglocken-Großhelm',
      torso: 'Orgelpfeifen-Bollwerkkürass',
      arms: 'Glockenklöppel-Kriegshammer & Turmschild',
      legs: 'Vernietete Kathedral-Säulenbeine',
    },
    skillHead: 'Dröhnendes Bußgeläut',
    headSummary: 'Schwere Schallwucht erschüttert Gegner und härtet das Bollwerk',
    headExtra: { defBreakTurns: 1, selfShield: 42 },
    passiveTorso: 'Eiserner Kathedralwall',
    passiveSummary: 'Rußgeschwärzte Stein- und Bronzeplatten fangen schwerste Schläge ab',
    passiveType: 'radiant_ward',
    passiveValue: 57,
    skillArms: 'Zwölfuhr-Belagerungsschlag',
    armsSummary: 'Zerschmetternder Kriegshammer-Hieb hinter monumentalem Turmschild',
    armsExtra: { aoe: true, selfShield: 32 },
    traitLegs: 'Unerschütterlicher Bollwerkschritt',
    materialIdentity:
      'colossal upright bipedal grimdark Penance-Bell Bulwark Champion with cracked bronze bell great-helm, soot-blackened organ-pipe cathedral cuirass, bell-clapper siege warhammer, and gothic stone-and-iron tower shield',
    visuals: {
      head: 'Hero-First 3/4-right Bulwark-Cantor Campaniel cracked bronze penance-bell great-helm',
      torso: 'Hero-First 3/4-right Bulwark-Cantor Campaniel soot-blackened organ-pipe cathedral cuirass',
      arms: 'Hero-First 3/4-right Bulwark-Cantor Campaniel bell-clapper warhammer and gothic tower-shield arms',
      legs: 'Hero-First 3/4-right Bulwark-Cantor Campaniel upright bipedal bronze-plated siege legs',
    },
  },

  // 28. Sternenjäger Aurelion (Himmlisch #4)
  {
    archetypeId: 'lichthirsch',
    raceSlug: 'himmlisch',
    archetypeName: 'Sternenjäger Aurelion',
    namePrefix: 'Sternenjäger',
    nameNoun: 'Aurelion',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: {
      hp: 460,
      atk: 69,
      def: 46,
      spd: 39,
      critRate: 20,
      headPower: 45,
      armsPower: 52,
    },
    partNames: {
      head: 'Smaragdgeweih-Waldläuferhaupt',
      torso: 'Smaragdtuch-Köchertunika',
      arms: 'Himmlischer Smaragd-Langbogen & Sternenpfeil',
      legs: 'Smaragd-Fährtenleser-Hufstiefel',
    },
    skillHead: 'Fährtenblick der Sternengeweihe',
    headSummary: 'Scharfer Jägerblick stärkt Initiative und heilt Verbündete',
    headExtra: { selfHeal: 32, speedBoostTurns: 2 },
    passiveTorso: 'Segen des Sanktum-Hains',
    passiveSummary: 'Umhüllt den Sternenjäger mit einer leichten Smaragdlicht-Barriere',
    passiveType: 'radiant_ward',
    passiveValue: 56,
    skillArms: 'Sternenpfeil-Salve',
    armsSummary: 'Durchbohrender Langbogenschuss aus reinem Smaragd-Sternenlicht',
    armsExtra: { aoe: true, selfHeal: 24 },
    traitLegs: 'Lautloser Hufpirschgang',
    materialIdentity:
      'charismatic upright bipedal grimdark-inked Stag-Antlered Celestial Star-Archer Aurelion with bronze-emerald antlers, emerald-green and ivory cloth huntsman tunic with quiver, curved golden-emerald longbow, and glowing emerald starlight arrow',
    visuals: {
      head: 'Hero-First 3/4-right Star-Hunter Aurelion rugged ranger head with bronze-emerald antlers and star charms',
      torso: 'Hero-First 3/4-right Star-Hunter Aurelion sleeveless emerald-green and ivory cloth tunic with arrow quiver',
      arms: 'Hero-First 3/4-right Star-Hunter Aurelion curved golden-emerald longbow and glowing starlight arrow arms',
      legs: 'Hero-First 3/4-right Star-Hunter Aurelion upright emerald tunic tails and leather cloven-hoof tracker boots',
    },
  },

  // 29. Archivar Noctuin (Himmlisch #5)
  {
    archetypeId: 'porzellaneule',
    raceSlug: 'himmlisch',
    archetypeName: 'Archivar Noctuin',
    namePrefix: 'Kathedralgelehrter',
    nameNoun: 'Noctuin',
    race: RaceId.Himmlisch,
    baseStars: 4,
    stats: {
      hp: 436,
      atk: 70,
      def: 43,
      spd: 38,
      critRate: 23,
      headPower: 46,
      armsPower: 52,
    },
    partNames: {
      head: 'Monokel-Schleiereulenhaupt',
      torso: 'Königsblaue Schriftrollen-Gelehrtenrobe',
      arms: 'Ketten-Sternenkodex & Astrolabium-Stab',
      legs: 'Bandagierte Gelehrten-Eulenklauen',
    },
    skillHead: 'Blick des Messingmonokels',
    headSummary: 'Weiser Eulenblick entlarvt Schwachstellen und legt Rüstungsbrüche offen',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Schriftrollen des Sanktums',
    passiveSummary: '+27 % präzise Konter-Initiative aus dem Kathedralarchiv',
    passiveType: 'counter_haste',
    passiveValue: 27,
    skillArms: 'Sternenstab & Kettenkodex',
    armsSummary: 'Astrolabium-Sternenstoß unter versiegeltem Kodex-Spruch',
    armsExtra: { aoe: true, selfShield: 28 },
    traitLegs: 'Wachsamer Gelehrtenschritt',
    materialIdentity:
      'tall upright adult 1:7.8 grimdark-inked Robed Barn-Owl Cathedral Scholar Noctuin with brass monocle, quilted royal-blue and gold velvet scholar robes, scroll-tube bandolier, iron-chained compass-star codex, and cyan star astrolabe staff',
    visuals: {
      head: 'Hero-First 3/4-right Archivar Noctuin wise feathered barn-owl head with brass monocle',
      torso: 'Hero-First 3/4-right Archivar Noctuin sleeveless quilted royal-blue scholar vestment with scroll-tubes',
      arms: 'Hero-First 3/4-right Archivar Noctuin robed arms holding chained star codex and cyan astrolabe staff',
      legs: 'Hero-First 3/4-right Archivar Noctuin royal-blue scholar robe tails and cloth-wrapped owl talons',
    },
  },

  // 30. Richterkoloss Praetor-Lux (Himmlisch #6)
  {
    archetypeId: 'marmorkoloss',
    raceSlug: 'himmlisch',
    archetypeName: 'Richterkoloss Praetor-Lux',
    namePrefix: 'Marmorrichter',
    nameNoun: 'Praetor-Lux',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: {
      hp: 482,
      atk: 73,
      def: 50,
      spd: 28,
      critRate: 19,
      headPower: 46,
      armsPower: 55,
    },
    partNames: {
      head: 'Eisenblinde Justitia-Marmormaske',
      torso: 'Bußketten-Marmorrichterkürass',
      arms: 'Zweihand-Richtschwert & Rosetten-Schildtafel',
      legs: 'Löwenknie-Marmorkoloss-Beine',
    },
    skillHead: 'Blindes Kathedralurteil',
    headSummary: 'Erbarmungsloser Richtspruch zerschmettert feindliche Rüstung',
    headExtra: { defBreakTurns: 2, selfShield: 34 },
    passiveTorso: 'Kintsugi-Marmorstandbild',
    passiveSummary: 'Rissiger Carrara-Marmor gewährt massiven Schutzwall zu Kampfbeginn',
    passiveType: 'radiant_ward',
    passiveValue: 60,
    skillArms: 'Richtschwert & Kathedralrosette',
    armsSummary: 'Kolossaler Zweihand-Richtschwerthieb hinter goldgefasster Rosetten-Steintafel',
    armsExtra: { aoe: true },
    traitLegs: 'Monumentaler Richterschritt',
    materialIdentity:
      'monumental upright bipedal grimdark-inked Carrara-marble judge colossus with riveted iron blindfold, kintsugi antique-gold chain-bound cuirass, notched two-handed executioner greatsword, and royal-blue gold-filigree gothic rose-window stone shield',
    visuals: {
      head: 'Hero-First 3/4-right Judge-Colossus Praetor-Lux iron-blindfolded cracked marble statue head with golden laurel',
      torso: 'Hero-First 3/4-right Judge-Colossus Praetor-Lux chain-bound kintsugi marble muscle cuirass',
      arms: 'Hero-First 3/4-right Judge-Colossus Praetor-Lux executioner greatsword and rose-window filigree stone shield',
      legs: 'Hero-First 3/4-right Judge-Colossus Praetor-Lux upright bipedal lion-knee marble legs with royal-blue tabard',
    },
  },

  // 31. Flammen-Orakel Solaria (Himmlisch #7)
  {
    archetypeId: 'sonnenphoenix',
    raceSlug: 'himmlisch',
    archetypeName: 'Flammen-Orakel Solaria',
    namePrefix: 'Flammenorakel',
    nameNoun: 'Solaria',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: {
      hp: 446,
      atk: 75,
      def: 43,
      spd: 39,
      critRate: 24,
      headPower: 47,
      armsPower: 55,
    },
    partNames: {
      head: 'Phönixdiadem-Prophetinnenhaupt',
      torso: 'Karmesinseiden-Federkragengewand',
      arms: 'Sonnenphönix-Szepter & Lebendige Phönixflamme',
      legs: 'Versengter Liturgischer Seidenrock',
    },
    skillHead: 'Prophezeiung der Ascheglut',
    headSummary: 'Brennender Orakelblick heilt Kampfwunden und peitscht Tempo hoch',
    headExtra: { selfHeal: 28, speedBoostTurns: 2 },
    passiveTorso: 'Geweihter Phönixfeder-Mantel',
    passiveSummary: '+29 % lodernde Exekutions-Wucht gegen gezeichnete Feinde',
    passiveType: 'ember_exec',
    passiveValue: 29,
    skillArms: 'Entfesselter Feuerphönix',
    armsSummary: 'Beschwört einen lodernden Flammenphönix über die gesamte Gegnerlinie',
    armsExtra: { aoe: true, dotDamage: 23, dotTurns: 2 },
    traitLegs: 'Schreitende Feuerliturgie',
    materialIdentity:
      'stern ash-marked upright grimdark-inked Robed Cathedral Solar-Flame Prophetess Solaria in draped crimson-and-ivory sacred silk vestments with phoenix-feather mantle, golden solar-phoenix ritual scepter, and blazing summoned fire-phoenix',
    visuals: {
      head: 'Hero-First 3/4-right Flame-Oracle Solaria hooded stern prophetess head with golden phoenix diadem',
      torso: 'Hero-First 3/4-right Flame-Oracle Solaria sleeveless crimson-and-ivory silk vestment with phoenix-feather collar',
      arms: 'Hero-First 3/4-right Flame-Oracle Solaria golden phoenix scepter-staff and roaring summoned fire-phoenix arms',
      legs: 'Hero-First 3/4-right Flame-Oracle Solaria layered crimson-and-ivory liturgical silk robe skirt and sandals',
    },
  },

  // 32. Großinquisitor Eklipsion (Himmlisch #8)
  {
    archetypeId: 'erzengelmonarch',
    raceSlug: 'himmlisch',
    archetypeName: 'Großinquisitor Eklipsion',
    namePrefix: 'Eklipsen',
    nameNoun: 'Eklipsion',
    race: RaceId.Himmlisch,
    baseStars: 5,
    stats: {
      hp: 464,
      atk: 74,
      def: 47,
      spd: 34,
      critRate: 22,
      headPower: 47,
      armsPower: 55,
    },
    partNames: {
      head: 'Eiserner Heiligenschein & Eklipsenmaske',
      torso: 'Reinheitssiegel-Inquisitionskürass',
      arms: 'Inquisitions-Richtaxt & Ketten-Grimoire',
      legs: 'Dornenbewehrte Inquisitoren-Kriegsbeine',
    },
    skillHead: 'Bannspruch der Schwarzen Sonne',
    headSummary: 'Kalte Lichtspalte der Eklipsenmaske zerbricht gegnerische Deckung',
    headExtra: { defBreakTurns: 2, dotDamage: 20, dotTurns: 2 },
    passiveTorso: 'Reinheitsgesetz der Kathedrale',
    passiveSummary: 'Verbindet eiserne Lichtbarriere mit gnadenloser Vergeltung',
    passiveType: 'radiant_ward',
    passiveValue: 58,
    skillArms: 'Exekutionsaxt & Ketzerdekret',
    armsSummary: 'Zweihändiger Richtaxt-Spalthieb samt offenem Ketten-Grimoire',
    armsExtra: { aoe: true, selfShield: 30 },
    traitLegs: 'Eiserner Inquisitionsmarsch',
    materialIdentity:
      'menacing upright bipedal grimdark Grand Inquisitor with spiked iron eclipse halo, faceless cross-slit porcelain mask, blackened-iron and alabaster purity-seal cuirass, executioner poleaxe, open chained heresy grimoire, and spiked iron war-legs',
    visuals: {
      head: 'Hero-First 3/4-right Grand Inquisitor Eklipsion spiked iron halo and cross-slit eclipse mask',
      torso: 'Hero-First 3/4-right Grand Inquisitor Eklipsion blackened-iron and alabaster purity-seal cuirass',
      arms: 'Hero-First 3/4-right Grand Inquisitor Eklipsion executioner poleaxe and open chained grimoire arms',
      legs: 'Hero-First 3/4-right Grand Inquisitor Eklipsion upright bipedal obsidian-and-alabaster war-legs',
    },
  },

  // ==========================================================================
  // VERBLEIBENDE FRAKTIONS-VORHUTEN (JE 1 AKTIVER HERO-FIRST HELD)
  // ==========================================================================

  // 33. Marquis Malakor (Dämonisch #1)
  {
    archetypeId: 'scharlachmarquis',
    raceSlug: 'daemonisch',
    archetypeName: 'Marquis Malakor',
    namePrefix: 'Scharlach',
    nameNoun: 'Malakor',
    race: RaceId.Daemonisch,
    baseStars: 5,
    stats: {
      hp: 442,
      atk: 74,
      def: 41,
      spd: 38,
      critRate: 25,
      headPower: 47,
      armsPower: 55,
    },
    partNames: {
      head: 'Obsidianhorn-Goldmaskenhaupt',
      torso: 'Karmesinsamt-Blutpaktmantel',
      arms: 'Dornen-Blutrosendegen & Höllenblut-Kelchsiegel',
      legs: 'Barocke Obsidian-Kavalierstiefel',
    },
    skillHead: 'Blutpakt-Dekret',
    headSummary: 'Verflucht das Ziel mit brennendem Höllenhof-Vertragssiegel',
    headExtra: { dotDamage: 24, dotTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Höllenhof-Etikette',
    passiveSummary: '+29 % Exekutions-Wucht gegen verwundete Widersacher',
    passiveType: 'ember_exec',
    passiveValue: 29,
    skillArms: 'Scharlachfinale-Degensturm',
    armsSummary: 'Blitzschnelle Blutrosen-Duellstöße samt loderndem Blutkelch-Siegel',
    armsExtra: { aoe: true },
    traitLegs: 'Aristokratischer Obsidianschritt',
    materialIdentity:
      'seductive aristocratic upright bipedal 1:7.8 grimdark-inked Demon Blood-Cavalier Marquis Malakor with swept curved obsidian horns, golden baroque masquerade half-mask, sumptuous crimson-velvet and antique-gold filigree duelist coat, thorny blood-rose rapier, levitating crimson blood-chalice sigil, and upright obsidian cavalier war-boots',
    visuals: {
      head: 'Hero-First 3/4-right Marquis Malakor curved obsidian horns and golden baroque half-mask noble demon head',
      torso: 'Hero-First 3/4-right Marquis Malakor sleeveless crimson-velvet and antique-gold filigree blood-pact coat',
      arms: 'Hero-First 3/4-right Marquis Malakor thorny blood-rose rapier and clawed hand conjuring blood-chalice sigil',
      legs: 'Hero-First 3/4-right Marquis Malakor upright bipedal crimson coat-tails and baroque obsidian war-boots',
    },
  },

  // 34. Großfürst Igniszar (Drakonisch #1)
  {
    archetypeId: 'wyverndrache',
    raceSlug: 'drakonisch',
    archetypeName: 'Großfürst Igniszar',
    namePrefix: 'Drachenfürst',
    nameNoun: 'Igniszar',
    race: RaceId.Drakonisch,
    baseStars: 5,
    stats: {
      hp: 476,
      atk: 75,
      def: 48,
      spd: 31,
      critRate: 22,
      headPower: 47,
      armsPower: 56,
    },
    partNames: {
      head: 'Obsidiankronen-Drachenfürstenhaupt',
      torso: 'Rubinmagma-Drachenherzkürass',
      arms: 'Magma-Drachenknochenklinge & Schmelzklauenfaust',
      legs: 'Vulkanschuppen-Drachenkriegsbeine',
    },
    skillHead: 'Kaiserlicher Schmelzodem',
    headSummary: 'Glühender Rubin-Drachenodem verbrennt Rüstung und Fleisch',
    headExtra: { dotDamage: 25, dotTurns: 2, defBreakTurns: 1 },
    passiveTorso: 'Schmelzofen-Drachenherz',
    passiveSummary: '+30 % vernichtender Magmaschaden gegen angeschlagene Ziele',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Vulkanklingen-Weltenbrand',
    armsSummary: 'Schmettert die glühende Drachenknochen-Großklinge durch die gesamte Front',
    armsExtra: { aoe: true },
    traitLegs: 'Vulkanschuppen-Standfestigkeit',
    materialIdentity:
      'colossal upright bipedal 1:7.8 grimdark-inked Elder Dragon Warlord Grossfuerst Igniszar with jagged obsidian horn-crown, volcanic black dragon-scales, exposed blazing ruby-magma fissure chest core bound in ancient gold war-chains, molten magma-veined dragonbone greatsword, blazing volcanic dragon-claw gauntlet, and clawed dragon greaves with compact spiked tail',
    visuals: {
      head: 'Hero-First 3/4-right Grand Duke Igniszar crowned obsidian-horned elder dragon warlord head with glowing ruby eyes',
      torso: 'Hero-First 3/4-right Grand Duke Igniszar volcanic dragon-scale torso with blazing ruby-magma heart core and gold chains',
      arms: 'Hero-First 3/4-right Grand Duke Igniszar molten dragonbone greatsword and blazing volcanic dragon-claw gauntlet',
      legs: 'Hero-First 3/4-right Grand Duke Igniszar upright bipedal volcanic dragon-scale greaves with compact spiked tail',
    },
  },

  // 35. Erz-Prälat Vesperon (Untot #1)
  {
    archetypeId: 'phylakteriumlich',
    raceSlug: 'untot',
    archetypeName: 'Erz-Prälat Vesperon',
    namePrefix: 'Seelenprälat',
    nameNoun: 'Vesperon',
    race: RaceId.Untot,
    baseStars: 5,
    stats: {
      hp: 444,
      atk: 73,
      def: 43,
      spd: 35,
      critRate: 21,
      headPower: 47,
      armsPower: 54,
    },
    partNames: {
      head: 'Phylakterium-Mitra & Silbertotenmaske',
      torso: 'Grabviolettes Seelenrippen-Prälatengewand',
      arms: 'Kathedral-Seelensense & Schädel-Reliquiar',
      legs: 'Schwebender Smaragdgeister-Prälatenschleier',
    },
    skillHead: 'Stummes Requiem',
    headSummary: 'Entzieht dem Ziel Lebenskraft durch die smaragdglühende Silbermaske',
    headExtra: { selfHeal: 30, defBreakTurns: 1 },
    passiveTorso: 'Phylakterium-Seelenkäfig',
    passiveSummary: 'Absorbiert einen Teil jedes Treffers als brennendes Smaragd-Seelenfeuer',
    passiveType: 'soul_leech',
    passiveValue: 27,
    skillArms: 'Seelenernte des Erzprälaten',
    armsSummary: 'Kathedral-Seelensense und Schädel-Reliquiar entfesseln Geisterfeuer über alle Gegner',
    armsExtra: { aoe: true, dotDamage: 22, dotTurns: 2 },
    traitLegs: 'Knochenketten-Geisterlevitation',
    materialIdentity:
      'imposing upright 1:7.8 grimdark-inked Undead Arch-Lich Cathedral Prelate Erz-Praelat Vesperon with towering silver-and-bone papal mitre housing a glowing soul-emerald phylactery, silver inquisitor death-mask, tattered royal-violet vestments over an exposed blazing neon-emerald ribcage, bone-and-silver cathedral soul-scythe, levitating chained emerald skull-reliquary, and frontally symmetric hovering violet robe and emerald soul-mist vortex',
    visuals: {
      head: 'Hero-First 3/4-right Arch-Prelate Vesperon silver-bone papal mitre with soul-emerald phylactery and silver death-mask',
      torso: 'Hero-First 3/4-right Arch-Prelate Vesperon sleeveless royal-violet prelate vestments over blazing emerald ribcage',
      arms: 'Hero-First 3/4-right Arch-Prelate Vesperon gothic bone-silver soul-scythe and levitating chained skull-reliquary',
      legs: 'Hero-First 3/4-right Arch-Prelate Vesperon frontally symmetric hovering violet shroud, chains, and emerald soul-fire',
    },
  },

  // 36. Kaiserin Vespira (Insektoid #1)
  {
    archetypeId: 'gottesanbeterin',
    raceSlug: 'insekt',
    archetypeName: 'Kaiserin Vespira',
    namePrefix: 'Orchideen',
    nameNoun: 'Vespira',
    race: RaceId.Insekt,
    baseStars: 5,
    stats: {
      hp: 438,
      atk: 75,
      def: 41,
      spd: 41,
      critRate: 26,
      headPower: 47,
      armsPower: 56,
    },
    partNames: {
      head: 'Orchideendiadem-Mantiskaiserinnenhaupt',
      torso: 'Schillerndes Blütenchitin-Flügelkorsett',
      arms: 'Doppelte Orchideen-Mantis-Sichelklingen',
      legs: 'Zweibeinige Blütenklingen-Chitinläufe',
    },
    skillHead: 'Kaiserlicher Facettenfokus',
    headSummary: 'Tödlicher Kaiserinnen-Fokus erhöht Tempo und Rüstungsbruch',
    headExtra: { speedBoostTurns: 2, defBreakTurns: 1 },
    passiveTorso: 'Dornenblüten-Chitinpanzer',
    passiveSummary: 'Vergeltet Nahkampftreffer mit rasiermesserscharfem Orchideen-Chitingift',
    passiveType: 'thorn_venom',
    passiveValue: 27,
    skillArms: 'Blütensichel-Schwarmtanz',
    armsSummary: 'Wirbelnder Doppelstreich aus beiden gezackten Orchideen-Sichelklingen',
    armsExtra: { aoe: true },
    traitLegs: 'Aufrechter Blütenklingen-Sturmschritt',
    materialIdentity:
      'lethally graceful upright bipedal 1:7.8 grimdark-inked Orchid-Mantis Swarm Empress Kaiserin Vespira in natural iridescent orchid-pink, royal-violet, emerald, and antique-gold petal-blade chitin exoskeleton with folded translucent insectoid wing-elytra, crowned empress visage with swept antennae, dual serrated orchid-jade mantis crescent scythe-blades, and upright bipedal bladed chitin legs',
    visuals: {
      head: 'Hero-First 3/4-right Empress Vespira crowned orchid-mantis empress head with gold-jade antennae diadem',
      torso: 'Hero-First 3/4-right Empress Vespira sleeveless iridescent orchid-pink and violet petal-chitin corset with folded translucent wings',
      arms: 'Hero-First 3/4-right Empress Vespira dual razor-serrated orchid-and-emerald mantis crescent scythe-blades',
      legs: 'Hero-First 3/4-right Empress Vespira upright bipedal iridescent orchid-and-violet bladed chitin legs',
    },
  },
];

// ============================================================================
// DERIVED HERO-FIRST CATALOG (36 HEROES = 144 PULLABLE PARTS) & FAST LOOKUP MAPS
// ============================================================================

export const UR_CHARACTERS_BY_ID: ReadonlyMap<string, UrCharacterBlueprint> =
  new Map(UR_CHARACTER_CATALOG.map((c) => [c.archetypeId, c]));

export const ACTIVE_HERO_RACES: readonly RaceId[] = Array.from(
  new Set(UR_CHARACTER_CATALOG.map((c) => c.race))
);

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

// Direct aliases for early IDs of our 8 Hero-First archetypes; deleted generic sets stay unmapped
// so startup migration cleanly strips deleted part IDs from stale smartphone saves.
const LEGACY_ARCHETYPE_REMAP: Record<
  string,
  { raceSlug: string; archetypeId: string }
> = {
  seelenlich: { raceSlug: 'untot', archetypeId: 'phylakteriumlich' },
  magmamoloch: { raceSlug: 'drakonisch', archetypeId: 'wyverndrache' },
  klingenmantis: { raceSlug: 'insekt', archetypeId: 'gottesanbeterin' },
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
      computePromotedStars(
        headManifest?.stars ?? headDef.baseStars,
        partLevels.head
      ),
    torso:
      torsoOwn?.stars ??
      computePromotedStars(
        torsoManifest?.stars ?? torsoDef.baseStars,
        partLevels.torso
      ),
    arms:
      armsOwn?.stars ??
      computePromotedStars(
        armsManifest?.stars ?? armsDef.baseStars,
        partLevels.arms
      ),
    legs:
      legsOwn?.stars ??
      computePromotedStars(
        legsManifest?.stars ?? legsDef.baseStars,
        partLevels.legs
      ),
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

  const isPureblood = uniqueArchetypes.length === 1;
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
    dnaLabel: `Hero-First · ${arch.race} · REINFORM (+15 % Alle Werte)`,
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
    fieldTraits: [preview.synergyLabel, `${arch.baseStars}★ Hero-Kodex`],
    canBreakGate: arch.baseStars >= 4,
    attack1: preview.attack1,
    attack2: preview.attack2,
    isAiForged: Boolean(imageUrl),
    aiModel: imageUrl ? 'nano-banana-rig-v6.5' : undefined,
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
      `${preview.stars}★ Altar`,
      'Rig-v6.5 1:1',
    ],
    canBreakGate: true,
    attack1: preview.attack1,
    attack2: preview.attack2,
    isAiForged: true,
    aiModel: 'nano-banana-rig-v6.5',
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
