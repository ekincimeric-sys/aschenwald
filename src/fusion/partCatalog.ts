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
// HERO-FIRST LIVE CATALOG (NANO BANANA -> RIG-V6.5 -> PURE 1:1 PNG LAYERS)
// Exclusively the 8 verified Hero-First Gacha Heroes (32 pullable parts).
// ============================================================================

export const UR_CHARACTER_CATALOG: readonly UrCharacterBlueprint[] = [
  // 1. König Kavir (Natürlich)
  {
    archetypeId: 'loewe',
    raceSlug: 'natuerlich',
    archetypeName: 'König Kavir',
    namePrefix: 'Sonnenkönig',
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
      head: 'Sonnenkronen-Löwenhaupt',
      torso: 'Sonnenplatten-Kriegsharnisch',
      arms: 'Zeremonien-Krummsäbel',
      legs: 'Gesattelter Königslöwen-Leib',
    },
    skillHead: 'Gebrüll des Wüstenthrons',
    headSummary: 'Erschütterndes Königsgebrüll bricht gegnerische Deckung',
    headExtra: { defBreakTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Majestät der Savanne',
    passiveSummary: '+26 % Gegenangriffs-Initiative und unerschütterliche Präsenz',
    passiveType: 'counter_haste',
    passiveValue: 26,
    skillArms: 'Sonnenklingen-Richtspruch',
    armsSummary: 'Weit ausholender Krummsäbel-Hieb mit goldenem Schildfokus',
    armsExtra: { selfShield: 40 },
    traitLegs: 'Königlicher Zentaurensprung',
    materialIdentity:
      'golden-maned desert lion monarch with tribal gold sun-crown, etched bronze pauldron, ceremonial scimitar, and caparisoned lion centaur body',
    visuals: {
      head: 'Hero-First 3/4-right King Kavir crowned lion monarch head',
      torso: 'Hero-First 3/4-right King Kavir tribal sun-armor torso',
      arms: 'Hero-First 3/4-right King Kavir ceremonial scimitar and bracer arms',
      legs: 'Hero-First 3/4-right King Kavir caparisoned lion centaur lower body',
    },
  },

  // 2. Dr. Moros (Biohack)
  {
    archetypeId: 'seuchentanktraeger',
    raceSlug: 'biohacked',
    archetypeName: 'Dr. Moros',
    namePrefix: 'Alchemie',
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
      head: 'Messing-Atemmasken-Haupt',
      torso: 'Elixiertank-Chirurgenschürze',
      arms: 'Serum-Injektor & Räucherfass',
      legs: 'Vernähter Alchemie-Echsenläufer',
    },
    skillHead: 'Ätherdampf-Narkose',
    headSummary: 'Verströmt konzentrierten Alchemie-Nebel mit Ätzschaden',
    headExtra: { dotDamage: 24, dotTurns: 2 },
    passiveTorso: 'Reanimations-Serumkreislauf',
    passiveSummary: 'Regeneriert jede Runde Lebenspunkte aus dem Rückentank',
    passiveType: 'mutagen_surge',
    passiveValue: 32,
    skillArms: 'Hochdruck-Injektionsschuss',
    armsSummary: 'Verschießt brodelndes grünes Reagenz-Serum auf die Feindreihe',
    armsExtra: { aoe: true, dotDamage: 18, dotTurns: 2 },
    traitLegs: 'Chirurgischer Reptilienschritt',
    materialIdentity:
      'Frankenstein biopunk flesh-alchemist with brass respirator mask, bubbling green serum tank, leather surgeon apron, syringe pistol, and stitched reptile tail',
    visuals: {
      head: 'Hero-First 3/4-right Dr. Moros brass respirator mask head',
      torso: 'Hero-First 3/4-right Dr. Moros sleeveless stitched surgeon apron and green tank torso',
      arms: 'Hero-First 3/4-right Dr. Moros brass syringe-pistol and plague censer arms',
      legs: 'Hero-First 3/4-right Dr. Moros stitched mutant biped legs with grafted tail',
    },
  },

  // 3. Käpt'n Barnaby (Aquatisch)
  {
    archetypeId: 'tiefseeanglerfisch',
    raceSlug: 'aquatisch',
    archetypeName: "Käpt'n Barnaby",
    namePrefix: 'Tiefsee',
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
      head: 'Laternen-Korsarenhaupt',
      torso: 'Korallen-Kapitänsmantel',
      arms: 'Abgrund-Harpune & Krabbenschere',
      legs: 'Tiefsee-Haibestien-Unterkörper',
    },
    skillHead: 'Locklicht des Mahlstroms',
    headSummary: 'Blendet Beute mit Tiefsee-Köderlicht und schwächt Abwehr',
    headExtra: { defBreakTurns: 2 },
    passiveTorso: 'Gezeitenpanzer des Korsaren',
    passiveSummary: 'Erzeugt bei Kampfbeginn einen salzverkrusteten Gezeitenschild',
    passiveType: 'steam_shield',
    passiveValue: 54,
    skillArms: 'Ankerharpunen-Breitseite',
    armsSummary: 'Durchbohrt das Ziel mit schwerer Korsaren-Harpune und Zangengriff',
    armsExtra: { selfHeal: 26 },
    traitLegs: 'Riffbrecher-Bestienlauf',
    materialIdentity:
      'abyssal anglerfish corsair captain with barnacle tricorn hat, glowing lure, coral epaulettes, anchor belt, harpoon cannon, crab claw, and shark-beast body',
    visuals: {
      head: "Hero-First 3/4-right Captain Barnaby anglerfish tricorn corsair head",
      torso: "Hero-First 3/4-right Captain Barnaby coral-encrusted naval coat torso",
      arms: "Hero-First 3/4-right Captain Barnaby harpoon launcher and giant crab-pincer arms",
      legs: "Hero-First 3/4-right Captain Barnaby abyssal shark-quadruped lower body",
    },
  },

  // 4. Astraea (Himmlisch)
  {
    archetypeId: 'alabastereinhorn',
    raceSlug: 'himmlisch',
    archetypeName: 'Astraea',
    namePrefix: 'Astral',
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
      head: 'Sonnenheiligenschein-Porzellanhaupt',
      torso: 'Heilige Astral-Brustplatte',
      arms: 'Sternenklinge & Kosmos-Pendel',
      legs: 'Astral-Sphinx-Unterkörper',
    },
    skillHead: 'Urteil der Sphären',
    headSummary: 'Gebündeltes Sternenlicht gewährt Heilung und Initiative',
    headExtra: { selfHeal: 28, speedBoostTurns: 2 },
    passiveTorso: 'Heilige Geometrie-Ägis',
    passiveSummary: 'Schützt mit goldener Porzellan-Barriere und Lichtsegnung',
    passiveType: 'radiant_ward',
    passiveValue: 56,
    skillArms: 'Zenit-Sternenschwertstreich',
    armsSummary: 'Lichtdurchfluteter Schwerthieb über alle Feinde',
    armsExtra: { aoe: true, selfShield: 28 },
    traitLegs: 'Sternenschleier-Galopp',
    materialIdentity:
      'celestial porcelain-and-gold astral guardian with sunburst halo, glowing solar core, radiant starlight sword, astrolabe pendulum, and cosmic-tailed sphinx body',
    visuals: {
      head: 'Hero-First 3/4-right Astraea porcelain face and golden sunburst halo head',
      torso: 'Hero-First 3/4-right Astraea white porcelain and gold filigree astral breastplate',
      arms: 'Hero-First 3/4-right Astraea radiant star-blade and cosmic pendulum arms',
      legs: 'Hero-First 3/4-right Astraea porcelain-armored astral sphinx quadruped lower body',
    },
  },

  // 5. Marquis Malakor (Dämonisch)
  {
    archetypeId: 'scharlachmarquis',
    raceSlug: 'daemonisch',
    archetypeName: 'Marquis Malakor',
    namePrefix: 'Scharlach',
    nameNoun: 'Malakor',
    race: RaceId.Daemonisch,
    baseStars: 5,
    stats: {
      hp: 438,
      atk: 72,
      def: 40,
      spd: 37,
      critRate: 24,
      headPower: 46,
      armsPower: 54,
    },
    partNames: {
      head: 'Goldmasken-Marquishaupt',
      torso: 'Scharlachsamt-Paktwams',
      arms: 'Blutrubin-Degen & Kandelaber',
      legs: 'Gepanzerter Scharlach-Nagaschweif',
    },
    skillHead: 'Blutpakt-Dekret',
    headSummary: 'Verflucht das Ziel mit brennendem Vertragssiegel',
    headExtra: { dotDamage: 24, dotTurns: 2, speedBoostTurns: 1 },
    passiveTorso: 'Höllenhof-Etikette',
    passiveSummary: '+28 % Exekutions-Wucht gegen verwundete Widersacher',
    passiveType: 'ember_exec',
    passiveValue: 28,
    skillArms: 'Scharlachfinale-Degensturm',
    armsSummary: 'Blitzschnelle Duellstöße mit Kandelaber-Flammenwirbel',
    armsExtra: { aoe: true },
    traitLegs: 'Hypnotische Schlangenwindung',
    materialIdentity:
      'decadent Venetian demon marquis with golden masquerade half-mask, horned noble head, crimson velvet pact doublet, blood-ruby rapier, candelabra, and armored crimson naga coils',
    visuals: {
      head: 'Hero-First 3/4-right Marquis Malakor golden masquerade mask horned demon noble head',
      torso: 'Hero-First 3/4-right Marquis Malakor crimson velvet doublet with pact scrolls',
      arms: 'Hero-First 3/4-right Marquis Malakor blood-ruby rapier and three-flame candelabra arms',
      legs: 'Hero-First 3/4-right Marquis Malakor crimson-and-obsidian coiled naga serpent lower body',
    },
  },

  // 6. Großfürst Igniszar (Drakonisch)
  {
    archetypeId: 'wyverndrache',
    raceSlug: 'drakonisch',
    archetypeName: 'Großfürst Igniszar',
    namePrefix: 'Drachenfürst',
    nameNoun: 'Igniszar',
    race: RaceId.Drakonisch,
    baseStars: 5,
    stats: {
      hp: 468,
      atk: 73,
      def: 46,
      spd: 31,
      critRate: 21,
      headPower: 47,
      armsPower: 55,
    },
    partNames: {
      head: 'Kronenhorn-Drachenhaupt',
      torso: 'Drachenherz-Schuppenkürass',
      arms: 'Glutrunen-Helebarde & Kriegshorn',
      legs: 'Streitkolben-Drachenläufe',
    },
    skillHead: 'Kaiserlicher Schmelzodem',
    headSummary: 'Glühender Drachenodem verbrennt Rüstung und Fleisch',
    headExtra: { dotDamage: 25, dotTurns: 2, defBreakTurns: 1 },
    passiveTorso: 'Schmelzofen-Drachenherz',
    passiveSummary: '+30 % vernichtender Feuerschaden gegen angeschlagene Ziele',
    passiveType: 'ember_exec',
    passiveValue: 30,
    skillArms: 'Runenhelebarden-Spaltung',
    armsSummary: 'Schmettert glühende Drachenhelebarde durch die gesamte Front',
    armsExtra: { aoe: true },
    traitLegs: 'Schuppenschweif-Standfestigkeit',
    materialIdentity:
      'sovereign black-obsidian dragon archduke with golden horn-crown, braided chin-beard, glowing furnace chestplate, molten rune halberd, ivory war-horn, and mace-tailed dragon legs',
    visuals: {
      head: 'Hero-First 3/4-right Grand Duke Igniszar crowned obsidian dragon sovereign head',
      torso: 'Hero-First 3/4-right Grand Duke Igniszar glowing dragon-heart furnace cuirass',
      arms: 'Hero-First 3/4-right Grand Duke Igniszar molten rune halberd and war-horn arms',
      legs: 'Hero-First 3/4-right Grand Duke Igniszar armored dragon legs with golden mace tail',
    },
  },

  // 7. Erz-Prälat Vesperon (Untot)
  {
    archetypeId: 'phylakteriumlich',
    raceSlug: 'untot',
    archetypeName: 'Erz-Prälat Vesperon',
    namePrefix: 'Seelenprälat',
    nameNoun: 'Vesperon',
    race: RaceId.Untot,
    baseStars: 5,
    stats: {
      hp: 436,
      atk: 71,
      def: 42,
      spd: 34,
      critRate: 20,
      headPower: 46,
      armsPower: 53,
    },
    partNames: {
      head: 'Silbermitra-Inquisitorenhaupt',
      torso: 'Seelenrippen-Prälatenrobe',
      arms: 'Seelenlaternen-Stab & Totenglocke',
      legs: 'Schwebender Geisterschleier',
    },
    skillHead: 'Stummes Requiem',
    headSummary: 'Entzieht dem Ziel Lebenskraft durch das Silbervisier',
    headExtra: { selfHeal: 28, defBreakTurns: 1 },
    passiveTorso: 'Phylakterium-Seelenkäfig',
    passiveSummary: 'Absorbiert einen Teil jedes Treffers als kalte Seelenessenz',
    passiveType: 'soul_leech',
    passiveValue: 26,
    skillArms: 'Totenglocken-Läuten',
    armsSummary: 'Geisterflammen-Welle aus Stab und Glocke trifft alle Gegner',
    armsExtra: { aoe: true, dotDamage: 20, dotTurns: 2 },
    traitLegs: 'Kettenschleier-Levitation',
    materialIdentity:
      'blindfolded silver-masked undead arch-prelate with bishop mitre, glowing cyan soul-ribcage vestments, ghost-lantern crozier, funeral bell, and hovering spectral shroud',
    visuals: {
      head: 'Hero-First 3/4-right Arch-Prelate Vesperon silver-masked mitre head',
      torso: 'Hero-First 3/4-right Arch-Prelate Vesperon soul-ribcage prelate vestments torso',
      arms: 'Hero-First 3/4-right Arch-Prelate Vesperon soul-lantern crozier and funeral bell arms',
      legs: 'Hero-First 3/4-right Arch-Prelate Vesperon hovering spectral robe and soul-flame lower body',
    },
  },

  // 8. Kaiserin Vespira (Insektoid)
  {
    archetypeId: 'gottesanbeterin',
    raceSlug: 'insekt',
    archetypeName: 'Kaiserin Vespira',
    namePrefix: 'Orchideen',
    nameNoun: 'Vespira',
    race: RaceId.Insekt,
    baseStars: 5,
    stats: {
      hp: 432,
      atk: 73,
      def: 39,
      spd: 40,
      critRate: 25,
      headPower: 46,
      armsPower: 54,
    },
    partNames: {
      head: 'Jadediadem-Mantishaupt',
      torso: 'Orchideen-Chitinkorsett',
      arms: 'Jade-Sichelschwert & Klingfächer',
      legs: 'Vierbeiniger Orchideen-Mantisleib',
    },
    skillHead: 'Kaiserlicher Facettenfokus',
    headSummary: 'Präziser Mandibel-Fokus erhöht Tempo und Rüstungsbruch',
    headExtra: { speedBoostTurns: 2, defBreakTurns: 1 },
    passiveTorso: 'Dornenblüten-Chitinpanzer',
    passiveSummary: 'Vergeltet Nahkampftreffer mit scharfem Orchideen-Chitingift',
    passiveType: 'thorn_venom',
    passiveValue: 26,
    skillArms: 'Jadesichel-Blütentanz',
    armsSummary: 'Wirbelnder Doppelstreich aus Sichelschwert und Klingfächer',
    armsExtra: { aoe: true },
    traitLegs: 'Vierbeiniger Klingenschritt',
    materialIdentity:
      'imperial jade-and-orchid mantis empress with golden filigree tiara, dangling jade hairpins, petal-armored chitin corset, golden-winged back, jade scythe-glaive, bladed war-fan, and 4-legged mantis walker body',
    visuals: {
      head: 'Hero-First 3/4-right Empress Vespira jade-tiara mantis sovereign head',
      torso: 'Hero-First 3/4-right Empress Vespira orchid-petal and emerald chitin corset torso',
      arms: 'Hero-First 3/4-right Empress Vespira jade scythe-sword and bladed war-fan arms',
      legs: 'Hero-First 3/4-right Empress Vespira 4-legged emerald-and-orchid mantis walker lower body',
    },
  },
];

// ============================================================================
// DERIVED HERO-FIRST CATALOG (8 HEROES = 32 PULLABLE PARTS) & FAST LOOKUP MAPS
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
