import overworldMapImg from '../assets/images/overworld_map_clean_1797017453921.jpg';
import battleStageImg from '../assets/images/battle_stage_bg_1797017454049.jpg';
import spriteEisenkieferImg from '../assets/images/sprite_eisenkiefer_1797017449083.jpg';
import spriteMoosfangImg from '../assets/images/sprite_moosfang_1797017452384.jpg';
import spritePflanzlichImg from '../assets/images/sprite_pflanzlich_1797018654933.jpg';
import spriteInsektImg from '../assets/images/sprite_insekt_1797018657444.jpg';
import spriteUntotImg from '../assets/images/sprite_untot_1797018659743.jpg';
import spriteHimmlischImg from '../assets/images/sprite_himmlisch_1797018660259.jpg';
import spriteDaemonischImg from '../assets/images/sprite_daemonisch_1797018660771.jpg';
import spriteBiohackedImg from '../assets/images/sprite_biohacked_1797018662817.jpg';
import spriteAlphaRelaisImg from '../assets/images/sprite_alpha_relais_1797017456042.jpg';
import spriteSkelettRitterImg from '../assets/images/sprite_skelett_ritter_1797058651935.jpg';

// Preserved legacy codex illustrations (static ES imports so Vite bundles & retains all local assets)
import illustAlphaRelaisImg from '../assets/images/monster_alpha_relais_1796225970155.jpg';
import illustChimaereImg from '../assets/images/monster_chimaere_1796225970494.jpg';
import illustEisenkieferImg from '../assets/images/monster_eisenkiefer_1796225964638.jpg';
import illustMoosfangImg from '../assets/images/monster_moosfang_1796225968387.jpg';

export enum RaceId {
  Natuerlich = 'Natürlich',
  Pflanzlich = 'Pflanzlich',
  Mechanisch = 'Mechanisch',
  Insekt = 'Insekt',
  Aquatisch = 'Aquatisch',
  Drakonisch = 'Drakonisch',
  Biohacked = 'Biohacked',
  Untot = 'Untot',
  Himmlisch = 'Himmlisch',
  Daemonisch = 'Dämonisch',
}

export function normalizeLegacyRace(raw: unknown): RaceId {
  if (typeof raw === 'string') {
    const validValues = Object.values(RaceId) as string[];
    if (validValues.includes(raw)) {
      return raw as RaceId;
    }
    if (raw === 'Biohack') {
      return RaceId.Biohacked;
    }
  }
  return RaceId.Natuerlich;
}

export enum PoiId {
  Camp = 'camp',
  Shrine = 'shrine',
  Spores = 'spores',
  Gate = 'gate',
  Relay = 'relay',
  Watchtower = 'watchtower',
}

export enum TrainerClassId {
  Priester = 'priester',
  Waechter = 'waechter',
  Magier = 'magier',
  Schamane = 'schamane',
  Ritualist = 'ritualist',
  Ingenieur = 'ingenieur',
}

export type OrganZone = 'head' | 'dorsal' | 'limbs';

export type PassiveEffectType =
  | 'steam_shield'
  | 'regen_spore'
  | 'thorn_venom'
  | 'counter_haste'
  | 'soul_leech'
  | 'radiant_ward'
  | 'ember_exec'
  | 'mutagen_surge';

export interface PassiveCoreDef {
  name: string;
  summary: string;
  effectType: PassiveEffectType;
  value: number;
}

export interface AttackDef {
  name: string;
  damage: number;
  cooldown: number; // 0 = Basis-Angriff, 2..3 = Spezial-Technik
  summary: string;
  selfHeal?: number;
  selfShield?: number;
  dotDamage?: number;
  dotTurns?: number;
  defBreakTurns?: number;
  speedBoostTurns?: number;
  aoe?: boolean;
}

export interface AnatomyNote {
  title: string;
  detail: string;
}

export interface OrganSlots {
  head: string;
  dorsal: string;
  limbs: string;
  arms?: string;
  legs?: string;
}

export type DorsalVisualKind =
  | 'celestial_wings'
  | 'demon_wings'
  | 'undead_ribcrest'
  | 'mech_smokestacks'
  | 'bio_cylinders'
  | 'plant_thorns'
  | 'insect_wings'
  | 'primal_crest';

export type CrownVisualKind =
  | 'celestial_sun_crown'
  | 'celestial_antlers'
  | 'demon_horns'
  | 'plant_antlers'
  | 'undead_bone_crown'
  | 'mech_brass_crest'
  | 'bio_injector_crest'
  | 'insect_chitin_horns'
  | 'primal_horn_crest';

export interface InheritedVisualTrait {
  partnerSpeciesKey: string;
  partnerRace: RaceId;
  dorsalKind: DorsalVisualKind;
  crownKind: CrownVisualKind;
  generationAdded: number;
}

export interface FusionDNATrait {
  partnerSpeciesId: string;
  partnerRace: RaceId;
}

export interface FusionDNA {
  baseSpeciesId: string;
  traits: FusionDNATrait[];
}

export interface VisualSynthesisRecipe {
  baseSpeciesKey: string;
  partnerSpeciesKey?: string;
  generation?: number;
  inheritedVisualTraits?: InheritedVisualTrait[];
  fusionDNA?: FusionDNA;
  organSlots: OrganSlots;
  primaryRace: RaceId;
  secondaryRace?: RaceId;
  useCanonicalChimeraPreset?: boolean;
}

export interface CreatureSpecimen {
  uid: string;
  speciesKey: string; // Base chassis key from BASE_SPECIES (e.g. 'eisenkiefer')
  partnerSpeciesKey?: string; // Most recent fusion partner species key
  inheritedVisualTraits?: InheritedVisualTrait[]; // Up to 3 accumulated visual mutations across Gen-1..Gen-3+
  fusionDNA?: FusionDNA; // Deterministic multi-generation procedural fusion DNA
  name: string;
  primaryRace: RaceId;
  secondaryRace?: RaceId;
  dnaLabel: string;
  generation: number; // 0 = Base Race, 1..∞ = Hybrid Generation
  stars: 3 | 4 | 5;
  awakening: number; // 0..5 (Prismatisch Erweckt +1..+5)
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  critChance: number; // percentage e.g. 12 = 12%
  passiveCore: PassiveCoreDef;
  organSlots: OrganSlots;
  visualLockRecipe?: VisualSynthesisRecipe;
  locked?: boolean;
  isBoss?: boolean;
  imageUrl: string; // Resolved sprite or runtime RAM canvas dataUrl (never persisted as base64)
  accentType: 'amber' | 'cyan' | 'dual';
  fieldTraits: string[];
  canBreakGate: boolean;
  attack1: AttackDef;
  attack2: AttackDef;
  anatomyNotes: AnatomyNote[];
  isAiForged?: boolean;
  aiModel?: string;
  aiGeneratedAt?: number;
  forgedPartIds?: {
    head: string;
    torso: string;
    arms: string;
    legs: string;
  };
  forgedPartLevels?: {
    head: number;
    torso: number;
    arms: number;
    legs: number;
  };
}

export interface PoiDef {
  id: PoiId;
  title: string;
  hubSubtitle: string;
  actionWord: string;
  nx: number;
  ny: number;
  labelNx: number;
  labelNy: number;
  radius: number;
  accent: 'cyan' | 'amber';
}

export const WORLD_IMAGES = {
  overworldMap: overworldMapImg,
  battleStage: battleStageImg,
};

export function resolvePublicAssetUrl(relativePath: string): string {
  const rawBase =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ||
    '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const clean = relativePath.replace(/^\/+/, '');
  return `${base}${clean}`;
}

export const SPRITE_ASSETS = {
  mechanisch: spriteEisenkieferImg,
  natuerlich: spriteMoosfangImg,
  pflanzlich: spritePflanzlichImg,
  insekt: spriteInsektImg,
  untot: spriteUntotImg,
  skelettRitter: spriteSkelettRitterImg,
  himmlisch: spriteHimmlischImg,
  daemonisch: spriteDaemonischImg,
  biohacked: spriteBiohackedImg,
  chimaerePreset: resolvePublicAssetUrl('assets/aistudio/1797017218910_4ce892b7.png'),
  alphaRelais: spriteAlphaRelaisImg,
};

export const CATALOG_SHEETS = {
  natuerlich: resolvePublicAssetUrl('assets/aistudio/1797033513860_adf4a538.png'),
  insekt: resolvePublicAssetUrl('assets/aistudio/1797033497966_69bc6a2f.png'),
  mechanisch: resolvePublicAssetUrl('assets/aistudio/1797033509889_9c874297.png'),
  untot: resolvePublicAssetUrl('assets/aistudio/1797033494129_89fa6900.png'),
  pflanzlich: resolvePublicAssetUrl('assets/aistudio/1797033504587_e8b02ac3.png'),
  biohacked: resolvePublicAssetUrl('assets/aistudio/1797033501486_c47b472c.png'),
  himmlisch: resolvePublicAssetUrl('assets/aistudio/1797033489840_22511d02.png'),
  daemonisch: resolvePublicAssetUrl('assets/aistudio/1797033479712_a63d221d.png'),
} as const;

function sheetCellUrl(sheetPath: string, col: number, row: number): string {
  // Hard safety guard: cell (2,1) of the Undead sheet (Crawling Undead Hand) is permanently banned
  if (sheetPath === CATALOG_SHEETS.untot && col === 2 && row === 1) {
    return SPRITE_ASSETS.skelettRitter;
  }
  return `${sheetPath}#cell=${col},${row}`;
}

export const ILLUSTRATION_ASSETS = {
  alphaRelais: illustAlphaRelaisImg,
  chimaere: illustChimaereImg,
  eisenkiefer: illustEisenkieferImg,
  moosfang: illustMoosfangImg,
};

export interface BaseSpeciesTemplate {
  speciesKey: string;
  name: string;
  race: RaceId;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  critChance: number;
  imageUrl: string;
  accentType: 'amber' | 'cyan' | 'dual';
  fieldTraits: string[];
  canBreakGate: boolean;
  namePrefix: string;
  nameSuffix: string;
  passiveCore: PassiveCoreDef;
  attack1: AttackDef;
  attack2: AttackDef;
  baseTorsoNote: AnatomyNote; // [1] Kopf / Kiefer
  donorCrestNote: AnatomyNote; // [0] Rücken / Rumpf / Kamm
  limbNote: AnatomyNote; // [2] Unterkörper / Läufe
}

export const BASE_SPECIES: Record<string, BaseSpeciesTemplate> = {
  eisenkiefer: {
    speciesKey: 'eisenkiefer',
    name: 'Eisenkiefer',
    race: RaceId.Mechanisch,
    maxHp: 145,
    atk: 30,
    def: 22,
    speed: 94,
    critChance: 12,
    imageUrl: SPRITE_ASSETS.mechanisch,
    accentType: 'amber',
    fieldTraits: ['Hydraulik-Brecher', 'Dampfpanzer'],
    canBreakGate: true,
    namePrefix: 'Eisen',
    nameSuffix: 'kessel',
    passiveCore: {
      name: 'Kesseldruck-Ventil',
      summary: '+14 % Max-LP Dampfschild bei jedem eigenen Zugstart',
      effectType: 'steam_shield',
      value: 14,
    },
    attack1: {
      name: 'Mahlkiefer-Biss',
      damage: 28,
      cooldown: 0,
      defBreakTurns: 1,
      summary: '28 Kraft · Rüstungsriss (1 Rd.)',
    },
    attack2: {
      name: 'Hydraulik-Stoß',
      damage: 34,
      cooldown: 2,
      selfShield: 28,
      summary: '34 Kraft · +28 Dampfschild (CD 2)',
    },
    baseTorsoNote: {
      title: 'Roststahl-Mahlkiefer',
      detail: 'Vernieteter Panzerkiefer zermalmt Rüstung und Sperrtore.',
    },
    donorCrestNote: {
      title: 'Uhrwerk-Wirbelkamm',
      detail: 'Rotierende Messingzahnräder speisen den Kesseldruck-Schild.',
    },
    limbNote: {
      title: 'Hydraulik-Druckkolben',
      detail: 'Dampfbetriebene Läufe erzeugen schweren Prellstoß.',
    },
  },
  moosfang: {
    speciesKey: 'moosfang',
    name: 'Moosfang',
    race: RaceId.Natuerlich,
    maxHp: 132,
    atk: 29,
    def: 17,
    speed: 108,
    critChance: 16,
    imageUrl: SPRITE_ASSETS.natuerlich,
    accentType: 'cyan',
    fieldTraits: ['Fährtenleser', 'Rudelinstinkt'],
    canBreakGate: false,
    namePrefix: 'Moos',
    nameSuffix: 'fang',
    passiveCore: {
      name: 'Waldpuls-Erneuerung',
      summary: 'Regeneriert 10 % Max-LP zu Beginn jedes eigenen Zuges',
      effectType: 'regen_spore',
      value: 10,
    },
    attack1: {
      name: 'Wildnis-Riss',
      damage: 27,
      cooldown: 0,
      summary: '27 Kraft · Flinker Wolfsbiss',
    },
    attack2: {
      name: 'Wurzel-Entzug',
      damage: 33,
      cooldown: 2,
      selfHeal: 24,
      speedBoostTurns: 2,
      summary: '33 Kraft · +24 LP & Tempo (CD 2)',
    },
    baseTorsoNote: {
      title: 'Borken-Wolfsschädel',
      detail: 'Uraltes Waldfell verschmilzt mit zähem Wurzelkiefer.',
    },
    donorCrestNote: {
      title: 'Äther-Sporenmähne',
      detail: 'Leuchtende Zyan-Knospen spenden stetige Waldpuls-Heilung.',
    },
    limbNote: {
      title: 'Waldläufer-Pranken',
      detail: 'Lautlose Krallen steigern Initiative und Lebensentzug.',
    },
  },
  dornenschlund: {
    speciesKey: 'dornenschlund',
    name: 'Dornenschlund',
    race: RaceId.Pflanzlich,
    maxHp: 138,
    atk: 28,
    def: 19,
    speed: 98,
    critChance: 13,
    imageUrl: SPRITE_ASSETS.pflanzlich,
    accentType: 'cyan',
    fieldTraits: ['Sporensynthese', 'Dornenhaut'],
    canBreakGate: false,
    namePrefix: 'Dornen',
    nameSuffix: 'schlund',
    passiveCore: {
      name: 'Giftkelch-Sporen',
      summary: 'Heilt 7 % LP pro Zug & vergiftet Angreifer bei Kontakt',
      effectType: 'thorn_venom',
      value: 12,
    },
    attack1: {
      name: 'Schnappkelch-Hieb',
      damage: 25,
      cooldown: 0,
      dotDamage: 13,
      dotTurns: 2,
      summary: '25 Kraft · 13 Rankengift (2 Rd.)',
    },
    attack2: {
      name: 'Blüten-Regeneration',
      damage: 30,
      cooldown: 2,
      selfHeal: 30,
      aoe: true,
      summary: '30 Flächen-Kraft · +30 LP (CD 2)',
    },
    baseTorsoNote: {
      title: 'Fangblatt-Rachen',
      detail: 'Dornenbesetzter Venusfallen-Kiefer injiziert Rankengift.',
    },
    donorCrestNote: {
      title: 'Biolumineszente Kelche',
      detail: 'Glühende Sporenblüten hüllen den Rücken in Giftpollen.',
    },
    limbNote: {
      title: 'Würgedorn-Ranken',
      detail: 'Verholzte Schlingwurzeln peitschen durch die gesamte Reihe.',
    },
  },
  chitinklinge: {
    speciesKey: 'chitinklinge',
    name: 'Chitinklinge',
    race: RaceId.Insekt,
    maxHp: 124,
    atk: 34,
    def: 16,
    speed: 118,
    critChance: 22,
    imageUrl: SPRITE_ASSETS.insekt,
    accentType: 'cyan',
    fieldTraits: ['Facettenblick', 'Schwarmtempo'],
    canBreakGate: true,
    namePrefix: 'Chitin',
    nameSuffix: 'klinge',
    passiveCore: {
      name: 'Chitin-Reflexstachel',
      summary: '+14 Initiative & kontert Treffer mit scharfem Stachel',
      effectType: 'counter_haste',
      value: 14,
    },
    attack1: {
      name: 'Sichelschnitt',
      damage: 31,
      cooldown: 0,
      summary: '31 Kraft · Hohe Krit-Präzision',
    },
    attack2: {
      name: 'Panzer-Häutung',
      damage: 36,
      cooldown: 2,
      selfShield: 20,
      dotDamage: 12,
      dotTurns: 2,
      speedBoostTurns: 2,
      summary: '36 Kraft · +20 Schild & Säure (CD 2)',
    },
    baseTorsoNote: {
      title: 'Hirschkäfer-Mandibeln',
      detail: 'Gezackte Hornzangen durchtrennen selbst genietetes Eisen.',
    },
    donorCrestNote: {
      title: 'Äther-Chitinflügel',
      detail: 'Geäderte Deckflügel beschleunigen jeden Kampfschritt.',
    },
    limbNote: {
      title: 'Säge-Fangbeine',
      detail: 'Gelenkige Sensenklauen schlagen mit höchster Initiative zu.',
    },
  },
  knochenglut: {
    speciesKey: 'knochenglut',
    name: 'Knochenglut',
    race: RaceId.Untot,
    maxHp: 134,
    atk: 32,
    def: 17,
    speed: 101,
    critChance: 15,
    imageUrl: SPRITE_ASSETS.untot,
    accentType: 'cyan',
    fieldTraits: ['Seelensicht', 'Gruftzähigkeit'],
    canBreakGate: false,
    namePrefix: 'Knochen',
    nameSuffix: 'glut',
    passiveCore: {
      name: 'Seelenbrand-Zehrung',
      summary: '25 % Lebensraub auf alle Angriffe & kalte Gruftglut',
      effectType: 'soul_leech',
      value: 25,
    },
    attack1: {
      name: 'Grabesklaue',
      damage: 28,
      cooldown: 0,
      dotDamage: 12,
      dotTurns: 2,
      summary: '28 Kraft · 12 Seelenbrand (2 Rd.)',
    },
    attack2: {
      name: 'Mark-Verzehr',
      damage: 38,
      cooldown: 2,
      selfHeal: 24,
      summary: '38 Kraft · Entzieht 24 LP (CD 2)',
    },
    baseTorsoNote: {
      title: 'Gebleichter Raubschädel',
      detail: 'Rissiger Knochenkiefer mit kalt lodernden Geisteraugen.',
    },
    donorCrestNote: {
      title: 'Seelenfeuer-Wirbelsäule',
      detail: 'Offene Rippenbögen nähren den Träger durch Lebensraub.',
    },
    limbNote: {
      title: 'Grabtuch-Skelettläufe',
      detail: 'Unermüdliche Knochenklauen reißen tiefe Seelenwunden.',
    },
  },
  aureolengreif: {
    speciesKey: 'aureolengreif',
    name: 'Greif-Adler',
    race: RaceId.Drakonisch,
    maxHp: 152,
    atk: 33,
    def: 23,
    speed: 110,
    critChance: 18,
    imageUrl: SPRITE_ASSETS.himmlisch,
    accentType: 'amber',
    fieldTraits: ['Sturmschwinge', 'Himmelsjäger'],
    canBreakGate: false,
    namePrefix: 'Greifen',
    nameSuffix: 'schwinge',
    passiveCore: {
      name: 'Sturmhorst-Aureole',
      summary: 'Reinigt 1 Debuff pro Zug & gewährt +12 % Sturmschild',
      effectType: 'radiant_ward',
      value: 12,
    },
    attack1: {
      name: 'Greifen-Sturzflug',
      damage: 31,
      cooldown: 0,
      summary: '31 Kraft · Gleißender Schnabelstoß',
    },
    attack2: {
      name: 'Orkanschwingen-Urteil',
      damage: 36,
      cooldown: 2,
      selfHeal: 18,
      selfShield: 26,
      aoe: true,
      summary: '36 Flächen-Kraft · +18 LP/+26 Schild (CD 2)',
    },
    baseTorsoNote: {
      title: 'Raubgreifen-Haupt',
      detail: 'Scharfer Haken-Schnabel mit gepanzerten Sturm-Federn.',
    },
    donorCrestNote: {
      title: 'Weite Drakon-Schwingen',
      detail: 'Mächtige Höhenwind-Flügel schirmen vor Flüchen ab.',
    },
    limbNote: {
      title: 'Geschiente Adlerfänge',
      detail: 'Stahlharte Krallen reißen tiefe Schneisen aus der Luft.',
    },
  },
  aschenteufel: {
    speciesKey: 'aschenteufel',
    name: 'Tiefsee-Leviathan',
    race: RaceId.Aquatisch,
    maxHp: 148,
    atk: 37,
    def: 19,
    speed: 105,
    critChance: 24,
    imageUrl: SPRITE_ASSETS.daemonisch,
    accentType: 'cyan',
    fieldTraits: ['Tiefsee-Druck', 'Abgrundkiefer'],
    canBreakGate: true,
    namePrefix: 'Abgrund',
    nameSuffix: 'leviathan',
    passiveCore: {
      name: 'Höllenglut-Exekution',
      summary: '+28 % Exekutions-Schaden gegen Ziele unter 50 % LP',
      effectType: 'ember_exec',
      value: 28,
    },
    attack1: {
      name: 'Obsidian-Hornstoß',
      damage: 33,
      cooldown: 0,
      summary: '33 Kraft · Brutaler Rammangriff',
    },
    attack2: {
      name: 'Magma-Aderbruch',
      damage: 40,
      cooldown: 2,
      dotDamage: 16,
      dotTurns: 2,
      aoe: true,
      summary: '40 Flächen-Kraft · 16 Höllenglut (CD 2)',
    },
    baseTorsoNote: {
      title: 'Basalt-Hörnerkrone',
      detail: 'Geschwärzte Dämonenhörner über glühendem Drei-Augen-Schädel.',
    },
    donorCrestNote: {
      title: 'Glutriss-Rückenplatten',
      detail: 'Vulkanische Hautrisse entfachen gnadenlose Exekutionskraft.',
    },
    limbNote: {
      title: 'Widerhaken-Pranken',
      detail: 'Schwere Höllenklauen sprengen den Boden mit Magmawellen.',
    },
  },
  virenspleisser: {
    speciesKey: 'virenspleisser',
    name: 'Virenspleißer',
    race: RaceId.Biohacked,
    maxHp: 136,
    atk: 33,
    def: 18,
    speed: 106,
    critChance: 17,
    imageUrl: SPRITE_ASSETS.biohacked,
    accentType: 'dual',
    fieldTraits: ['Mutagen-Überladung', 'Hydraulik-Brecher'],
    canBreakGate: true,
    namePrefix: 'Viren',
    nameSuffix: 'spleißer',
    passiveCore: {
      name: 'Mutagen-Überladung',
      summary: '+16 % Angriffskraft & +8 % Krit durch Reaktorserum',
      effectType: 'mutagen_surge',
      value: 16,
    },
    attack1: {
      name: 'Injektor-Klaue',
      damage: 29,
      cooldown: 0,
      dotDamage: 14,
      dotTurns: 2,
      summary: '29 Kraft · 14 Mutagen-Toxin (2 Rd.)',
    },
    attack2: {
      name: 'Serum-Schub',
      damage: 35,
      cooldown: 2,
      selfHeal: 20,
      selfShield: 20,
      summary: '35 Kraft · +20 LP & +20 Schild (CD 2)',
    },
    baseTorsoNote: {
      title: 'Vernähtes Chimärenfell',
      detail: 'Alchemistische Nähte verbinden Reißzähne mit Injektoren.',
    },
    donorCrestNote: {
      title: 'Mutagen-Glaskolben',
      detail: 'Unter Druck stehende Zyan-Ampullen überladen den Stoffwechsel.',
    },
    limbNote: {
      title: 'Schlauch-Injektorläufe',
      detail: 'Kupferleitungen pumpen Reaktorgift direkt in die Krallen.',
    },
  },
};

interface CompactSpeciesSpec {
  key: string;
  name: string;
  race: RaceId;
  imageUrl: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  prefix: string;
  suffix: string;
  traits: [string, string];
  canBreakGate?: boolean;
  passiveName: string;
  passiveSummary: string;
  passiveType: PassiveEffectType;
  passiveVal: number;
  a1Name: string;
  a1Dmg: number;
  a1Dot?: number;
  a1DefBreak?: number;
  a2Name: string;
  a2Dmg: number;
  a2Heal?: number;
  a2Shield?: number;
  a2Dot?: number;
  a2DefBreak?: number;
  a2Speed?: number;
  a2Aoe?: boolean;
  headNote: [string, string];
  dorsalNote: [string, string];
  limbNote: [string, string];
}

function buildCompactAttackSummary(
  dmg: number,
  cd: number,
  opts: {
    heal?: number;
    shield?: number;
    dot?: number;
    defBreak?: number;
    speed?: number;
    aoe?: boolean;
  }
): string {
  const parts = [`${dmg} ${opts.aoe ? 'Flächen-Kraft' : 'Kraft'}`];
  if (opts.heal) parts.push(`+${opts.heal} LP`);
  if (opts.shield) parts.push(`+${opts.shield} Schild`);
  if (opts.dot) parts.push(`${opts.dot} DoT (2 Rd.)`);
  if (opts.defBreak) parts.push('Rüstungsriss');
  if (opts.speed) parts.push('Tempo-Schub');
  if (cd > 0) parts.push(`CD ${cd}`);
  return parts.join(' · ');
}

const EXPANDED_CATALOG_SPECS: CompactSpeciesSpec[] = [
  // ==========================================================================
  // 1. NATÜRLICH (10 Kreaturen aus 1797033513860_adf4a538.png)
  // ==========================================================================
  {
    key: 'panzerkrokodil',
    name: 'Sumpfschuppen-Krokodil',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 0, 0),
    hp: 152, atk: 31, def: 23, spd: 89, crit: 13,
    prefix: 'Sumpf', suffix: 'kiefer',
    traits: ['Fluss-Lauerjäger', 'Schuppenpanzer'], canBreakGate: true,
    passiveName: 'Moorhaut-Regeneration', passiveSummary: 'Regeneriert 11 % Max-LP zu Beginn jedes eigenen Zuges', passiveType: 'regen_spore', passiveVal: 11,
    a1Name: 'Todesrollen-Biss', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Uferschlamm-Wucht', a2Dmg: 35, a2Shield: 26,
    headNote: ['Reißzahn-Sumpfkiefer', 'Gewaltiger Reptilienrachen knackt Panzerplatten mühelos.'],
    dorsalNote: ['Kielschuppen-Kamm', 'Verhornte Rückenkämme speichern zähe Moor-Lebenskraft.'],
    limbNote: ['Sumpfkrallen-Pranken', 'Stämmige Ruderläufe verankern das Biest beim Rammstoß.'],
  },
  {
    key: 'steppenzebra',
    name: 'Aschensteppen-Zebra',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 1, 0),
    hp: 128, atk: 28, def: 17, spd: 116, crit: 16,
    prefix: 'Steppen', suffix: 'huf',
    traits: ['Sturmgalopp', 'Herdeninstinkt'],
    passiveName: 'Windsteppen-Puls', passiveSummary: 'Regeneriert 9 % Max-LP pro Zug durch freien Atem', passiveType: 'regen_spore', passiveVal: 9,
    a1Name: 'Doppelhuf-Tritt', a1Dmg: 28,
    a2Name: 'Staubwirbel-Sprint', a2Dmg: 33, a2Heal: 20, a2Speed: 2,
    headNote: ['Wachsame Steppenstirn', 'Scharfe Sinne erspähen jeden Hinterhalt im Aschengras.'],
    dorsalNote: ['Tarnstreifen-Mähne', 'Kontraststreifen verwirren feindliche Zieloptiken.'],
    limbNote: ['Eisenharte Galopphufe', 'Blitzschnelle Hufschläge steigern das Kampftempo.'],
  },
  {
    key: 'grizzlykoloss',
    name: 'Urwald-Grizzlybär',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 2, 0),
    hp: 160, atk: 33, def: 22, spd: 92, crit: 14,
    prefix: 'Bären', suffix: 'pranke',
    traits: ['Ur-Wucht', 'Waldzorn'], canBreakGate: true,
    passiveName: 'Bärenherz-Vitalität', passiveSummary: 'Regeneriert 12 % Max-LP zu Beginn jedes eigenen Zuges', passiveType: 'regen_spore', passiveVal: 12,
    a1Name: 'Pranken-Zerschmetterer', a1Dmg: 31, a1DefBreak: 1,
    a2Name: 'Urwald-Gebrüll', a2Dmg: 36, a2Heal: 26, a2Aoe: true,
    headNote: ['Donnernder Bärenrachen', 'Markerschütterndes Brüllen lässt selbst Automaten erzittern.'],
    dorsalNote: ['Dichter Winterpelz', 'Muskelbepackter Nackenbuckel fängt schwerste Hiebe ab.'],
    limbNote: ['Sichelkrallen-Tatzen', 'Massive Bärenpranken zerreißen Deckung in der gesamten Reihe.'],
  },
  {
    key: 'glutrotfuchs',
    name: 'Dornen-Rotfuchs',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 3, 0),
    hp: 122, atk: 31, def: 15, spd: 120, crit: 22,
    prefix: 'Fuchs', suffix: 'list',
    traits: ['Schattenpirsch', 'Fährtenleser'],
    passiveName: 'Listiger Fuchspuls', passiveSummary: '+14 Initiative & flinke Gegenattacke bei Treffern', passiveType: 'counter_haste', passiveVal: 14,
    a1Name: 'Kehl-Schnapper', a1Dmg: 29,
    a2Name: 'Funkenschweif-Sprung', a2Dmg: 35, a2Heal: 18, a2Speed: 2,
    headNote: ['Spitzer Späherfang', 'Feines Gehör erkennt Schwachstellen für kritische Bisse.'],
    dorsalNote: ['Rostroter Buschschweif', 'Perfekte Balance erlaubt plötzliche Ausweichhaken.'],
    limbNote: ['Samtpfoten-Läufe', 'Lautlose Sprungbeine sichern den ersten Zug im Gefecht.'],
  },
  {
    key: 'hornnashorn',
    name: 'Felsstirn-Nashorn',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 4, 0),
    hp: 166, atk: 32, def: 26, spd: 86, crit: 11,
    prefix: 'Fels', suffix: 'horn',
    traits: ['Bollwerk-Leder', 'Rammbrecher'], canBreakGate: true,
    passiveName: 'Dickhäuter-Wall', passiveSummary: '+15 % Max-LP Lederschild zu Beginn jedes eigenen Zuges', passiveType: 'steam_shield', passiveVal: 15,
    a1Name: 'Doppelhorn-Rammstoß', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Beben-Stampfer', a2Dmg: 35, a2Shield: 30, a2Aoe: true,
    headNote: ['Zwillings-Keratinhorn', 'Massives Stirnhorn durchschlägt Tore und Stahlrüstungen.'],
    dorsalNote: ['Gefalteter Lederpanzer', 'Zentimeterdicke graue Haut wirkt wie geschmiedetes Eisen.'],
    limbNote: ['Säulen-Stampfläufe', 'Erschütternde Schritte werfen ganze Gegnerreihen zurück.'],
  },
  {
    key: 'silberruecken',
    name: 'Silberrücken-Titan',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 0, 1),
    hp: 158, atk: 34, def: 22, spd: 97, crit: 15,
    prefix: 'Silber', suffix: 'faust',
    traits: ['Leittier-Kraft', 'Brecherfaust'], canBreakGate: true,
    passiveName: 'Urkraft-Atem', passiveSummary: 'Regeneriert 11 % Max-LP pro Zug durch eiserne Konstitution', passiveType: 'regen_spore', passiveVal: 11,
    a1Name: 'Amboss-Fausthieb', a1Dmg: 32,
    a2Name: 'Brusttrommel-Beben', a2Dmg: 37, a2Shield: 26, a2Aoe: true,
    headNote: ['Grimmige Leitwolf-Stirn', 'Unbeugsamer Blick eines ungezähmten Urwald-Herrschers.'],
    dorsalNote: ['Silbergrauer Muskelrücken', 'Breite Schultern entfesseln brachiale Schlagwucht.'],
    limbNote: ['Knöchel-Schmetterarme', 'Gewaltige Vorderarme zerschlagen den Boden im Umkreis.'],
  },
  {
    key: 'koenigskobra',
    name: 'Goldhauben-Königskobra',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 1, 1),
    hp: 126, atk: 33, def: 16, spd: 114, crit: 20,
    prefix: 'Kobra', suffix: 'biss',
    traits: ['Neurotoxin', 'Blitzreflex'],
    passiveName: 'Giftdrüsen-Reflex', passiveSummary: 'Heilt 7 % LP & vergiftet Angreifer bei Nahkampfkontakt', passiveType: 'thorn_venom', passiveVal: 13,
    a1Name: 'Giftzahn-Ausfall', a1Dmg: 27, a1Dot: 15,
    a2Name: 'Hypnose-Würgeschlinge', a2Dmg: 35, a2Dot: 16, a2Speed: 2,
    headNote: ['Gespreizter Nackenschild', 'Hohle Giftzähne injizieren lähmendes Königstoxin.'],
    dorsalNote: ['Goldgeschuppter Schlangenleib', 'Elastische Muskelringe weichen Hieben geschmeidig aus.'],
    limbNote: ['Spiralschwanz-Windung', 'Katapultiert den Oberkörper blitzschnell nach vorn.'],
  },
  {
    key: 'sturmkaenguru',
    name: 'Ödland-Springkänguru',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 2, 1),
    hp: 134, atk: 31, def: 17, spd: 115, crit: 18,
    prefix: 'Sprung', suffix: 'tritt',
    traits: ['Sprungfeder', 'Doppeltritt'],
    passiveName: 'Sehnen-Rückstoß', passiveSummary: '+13 Initiative & blitzschneller Kontertritt', passiveType: 'counter_haste', passiveVal: 13,
    a1Name: 'Boxhaken-Kombo', a1Dmg: 29,
    a2Name: 'Donner-Sprungtritt', a2Dmg: 37, a2Speed: 2, a2DefBreak: 1,
    headNote: ['Aufmerksame Späherohren', 'Erfasst Luftbewegungen noch vor dem feindlichen Schlag.'],
    dorsalNote: ['Athletischer Rückenstrang', 'Speichert kinetische Energie für weite Kampfsprünge.'],
    limbNote: ['Stützschwanz & Federläufe', 'Katapult-Hinterbeine brechen selbst schwere Schilde.'],
  },
  {
    key: 'sekretaervogel',
    name: 'Schlangenjäger-Sekretär',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 3, 1),
    hp: 125, atk: 32, def: 16, spd: 119, crit: 21,
    prefix: 'Feder', suffix: 'kralle',
    traits: ['Präzisionstritt', 'Luftsprung'],
    passiveName: 'Kranich-Reflex', passiveSummary: '+14 Initiative & scharfer Krallenkonter', passiveType: 'counter_haste', passiveVal: 14,
    a1Name: 'Hakenschnabel-Hieb', a1Dmg: 29,
    a2Name: 'Kopfstampfer-Salve', a2Dmg: 36, a2DefBreak: 1, a2Speed: 2,
    headNote: ['Schwarze Federkrone', 'Messerscharfer Raubschnabel mit durchdringendem Adlerblick.'],
    dorsalNote: ['Silberweiße Schwingen', 'Kräftige Flügelschläge heben den Jäger über Bodenfallen.'],
    limbNote: ['Gepanzerte Stelzenfänge', 'Zielgenaue Stampftritte zerschmettern gepanzerte Köpfe.'],
  },
  {
    key: 'tarnchamaeleon',
    name: 'Ätherschuppen-Chamäleon',
    race: RaceId.Natuerlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.natuerlich, 4, 1),
    hp: 132, atk: 30, def: 19, spd: 104, crit: 19,
    prefix: 'Prisma', suffix: 'zunge',
    traits: ['Tarnhaut', 'Rundum-Blick'],
    passiveName: 'Chromatische Tarnung', passiveSummary: 'Regeneriert 10 % Max-LP & streut feindliche Treffer', passiveType: 'regen_spore', passiveVal: 10,
    a1Name: 'Peitschenzungen-Schlag', a1Dmg: 28, a1Dot: 12,
    a2Name: 'Prismenhaut-Heilung', a2Dmg: 32, a2Heal: 28, a2Shield: 18,
    headNote: ['Unabhängige Turmaugen', '360-Grad-Rundumblick verhindert jeden Überraschungsangriff.'],
    dorsalNote: ['Türkis-Goldener Schuppenkamm', 'Farbwechselnde Haut verschmilzt mit dem Dämmerlicht.'],
    limbNote: ['Greifzangen-Kletterfüße', 'Spiralschwanz und Klammerzehen geben perfekten Halt.'],
  },

  // ==========================================================================
  // 2. INSEKT (10 Kreaturen aus 1797033497966_69bc6a2f.png)
  // ==========================================================================
  {
    key: 'herkuleskaefer',
    name: 'Stahlhorn-Herkuleskäfer',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 0, 0),
    hp: 154, atk: 33, def: 25, spd: 96, crit: 14,
    prefix: 'Herkules', suffix: 'panzer',
    traits: ['Chitin-Bollwerk', 'Horn-Hebel'], canBreakGate: true,
    passiveName: 'Saphir-Chitinschild', passiveSummary: '+15 % Max-LP Panzerschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 15,
    a1Name: 'Zangenhorn-Wurf', a1Dmg: 31, a1DefBreak: 1,
    a2Name: 'Deckflügel-Bollwerk', a2Dmg: 35, a2Shield: 30,
    headNote: ['Doppeltes Herkules-Horn', 'Schimmernde Hornzange hebelt selbst Kolosse aus dem Stand.'],
    dorsalNote: ['Schillernde Deckflügel', 'Gewölbter Saphir-Chitinrücken lässt Klingen abprallen.'],
    limbNote: ['Widerhaken-Krallenbeine', 'Sechs verankerte Zugbeine stemmen das Zehnfache des Gewichts.'],
  },
  {
    key: 'stachelhornisse',
    name: 'Kriegs-Hornisse',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 1, 0),
    hp: 120, atk: 35, def: 15, spd: 124, crit: 23,
    prefix: 'Wespen', suffix: 'stachel',
    traits: ['Sturzflug', 'Schwarmgift'],
    passiveName: 'Schwarm-Überschall', passiveSummary: '+16 Initiative & giftiger Stachelkonter', passiveType: 'counter_haste', passiveVal: 16,
    a1Name: 'Lanzenstachel-Stich', a1Dmg: 30, a1Dot: 14,
    a2Name: 'Königinnen-Sturzflug', a2Dmg: 37, a2Dot: 15, a2Speed: 2,
    headNote: ['Gelbschwarze Facettenmaske', 'Scharfe Kiefer und Fühler peilen jede Rüstungslücke an.'],
    dorsalNote: ['Summende Membranflügel', 'Hochfrequenter Flügelschlag verleiht extreme Geschwindigkeit.'],
    limbNote: ['Hinterleibs-Giftstachel', 'Ausfahrbarer Stachel durchbohrt Ziele im Vorbeiflug.'],
  },
  {
    key: 'kaiserskorpion',
    name: 'Nachtpanzer-Skorpion',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 2, 0),
    hp: 144, atk: 34, def: 22, spd: 103, crit: 19,
    prefix: 'Skorpion', suffix: 'stachel',
    traits: ['Obsidian-Chitin', 'Lähmungsgift'], canBreakGate: true,
    passiveName: 'Stachel-Vergeltung', passiveSummary: 'Heilt 7 % LP & injiziert Skorpiongift bei Gegentreffern', passiveType: 'thorn_venom', passiveVal: 14,
    a1Name: 'Scheren-Zermalmer', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Bogenstachel-Exekution', a2Dmg: 38, a2Dot: 16,
    headNote: ['Massige Brechscheren', 'Schwarze Panzerzangen fixieren das Opfer bewegungslos.'],
    dorsalNote: ['Segmentierter Nachtpanzer', 'Flache Chitinplatten schützen vor Schlägen aus jedem Winkel.'],
    limbNote: ['Geschwungener Giftdorn', 'Über den Rücken gespannter Bernsteinstachel trifft tödlich.'],
  },
  {
    key: 'orchideenmantis',
    name: 'Orchideen-Klingenmantis',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 3, 0),
    hp: 122, atk: 36, def: 15, spd: 122, crit: 26,
    prefix: 'Blüten', suffix: 'sense',
    traits: ['Blütentarnung', 'Scharfrichter'],
    passiveName: 'Blütensensen-Konter', passiveSummary: '+15 Initiative & blitzschneller Klingenkonter', passiveType: 'counter_haste', passiveVal: 15,
    a1Name: 'Kreuzsensen-Schnitt', a1Dmg: 33,
    a2Name: 'Orchideen-Klingentanz', a2Dmg: 39, a2Heal: 18, a2Speed: 2,
    headNote: ['Dreieckiges Lauerhaupt', 'Blitzschnelle Fangreflexe hinter trügerischer Blütenpracht.'],
    dorsalNote: ['Rosa Blütenblatt-Flügel', 'Täuscht Harmlosigkeit vor, bis die Sicheln zuschlagen.'],
    limbNote: ['Gezackte Fangsensen', 'Rasiermesserscharfe Vorderarme mit höchster Krit-Präzision.'],
  },
  {
    key: 'riesenhundertfuesser',
    name: 'Blutpanzer-Hundertfüßer',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 4, 0),
    hp: 138, atk: 34, def: 19, spd: 113, crit: 18,
    prefix: 'Krabbel', suffix: 'geißel',
    traits: ['Tausendklauen', 'Ätzbiss'],
    passiveName: 'Brennende Kieferdrüsen', passiveSummary: 'Heilt 7 % LP & ätzt Angreifer bei Berührung', passiveType: 'thorn_venom', passiveVal: 14,
    a1Name: 'Giftklauen-Biss', a1Dmg: 29, a1Dot: 15,
    a2Name: 'Gliederpeitschen-Sturm', a2Dmg: 35, a2Dot: 14, a2Aoe: true,
    headNote: ['Karminrote Giftzangen', 'Gebogene Kieferklauen pumpen brennendes Nervengift.'],
    dorsalNote: ['Endlose Panzersegmente', 'Überlappende rote Schilde schlängeln sich um jeden Block.'],
    limbNote: ['Dutzende Dornenbeine', 'Überrollt die gesamte Feindreihe in einer Welle aus Stacheln.'],
  },
  {
    key: 'totenkopfmotte',
    name: 'Totenkopf-Nachtmotte',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 0, 1),
    hp: 128, atk: 32, def: 17, spd: 116, crit: 18,
    prefix: 'Nacht', suffix: 'schwinge',
    traits: ['Schlummerstaub', 'Dämmerflug'],
    passiveName: 'Flügelstaub-Zehrung', passiveSummary: '22 % Lebensraub durch seelenbetäubenden Nachtstaub', passiveType: 'soul_leech', passiveVal: 22,
    a1Name: 'Schallrüssel-Stoß', a1Dmg: 28, a1Dot: 13,
    a2Name: 'Violetter Sporensturm', a2Dmg: 33, a2Heal: 24, a2Aoe: true,
    headNote: ['Schädelmasken-Thorax', 'Gefiederte Antennen spüren Lebenswärme durch tiefsten Nebel.'],
    dorsalNote: ['Augenfleck-Samtschwingen', 'Verstreut lähmenden violetten Flügelstaub über alle Gegner.'],
    limbNote: ['Pelzige Klammerbeine', 'Lautlose Landung entzieht geschwächten Opfern Lebenskraft.'],
  },
  {
    key: 'glutvogelspinne',
    name: 'Rosthaar-Vogelspinne',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 1, 1),
    hp: 140, atk: 33, def: 20, spd: 107, crit: 19,
    prefix: 'Weber', suffix: 'fang',
    traits: ['Brennhaare', 'Fallennetz'],
    passiveName: 'Brennhaar-Salve', passiveSummary: 'Heilt 7 % LP & reizt Angreifer mit giftigen Brennhaaren', passiveType: 'thorn_venom', passiveVal: 13,
    a1Name: 'Cheliceren-Stich', a1Dmg: 29, a1Dot: 14,
    a2Name: 'Seidenfessel-Überfall', a2Dmg: 36, a2Shield: 22, a2DefBreak: 1,
    headNote: ['Achtäugige Giftkiefer', 'Dolchartige Beißwerkzeuge schlagen aus dem Hinterhalt zu.'],
    dorsalNote: ['Rostbrauner Brennhaar-Leib', 'Schleudert mikroskopische Widerhaken gegen Angreifer.'],
    limbNote: ['Acht Samt-Sprungbeine', 'Hydraulischer Beindruck ermöglicht explosionsartige Sätze.'],
  },
  {
    key: 'feuerameise',
    name: 'Feuerameisen-Zenturio',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 2, 1),
    hp: 134, atk: 34, def: 20, spd: 112, crit: 18,
    prefix: 'Säure', suffix: 'krieger',
    traits: ['Kolonie-Disziplin', 'Ameisensäure'], canBreakGate: true,
    passiveName: 'Säurepanzer-Schub', passiveSummary: '+15 % Angriffskraft & +8 % Krit im Schlachtgetümmel', passiveType: 'mutagen_surge', passiveVal: 15,
    a1Name: 'Mandibel-Scherenhieb', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Ameisensäure-Salve', a2Dmg: 36, a2Dot: 15, a2Shield: 18,
    headNote: ['Gezackte Krieger-Mandibeln', 'Aufrechter Zenturio-Kopf zerbeißt Nieten und Sehnen.'],
    dorsalNote: ['Bedorneter Rotchitin-Harnisch', 'Gehärtete Schulterdornen wie eine geschmiedete Legionärsrüstung.'],
    limbNote: ['Aufrechte Marschklauen', 'Zweibeiniger Kampfschritt kombiniert Tempo mit Wucht.'],
  },
  {
    key: 'kaiserlibelle',
    name: 'Smaragd-Kaiserlibelle',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 3, 1),
    hp: 118, atk: 33, def: 15, spd: 126, crit: 24,
    prefix: 'Libellen', suffix: 'pfeil',
    traits: ['Vierflügel-Manöver', ' Luft-Ass'],
    passiveName: ' Vierflügel-Turbine', passiveSummary: '+17 Initiative & sofortiger Ausweichkonter', passiveType: 'counter_haste', passiveVal: 17,
    a1Name: 'Smaragdpfeil-Stoß', a1Dmg: 31,
    a2Name: 'Wirbelwind-Kehrtwende', a2Dmg: 36, a2Speed: 2, a2Aoe: true,
    headNote: ['Kugelige Smaragd-Facetten', 'Erkennt jede Flugbahn mit kristallklarer Präzision.'],
    dorsalNote: ['Vier Kristall-Netzflügel', 'Schwebt, bremst und beschleunigt ohne jeden Zeitverlust.'],
    limbNote: ['Fangkorb-Krallen', 'Greift Beute mitten im rasanten Tiefflug.'],
  },
  {
    key: 'dornenassel',
    name: 'Dornenpanzer-Assel',
    race: RaceId.Insekt,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.insekt, 4, 1),
    hp: 162, atk: 29, def: 27, spd: 88, crit: 11,
    prefix: 'Kugel', suffix: 'schild',
    traits: ['Rollbollwerk', 'Stachelschale'], canBreakGate: true,
    passiveName: 'Dornenschalen-Wall', passiveSummary: '+16 % Max-LP Chitinschild zu Beginn jedes eigenen Zuges', passiveType: 'steam_shield', passiveVal: 16,
    a1Name: 'Stachelwalzen-Stoß', a1Dmg: 28, a1DefBreak: 1,
    a2Name: 'Einroll-Festung', a2Dmg: 33, a2Shield: 34,
    headNote: ['Gepanzerte Stirnkappe', 'Tief geschützter Kopf unter dicken braunen Hornplatten.'],
    dorsalNote: ['Stachelbesetzte Rückenschilde', 'Sieben vernietete Chitinbögen bilden einen lebenden Bunker.'],
    limbNote: ['Zehn Grabschaufel-Beine', 'Krallen sich unverrückbar in Stein und Aschenboden.'],
  },

  // ==========================================================================
  // 3. MECHANISCH (10 Kreaturen aus 1797033509889_9c874297.png)
  // ==========================================================================
  {
    key: 'kettenwachbot',
    name: 'Ketten-Wachautomat',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 0, 0),
    hp: 154, atk: 30, def: 24, spd: 88, crit: 12,
    prefix: 'Raupen', suffix: 'wächter',
    traits: ['Kettenlaufwerk', 'Rostpanzer'], canBreakGate: true,
    passiveName: 'Panzerketten-Schild', passiveSummary: '+15 % Max-LP Rüstungsschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 15,
    a1Name: 'Greifzangen-Klemmhieb', a1Dmg: 29, a1DefBreak: 1,
    a2Name: 'Walzen-Überfahrt', a2Dmg: 34, a2Shield: 28,
    headNote: ['Einäugige Zieloptik', 'Kastenförmiger Sensor-Turm erfasst Ziele durch Rauchwolken.'],
    dorsalNote: ['Vernieteter Zahnrad-Rumpf', 'Schwerer Roststahlkasten aus dem großen Automaten-Krieg.'],
    limbNote: [' Zwillings-Raupenketten', 'Zermalmen Trümmer und halten jeder Druckwelle stand.'],
  },
  {
    key: 'chromwaechter',
    name: 'Chrom-Wächterdroide',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 1, 0),
    hp: 138, atk: 34, def: 21, spd: 112, crit: 19,
    prefix: 'Chrom', suffix: 'droide',
    traits: ['Rotvisier', 'Präzisionsservo'],
    passiveName: 'Servo-Gegenimpuls', passiveSummary: '+14 Initiative & präziser Laservisier-Konter', passiveType: 'counter_haste', passiveVal: 14,
    a1Name: 'Stahlkanten-Schlag', a1Dmg: 31,
    a2Name: 'Rotvisier-Übertaktung', a2Dmg: 37, a2Shield: 22, a2Speed: 2,
    headNote: ['Glühendes Schlitzvisier', 'Kaltes rotes Taktik-Auge berechnet jeden Trefferwinkel.'],
    dorsalNote: ['Polierter Chrom-Brustpanzer', 'Schlanke Legierungsplatten vereinen Schutz mit Wendigkeit.'],
    limbNote: ['Bionische Laufservos', 'Menschenähnliche Gelenke ermöglichen blitzschnelle Ausfälle.'],
  },
  {
    key: 'dampfkesselkoloss',
    name: 'Hochofen-Dampfkoloss',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 2, 0),
    hp: 170, atk: 32, def: 27, spd: 84, crit: 11,
    prefix: 'Hochofen', suffix: 'koloss',
    traits: ['Dampfkessel', 'Belagerungswucht'], canBreakGate: true,
    passiveName: 'Überdruck-Kesselwand', passiveSummary: '+17 % Max-LP Dampfschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 17,
    a1Name: 'Gusseisen-Faust', a1Dmg: 31, a1DefBreak: 1,
    a2Name: 'Feuerrost-Dampfstoß', a2Dmg: 35, a2Shield: 32, a2Aoe: true,
    headNote: ['Geschlitzter Turmhelm', 'Unverwüstliche Kesselkuppel ohne offenen Schwachpunkt.'],
    dorsalNote: ['Glühender Brust-Feuerrost', 'Rauchender Schlot treibt tonnenschwere Zahnräder an.'],
    limbNote: ['Vernietete Stampfkolben', 'Jeder Schritt lässt den Boden wie ein Schmiedehammer beben.'],
  },
  {
    key: 'stahlpanther',
    name: 'Ätherkern-Stahlpanther',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 3, 0),
    hp: 128, atk: 35, def: 18, spd: 121, crit: 23,
    prefix: 'Stahl', suffix: 'panther',
    traits: ['Jagdprotokoll', 'Äthersprung'],
    passiveName: 'Jagdkern-Reflex', passiveSummary: '+16 Initiative & rasanter Klauenkonter', passiveType: 'counter_haste', passiveVal: 16,
    a1Name: 'Titanfang-Riss', a1Dmg: 32,
    a2Name: 'Zyan-Reaktorsprung', a2Dmg: 38, a2Speed: 2, a2DefBreak: 1,
    headNote: ['Klingen-Raubkatzenschädel', 'Zyan leuchtende Jagdsensoren fixieren das schwächste Ziel.'],
    dorsalNote: ['Dunkelstahl-Wirbelsegmente', 'Gleitende Panzerplatten mit eingelassenen Ätherspulen.'],
    limbNote: ['Gefederte Krallenläufe', 'Lautlose Hydraulikpfoten schlagen schneller als das Auge zu.'],
  },
  {
    key: 'einradgreifer',
    name: 'Monorad-Greifkonstrukt',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 4, 0),
    hp: 134, atk: 32, def: 19, spd: 114, crit: 17,
    prefix: ' Kreisel', suffix: 'rad',
    traits: ['Gyroskop-Balance', 'Pionierbot'], canBreakGate: true,
    passiveName: 'Gyroskop-Schildfeld', passiveSummary: '+13 % Max-LP Dampfschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 13,
    a1Name: 'Doppelzangen-Schlag', a1Dmg: 29, a1DefBreak: 1,
    a2Name: 'Vollgas-Radsturm', a2Dmg: 35, a2Shield: 20, a2Speed: 2,
    headNote: ['Doppel-Fernglasoptik', 'Schwenkbarer Späherkopf mit Funkantennen auf dem Rücken.'],
    dorsalNote: ['Messing-Gyroskopkern', 'Hält den Rumpf selbst bei schärfsten Wendemanövern stabil.'],
    limbNote: ['Schweres Stollen-Monorad', ' Überrollt Hindernisse mit unaufhaltsamer Schwungkraft.'],
  },
  {
    key: 'uhrwerkspinne',
    name: 'Messing-Uhrwerkspinne',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 0, 1),
    hp: 136, atk: 31, def: 21, spd: 108, crit: 17,
    prefix: 'Uhrwerk', suffix: 'spinne',
    traits: ['Manometer-Druck', 'Achtbein-Kletterer'],
    passiveName: 'Kugelkessel-Druckventil', passiveSummary: '+14 % Max-LP Dampfschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 14,
    a1Name: 'Messingdorn-Stich', a1Dmg: 28, a1Dot: 13,
    a2Name: 'Ventil-Dampfwolke', a2Dmg: 33, a2Shield: 26, a2Aoe: true,
    headNote: ['Vierfach-Linsenkopf', 'Feinmechanische Taster schneiden Drähte und Riemen durch.'],
    dorsalNote: ['Runder Messing-Druckkessel', 'Offenes Uhrwerk und Manometer regeln den heißen Kesseldampf.'],
    limbNote: ['Acht Nadelspitzen-Beine', 'Gelenkige Messingstelzen klettern über jede Trümmerwand.'],
  },
  {
    key: 'schaufelpanzer',
    name: 'Schlund-Schaufelpanzer',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 1, 1),
    hp: 168, atk: 33, def: 26, spd: 83, crit: 12,
    prefix: 'Räum', suffix: 'schlund',
    traits: ['Belagerungsräumer', 'Doppelschlot'], canBreakGate: true,
    passiveName: 'Räumschild-Panzerung', passiveSummary: '+16 % Max-LP Stahlschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 16,
    a1Name: 'Reißzahn-Schaufelstoß', a1Dmg: 31, a1DefBreak: 1,
    a2Name: 'Vollraupen-Durchbruch', a2Dmg: 36, a2Shield: 30, a2Aoe: true,
    headNote: ['Gezacktes Stahlmaul', 'Über dem Räumschild schnappt ein genieteter Eisenkiefer zu.'],
    dorsalNote: ['Qualmende Zwillingsschlote', 'Schwerer Lokomotivkessel schiebt unaufhaltsam vorwärts.'],
    limbNote: ['Panzerketten & Räumpflug', 'Schiebt ganze Gegnerformationen wie Geröll beiseite.'],
  },
  {
    key: 'teslaritter',
    name: 'Tesla-Spulenwächter',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 2, 1),
    hp: 148, atk: 35, def: 22, spd: 105, crit: 18,
    prefix: 'Tesla', suffix: 'spule',
    traits: ['Lichtbogen', 'Ätherkondensator'], canBreakGate: true,
    passiveName: 'Lichtbogen-Barriere', passiveSummary: 'Reinigt 1 Debuff & lädt +14 % Blitzschild pro Zug', passiveType: 'radiant_ward', passiveVal: 14,
    a1Name: 'Spulenfaust-Entladung', a1Dmg: 32,
    a2Name: 'Kettenblitz-Überladung', a2Dmg: 38, a2Shield: 24, a2Aoe: true,
    headNote: ['Isolierter Ritterhelm', 'Blau glühender Visierschlitz steuert tausend Volt Spannung.'],
    dorsalNote: ['Kupferne Schulter-Teslaspulen', 'Zuckende Lichtbögen hüllen den gesamten Harnisch ein.'],
    limbNote: ['Geerdete Stahlstiefel', 'Leiten gewaltige Blitzwellen über das gesamte Schlachtfeld.'],
  },
  {
    key: 'uhrwerkeule',
    name: 'Zahnrad-Spähereule',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 3, 1),
    hp: 128, atk: 31, def: 19, spd: 115, crit: 20,
    prefix: 'Chrono', suffix: 'eule',
    traits: ['Nachtoptik', 'Lautloses Uhrwerk'],
    passiveName: 'Präzisions-Unruh', passiveSummary: '+14 Initiative & messerscharfer Flügelkonter', passiveType: 'counter_haste', passiveVal: 14,
    a1Name: 'Messingschnabel-Stoß', a1Dmg: 29,
    a2Name: 'Klingenfeder-Schwarm', a2Dmg: 34, a2Shield: 22, a2Speed: 2,
    headNote: ['Vergrößernde Glaslinsen', 'Drehbarer Eulenkopf durchschaut jede Tarnung im Dunkeln.'],
    dorsalNote: ['Offenes Brust-Zahnradwerk', 'Feinste Messingfedern verbergen ein hochpräzises Uhrwerk.'],
    limbNote: ['Schraubgreifer-Fänge', 'Eiserne Vogelkrallen verriegeln sich unlösbar am Ziel.'],
  },
  {
    key: 'bohrmech',
    name: 'Tiefenstollen-Bohrmech',
    race: RaceId.Mechanisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.mechanisch, 4, 1),
    hp: 158, atk: 35, def: 24, spd: 92, crit: 16,
    prefix: 'Bohr', suffix: 'titan',
    traits: ['Panzerbrecher', 'Stollenkämpfer'], canBreakGate: true,
    passiveName: 'Schwerindustrie-Schild', passiveSummary: '+15 % Max-LP Stahlschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 15,
    a1Name: 'Spiralbohrer-Durchstoß', a1Dmg: 33, a1DefBreak: 1,
    a2Name: 'Stollenbrecher-beben', a2Dmg: 39, a2Shield: 26,
    headNote: ['Vergitterte Pilotenkanzel', 'Massiver Überrollkäfig im Zentrum des gelben Stahlrumpfs.'],
    dorsalNote: ['Hydraulik-Schulterblöcke', 'Gelb lackierter Industriepanzer widersteht Einstürzen.'],
    limbNote: ['Rotierender Kegelbohrer-Arm', 'Schraubt sich kompromisslos durch jede feindliche Deckung.'],
  },

  // ==========================================================================
  // 4. UNTOT (9 valide Designs aus 1797033494129_89fa6900.png + SKELETT-RITTER)
  // HINWEIS: Zelle (2,1) "Kriechende untote Schädel-Hand" ist 100 % ENTFERNT!
  // ==========================================================================
  {
    key: 'flickwerkkoloss',
    name: 'Frankenstein-Flickwerkkoloss',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 0, 0),
    hp: 166, atk: 34, def: 23, spd: 88, crit: 13,
    prefix: 'Flickwerk', suffix: 'koloss',
    traits: ['Leichennähte', 'Kettenbrecher'], canBreakGate: true,
    passiveName: 'Galvanische Zähigkeit', passiveSummary: '24 % Lebensraub & unempfindlich gegen Schmerz', passiveType: 'soul_leech', passiveVal: 24,
    a1Name: 'Kettenfaust-Schmetterer', a1Dmg: 32, a1DefBreak: 1,
    a2Name: 'Blitznaht-Raserei', a2Dmg: 38, a2Heal: 26, a2Shield: 20,
    headNote: ['Vernarbte Bolzenstirn', 'Mit Eisennägeln geflickter Riesenschädel voll stummer Wut.'],
    dorsalNote: ['Vernähter Hünen-Torso', 'Grobe Chirurgennähte vereinen die Kraft Dutzender Krieger.'],
    limbNote: ['Gesprengte Kerkerketten', 'Schwere Eisenfesseln an den Handgelenken dienen als Abrissbirne.'],
  },
  {
    key: 'skelettross',
    name: 'Geisterglut-Skelettross',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 1, 0),
    hp: 136, atk: 33, def: 18, spd: 118, crit: 17,
    prefix: 'Gruft', suffix: 'ross',
    traits: ['Geistergalopp', 'Seelenflamme'],
    passiveName: 'Nachtmahr-Zehrung', passiveSummary: '23 % Lebensraub bei jedem geisterhaften Ansturm', passiveType: 'soul_leech', passiveVal: 23,
    a1Name: 'Knochenhuf-Ansturm', a1Dmg: 30, a1Dot: 12,
    a2Name: 'Geistermähnen-Sturm', a2Dmg: 36, a2Heal: 22, a2Speed: 2,
    headNote: ['Gepanzerter Rossschädel', 'Eisernes Stirnschild über kalt lodernden Zyan-Augenhöhlen.'],
    dorsalNote: ['Verwitterter Kriegssattel', 'Ätherische blaue Seelenflammen wehen statt einer Mähne.'],
    limbNote: ['Funkensprühende Knochenhufe', 'Unermüdliche Galoppläufe tragen den Tod in die Feindreihe.'],
  },
  {
    key: 'seuchenzombie',
    name: 'Ketten-Seuchenzombie',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 2, 0),
    hp: 146, atk: 31, def: 19, spd: 91, crit: 14,
    prefix: 'Seuchen', suffix: 'wandler',
    traits: ['Leichengift', 'Rastloser Hunger'],
    passiveName: 'Gruftfieber-Ansteckung', passiveSummary: 'Heilt 8 % LP & überträgt Seuchenbrand bei Kontakt', passiveType: 'thorn_venom', passiveVal: 14,
    a1Name: 'Faulklauen-Griff', a1Dmg: 28, a1Dot: 15,
    a2Name: 'Seuchenbiss-Gier', a2Dmg: 35, a2Heal: 28, a2Dot: 14,
    headNote: ['Hohlwangiger Hungerblick', 'Bleiche Augen starren unersättlich auf warmes Leben.'],
    dorsalNote: ['Offener Rippenkorb', 'Zerfetztes Gewand entblößt von Dämonenblut gezeichnete Knochen.'],
    limbNote: ['Schleifende Fußfesseln', 'Rostige Ketten hindern seinen unaufhaltsamen Vormarsch nicht.'],
  },
  {
    key: 'lichnekromant',
    name: 'Erz-Lichnekromant',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 3, 0),
    hp: 132, atk: 37, def: 18, spd: 109, crit: 21,
    prefix: 'Lich', suffix: 'fürst',
    traits: ['Seelenmagie', 'Todesfürst'],
    passiveName: 'Phylakterium-Entzug', passiveSummary: '27 % Lebensraub durch kreisende Seelenschädel', passiveType: 'soul_leech', passiveVal: 27,
    a1Name: 'Seelenkristall-Strahl', a1Dmg: 32, a1Dot: 14,
    a2Name: 'Totenbeschwörer-Ernte', a2Dmg: 39, a2Heal: 25, a2Aoe: true,
    headNote: ['Kapuzengekrönter Lichschädel', 'Eiskaltes Zyanfeuer brennt unter der dunklen Erzmagier-Kapuze.'],
    dorsalNote: ['Kreisende Geisterschädel', 'Schwebende Seelenlichter nähren das violette Totengewand.'],
    limbNote: ['Kristallener Seelenstab', 'Kanalisiert vernichtende Wellen kalter Grabesenergie.'],
  },
  {
    key: 'sensenlaeufer',
    name: 'Knochen-Sensenläufer',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 4, 0),
    hp: 128, atk: 36, def: 16, spd: 119, crit: 24,
    prefix: 'Sensen', suffix: 'gerippe',
    traits: ['Vierfach-Klinge', 'Knochensturm'],
    passiveName: 'Knochensensen-Wirbel', passiveSummary: '+15 Initiative & blutiger Sensenkonter', passiveType: 'counter_haste', passiveVal: 15,
    a1Name: 'Viersensen-Kreuzschnitt', a1Dmg: 33,
    a2Name: 'Schädelhorn-Hinrichtung', a2Dmg: 40, a2Heal: 20, a2DefBreak: 1,
    headNote: ['Gehörnter Dämonenschädel', 'Zeugnis der ersten Vermischung von Dämonen und Sterblichen.'],
    dorsalNote: ['Vierarmiges Sensengerüst', 'Aus den Schulterblättern ragen geschärfte Knochensicheln.'],
    limbNote: ['Sprung-Raubtierklauen', 'Einbeiniger Knochensprung schlägt aus unberechenbarem Winkel.'],
  },
  {
    key: 'geistersarg',
    name: 'Wandelnder Geistersarg',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 0, 1),
    hp: 164, atk: 30, def: 26, spd: 86, crit: 12,
    prefix: 'Sarg', suffix: 'wächter',
    traits: ['Eichenbollwerk', 'Seelenkerker'], canBreakGate: true,
    passiveName: 'Gruftdeckel-Barriere', passiveSummary: '+16 % Max-LP Geisterschild bei jedem eigenen Zugstart', passiveType: 'steam_shield', passiveVal: 16,
    a1Name: 'Eisenbeschlag-Rammstoß', a1Dmg: 29, a1DefBreak: 1,
    a2Name: 'Sargspalt-Seelenstrom', a2Dmg: 34, a2Heal: 22, a2Shield: 28,
    headNote: ['Vernagelter Eichendeckel', 'Aus den Holzspalten quillt unheimliches blaues Geisterlicht.'],
    dorsalNote: ['Eisenbeschlagener Totenschrein', 'Schließt ruhelose Seelen hinter schwerem Beschlag ein.'],
    limbNote: ['Skelettierte Trägerarme', 'Knochige Glieder tragen den eigenen Sarg in die Schlacht.'],
  },
  {
    key: 'kettenbanshee',
    name: 'Ketten-Klagebanshee',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 1, 1),
    hp: 124, atk: 35, def: 16, spd: 117, crit: 21,
    prefix: 'Klage', suffix: 'geist',
    traits: ['Körperlose Kälte', 'Todesschrei'],
    passiveName: 'Wehklagen-Zehrung', passiveSummary: '26 % Lebensraub & eisige Geisterkälte', passiveType: 'soul_leech', passiveVal: 26,
    a1Name: 'Markerschütternder Schrei', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Kettensturm-Wehklage', a2Dmg: 37, a2Dot: 14, a2Aoe: true,
    headNote: ['Schreiendes Geisterantlitz', 'Ihr Klagelied lässt Blut gefrieren und Rüstungen bersten.'],
    dorsalNote: ['Schwebende Bußketten', 'Rasselnde Eisenketten schwingen schwerelos im Ätherwind.'],
    limbNote: ['Nebelschleier-Saum', 'Gleitet lautlos über Dornen, Schlamm und Trümmer hinweg.'],
  },
  {
    key: 'skelettritter',
    name: 'Skelett-Ritter',
    race: RaceId.Untot,
    imageUrl: SPRITE_ASSETS.skelettRitter,
    hp: 152, atk: 34, def: 24, spd: 99, crit: 17,
    prefix: 'Gruft', suffix: 'ritter',
    traits: ['Schwurklinge', 'Greifenschild'], canBreakGate: true,
    passiveName: 'Untoter Schildschwur', passiveSummary: '+14 % Max-LP Knochenschild & ewige Wachsamkeit pro Zug', passiveType: 'steam_shield', passiveVal: 14,
    a1Name: 'Schartenklingen-Hieb', a1Dmg: 31, a1DefBreak: 1,
    a2Name: 'Greifenschild-Bastion', a2Dmg: 36, a2Heal: 20, a2Shield: 28,
    headNote: ['Gehörnter Roststahl-Helm', 'Zyan lodernde Ritteraugen wachen seit dem ersten Dämonenfall.'],
    dorsalNote: ['Verwitterter Plattenharnisch', 'Rostiges Kettenhemd und zerschlissener Mantel trotzen jedem Pfeil.'],
    limbNote: ['Greifenschild & Breitschwert', 'Vereint unerschütterliche Parade mit wuchtigen Schwerthieben.'],
  },
  {
    key: 'pharaonenmumie',
    name: 'Pharaonen-Grabmumie',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 3, 1),
    hp: 144, atk: 34, def: 21, spd: 102, crit: 18,
    prefix: 'Pharao', suffix: 'fluch',
    traits: ['Königsfluch', 'Chepesch-Klinge'],
    passiveName: 'Fluchbinden-Entzug', passiveSummary: '24 % Lebensraub durch uralte Grabesflüche', passiveType: 'soul_leech', passiveVal: 24,
    a1Name: 'Chepesch-Sichelschlag', a1Dmg: 31, a1Dot: 13,
    a2Name: 'Sandfluch des Königs', a2Dmg: 36, a2Heal: 22, a2Aoe: true,
    headNote: ['Goldene Totenmaske', 'Königlicher Nemes-Kopfschmuck strahlt gebieterische Macht aus.'],
    dorsalNote: ['Geweihte Leinenbinden', 'Mit Fluchrunen getränkte Bandagen konservieren ewige Stärke.'],
    limbNote: ['Bronzenes Chepesch-Schwert', 'Geschwungene Sichelklinge richtet Grabräuber gnadenlos.'],
  },
  {
    key: 'skelettzerberus',
    name: 'Dreiköpfiger Skelett-Zerberus',
    race: RaceId.Untot,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.untot, 4, 1),
    hp: 148, atk: 36, def: 19, spd: 113, crit: 22,
    prefix: 'Zerberus', suffix: 'fang',
    traits: ['Dreifach-Biss', 'Gruftwächter'],
    passiveName: 'Dreikopf-Blutdurst', passiveSummary: '25 % Lebensraub durch drei gleichzeitig schnappende Kiefer', passiveType: 'soul_leech', passiveVal: 25,
    a1Name: 'Dreifach-Schädelbiss', a1Dmg: 33, a1Dot: 13,
    a2Name: 'Unterwelt-Meuteheulen', a2Dmg: 39, a2Heal: 24, a2Speed: 2,
    headNote: ['Drei Geisterwolf-Schädel', 'Sechs zyan glühende Augen lassen keinem Ziel ein Entkommen.'],
    dorsalNote: ['Gebleichter Rippenkamm', 'Drei Wirbelsäulen laufen in einem kräftigen Raubtierrumpf zusammen.'],
    limbNote: ['Skelettierte Hetzpranken', 'Jagt mit unermüdlicher Ausdauer durch Ruinen und Grüfte.'],
  },

  // ==========================================================================
  // 5. PFLANZLICH (10 Kreaturen aus 1797033504587_e8b02ac3.png)
  // ==========================================================================
  {
    key: 'baumhirt',
    name: 'Uralter Eichen-Baumhirt',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 0, 0),
    hp: 172, atk: 31, def: 27, spd: 82, crit: 11,
    prefix: 'Eichen', suffix: 'hirt',
    traits: ['Urwald-Bollwerk', 'Tiefenwurzel'], canBreakGate: true,
    passiveName: 'Herzholz-Erneuerung', passiveSummary: 'Regeneriert 12 % Max-LP zu Beginn jedes eigenen Zuges', passiveType: 'regen_spore', passiveVal: 12,
    a1Name: 'Astkeulen-Schwung', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Wurzelwall-Segen', a2Dmg: 33, a2Heal: 28, a2Shield: 26,
    headNote: ['Bärtiges Borkenantlitz', 'Jahrtausendealte Weisheit blickt aus bernsteinfarbenen Augen.'],
    dorsalNote: ['Ausladende Blätterkrone', 'Dichtes Eichenlaub spendet dem gesamten Forst neue Kraft.'],
    limbNote: ['Verwurzelte Stammbeine', 'Unerschütterliche Wurzelfüße brechen selbst Steinmauern auf.'],
  },
  {
    key: 'klingenholzlaeufer',
    name: 'Dornenklingen-Waldläufer',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 1, 0),
    hp: 130, atk: 34, def: 18, spd: 114, crit: 20,
    prefix: 'Rinden', suffix: 'klinge',
    traits: ['Hartholzklinge', 'Waldschatten'],
    passiveName: 'Dornenparade', passiveSummary: '+14 Initiative & blitzschneller Holzschwert-Konter', passiveType: 'counter_haste', passiveVal: 14,
    a1Name: 'Eisenholz-Schwertstreich', a1Dmg: 31,
    a2Name: 'Rankenklingen-Wirbel', a2Dmg: 37, a2Heal: 20, a2Speed: 2,
    headNote: ['Gezackte Astkrone', 'Leuchtende Bernsteinaugen in einer schlanken Hartholzmaske.'],
    dorsalNote: ['Verflochtene Jungtriebe', 'Lebendige Ranken heilen Schnitte noch während des Kampfes.'],
    limbNote: ['Gewachsenes Dornenschwert', 'Klinge aus verdichtetem Kernholz schneidet so scharf wie Stahl.'],
  },
  {
    key: 'dornenrosenbestie',
    name: 'Blutrosen-Dornenbestie',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 2, 0),
    hp: 144, atk: 35, def: 20, spd: 105, crit: 19,
    prefix: 'Rosen', suffix: 'dorn',
    traits: ['Blutdornen', 'Rankenwut'],
    passiveName: 'Blutrosen-Widerhaken', passiveSummary: 'Heilt 8 % LP & reißt blutige Dornenwunden bei Kontakt', passiveType: 'thorn_venom', passiveVal: 15,
    a1Name: 'Dornenklauen-Riss', a1Dmg: 30, a1Dot: 15,
    a2Name: 'Purpurblüten-Sturm', a2Dmg: 37, a2Heal: 24, a2Aoe: true,
    headNote: ['Knurrender Wurzelrachen', 'Glühende Augen hinter einem Geflecht aus scharfen Stacheln.'],
    dorsalNote: ['Blühende Purpurrosen', 'Karmesinrote Blüten nähren sich von vergossener Lebenskraft.'],
    limbNote: ['Peitschende Dornenpranken', 'Lange Rankenklauen zerfetzen feindliche Schilde.'],
  },
  {
    key: 'venushydra',
    name: 'Dreiköpfige Venus-Hydra',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 3, 0),
    hp: 142, atk: 34, def: 19, spd: 103, crit: 18,
    prefix: 'Hydra', suffix: 'kelch',
    traits: ['Dreifach-Schlund', 'Ätzsaft'],
    passiveName: 'Verdauungssaft-Sporen', passiveSummary: 'Heilt 8 % LP & verätzt Angreifer mit Säurenektar', passiveType: 'thorn_venom', passiveVal: 14,
    a1Name: 'Dreifach-Schnappbiss', a1Dmg: 30, a1Dot: 15,
    a2Name: 'Säurenektar-Schauer', a2Dmg: 36, a2Heal: 24, a2Dot: 14, a2Aoe: true,
    headNote: ['Drei Fangblatt-Mäuler', 'Tropfende Zahnkelche schnappen aus drei Richtungen zugleich.'],
    dorsalNote: ['Elastische Schlingstängel', 'Wachsen nach Treffern mit unheimlicher Geschwindigkeit nach.'],
    limbNote: ['Kriechendes Wurzelgeflecht', 'Schlingt sich über den Boden und fesselt unachtsame Beute.'],
  },
  {
    key: 'kaktusbollwerk',
    name: 'Stachel-Kaktusbollwerk',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 4, 0),
    hp: 164, atk: 31, def: 26, spd: 85, crit: 13,
    prefix: 'Kaktus', suffix: 'wall',
    traits: ['Stachelhaut', 'Wasserspeicher'], canBreakGate: true,
    passiveName: 'Tausend-Nadel-Panzer', passiveSummary: 'Heilt 8 % LP & spickt Angreifer mit Kaktusnadeln', passiveType: 'thorn_venom', passiveVal: 16,
    a1Name: 'Dornenfaust-Hieb', a1Dmg: 30,
    a2Name: 'Nadelsalve & Blütenkraft', a2Dmg: 34, a2Heal: 24, a2Shield: 26, a2Aoe: true,
    headNote: ['Goldene Scheitelblüten', 'Leuchtende Wüstenblüten sammeln Sonnenkraft für Heilung.'],
    dorsalNote: ['Gerippter Sukkulenten-Rumpf', 'Speichert enorme Vitalreserven hinter hunderten Stacheln.'],
    limbNote: ['Stachelbewehrte Säulenarme', 'Jeder Faustschlag hinterlässt schmerzhafte Widerhaken.'],
  },
  {
    key: 'herbstgeweihhirsch',
    name: 'Herbstlaub-Geweihwächter',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 0, 1),
    hp: 138, atk: 32, def: 19, spd: 113, crit: 18,
    prefix: 'Herbst', suffix: 'geweih',
    traits: ['Waldadel', 'Laubsturm'],
    passiveName: 'Herbstwind-Segen', passiveSummary: 'Regeneriert 11 % Max-LP zu Beginn jedes eigenen Zuges', passiveType: 'regen_spore', passiveVal: 11,
    a1Name: 'Astgeweih-Stoß', a1Dmg: 30,
    a2Name: 'Goldlaub-Erneuerung', a2Dmg: 34, a2Heal: 28, a2Speed: 2,
    headNote: ['Rotgoldenes Astgeweih', 'Majestätische Baumkrone aus leuchtendem Herbstlaub.'],
    dorsalNote: ['Geschmeidiger Wurzelkörper', 'Verwachsenes Edelholz gleitet anmutig durch das Unterholz.'],
    limbNote: ['Federnde Hartholzhufe', 'Tragen den Wächter geschwind über Gräben und Ruinen.'],
  },
  {
    key: 'sporenmyzelgolem',
    name: 'Leuchtsporen-Pilzgolem',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 1, 1),
    hp: 156, atk: 31, def: 23, spd: 91, crit: 14,
    prefix: 'Myzel', suffix: 'golem',
    traits: ['Äthersporen', 'Schwammrüstung'],
    passiveName: 'Biolumineszenter Nebel', passiveSummary: 'Heilt 8 % LP & hüllt Angreifer in halluzinogene Sporen', passiveType: 'thorn_venom', passiveVal: 14,
    a1Name: 'Myzelfaust-Stoß', a1Dmg: 28, a1Dot: 14,
    a2Name: 'Leuchtsporen-Explosion', a2Dmg: 33, a2Heal: 28, a2Shield: 22, a2Aoe: true,
    headNote: ['Violetter Leuchtpilz-Hut', 'Unter den Lamellen rieselt schimmernder Zyan-Sporenstaub.'],
    dorsalNote: ['Dämpfender Pilzstiel-Torso', 'Elastisches Myzelgewebe absorbiert Wucht wie ein Puffer.'],
    limbNote: ['Kristallbewachsene Pranken', 'Verbreiten heilende und betäubende Sporenteppiche.'],
  },
  {
    key: 'schreialraune',
    name: 'Kreischende Wurzel-Alraune',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 2, 1),
    hp: 126, atk: 33, def: 17, spd: 110, crit: 20,
    prefix: 'Alraun', suffix: 'schrei',
    traits: ['Schallschrei', 'Erdwurzel'],
    passiveName: 'Wurzelschrei-Schock', passiveSummary: '+13 Initiative & betäubender Kreischkonter', passiveType: 'counter_haste', passiveVal: 13,
    a1Name: 'Trommelfell-Kreischen', a1Dmg: 29, a1DefBreak: 1,
    a2Name: 'Alraunen-Panikwelle', a2Dmg: 35, a2Dot: 13, a2Aoe: true,
    headNote: ['Blättergekrönter Schreikopf', 'Entfesselt ohrenbetäubende Schallwellen aus der Erdhöhle.'],
    dorsalNote: ['Knolliger Wurzelbauch', 'Zähe Knollenhaut steckt selbst wuchtige Fußtritte weg.'],
    limbNote: ['Grabende Wurzelfinger', 'Ziehen die Alraune blitzschnell in neue Deckung.'],
  },
  {
    key: 'trauerweidenwicht',
    name: 'Trauerweiden-Moorgeist',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 3, 1),
    hp: 148, atk: 32, def: 21, spd: 97, crit: 15,
    prefix: 'Weiden', suffix: 'schleier',
    traits: ['Moorschleier', 'Seelenholz'],
    passiveName: 'Tauweiden-Heilung', passiveSummary: 'Regeneriert 11 % Max-LP & reinigt durch sanften Moortau', passiveType: 'regen_spore', passiveVal: 11,
    a1Name: 'Peitschenzweige', a1Dmg: 28, a1Dot: 13,
    a2Name: 'Moornebel-Umarmung', a2Dmg: 34, a2Heal: 30, a2Aoe: true,
    headNote: ['Hohlleuchtende Astaugen', 'Stilles Leuchten hinter einem Vorhang hängender Weidenruten.'],
    dorsalNote: ['Wallender Zweigeschleier', 'Fängt Geschosse im dichten Vorhang grüner Hängezweige ab.'],
    limbNote: ['Schleichende Sumpfwurzeln', 'Entziehen dem feuchten Boden stetig frische Lebenskraft.'],
  },
  {
    key: 'rafflesiaschlund',
    name: 'Rafflesia-Sporenschlund',
    race: RaceId.Pflanzlich,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.pflanzlich, 4, 1),
    hp: 154, atk: 34, def: 22, spd: 94, crit: 16,
    prefix: 'Aasblüten', suffix: 'schlund',
    traits: ['Miasma-Kelch', 'Schlingranken'],
    passiveName: 'Rafflesia-Miasma', passiveSummary: 'Heilt 8 % LP & hüllt Angreifer in ätzenden Blütennebel', passiveType: 'thorn_venom', passiveVal: 15,
    a1Name: 'Rankenklauen-Peitsche', a1Dmg: 29, a1Dot: 15,
    a2Name: 'Riesenkelch-Ausbruch', a2Dmg: 36, a2Heal: 24, a2Dot: 15, a2Aoe: true,
    headNote: ['Riesige Aasblüten-Krone', 'Fünf gefleckte Blütenblätter umrahmen einen tiefen Sporenrachen.'],
    dorsalNote: ['Verschlungener Rankentorso', 'Dicke grüne Schlingpflanzen formen muskulöse Schultern.'],
    limbNote: ['Rote Wurzelgreifer', 'Packen Feinde und ziehen sie direkt in die Giftwolke.'],
  },

  // ==========================================================================
  // 6. BIOHACKED (10 Kreaturen aus 1797033501486_c47b472c.png)
  // ==========================================================================
  {
    key: 'serumkoloss',
    name: 'Ampullen-Serumkoloss',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 0, 0),
    hp: 168, atk: 36, def: 23, spd: 93, crit: 16,
    prefix: 'Serum', suffix: 'hüne',
    traits: ['Überdosis-Kraft', 'Brecherfaust'], canBreakGate: true,
    passiveName: 'Reaktor-Adrenalin', passiveSummary: '+18 % Angriffskraft & +8 % Krit durch Rückenampullen', passiveType: 'mutagen_surge', passiveVal: 18,
    a1Name: 'Mutantenfaust-Kracher', a1Dmg: 33, a1DefBreak: 1,
    a2Name: 'Vollserum-Überladung', a2Dmg: 39, a2Heal: 24, a2Shield: 24,
    headNote: ['Verzerrte Mutantenstirn', 'Grün glühende Wutaugen unter vernähter Alchemisten-Haut.'],
    dorsalNote: ['Sechs Rücken-Glaskolben', 'Schwarze Druckschläuche pumpen rohes Mutagen in die Muskeln.'],
    limbNote: ['Überwachsene Brecherarme', 'Zerschmettern Beton und Rüstungen mit bloßer Faust.'],
  },
  {
    key: 'laborraptor',
    name: 'Spleiß-Laborraptor',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 1, 0),
    hp: 132, atk: 36, def: 17, spd: 121, crit: 23,
    prefix: 'Spleiß', suffix: 'raptor',
    traits: ['Sichelkralle', 'Jagdserum'],
    passiveName: 'Raptor-Neuroschub', passiveSummary: '+16 Initiative & giftiger Sichelkrallen-Konter', passiveType: 'counter_haste', passiveVal: 16,
    a1Name: 'Sägezahn-Hetzerbiss', a1Dmg: 31, a1Dot: 14,
    a2Name: 'Serum-Sprungangriff', a2Dmg: 38, a2Speed: 2, a2DefBreak: 1,
    headNote: ['Implantierter Reptilienschädel', 'Schädelbuchse speist Kampfreize direkt in das Raubtierhirn.'],
    dorsalNote: ['Satteltank-Injektoren', 'Zwei leuchtende Reagenzflaschen befeuern jeden Sprint.'],
    limbNote: ['Aufstellbare Sichelzehen', 'Schlitzen Rüstungsnähte im vollen Lauf präzise auf.'],
  },
  {
    key: 'hirnglasdrohne',
    name: 'Kortexglas-Schwebedrohne',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 2, 0),
    hp: 130, atk: 35, def: 19, spd: 113, crit: 21,
    prefix: 'Kortex', suffix: 'sphäre',
    traits: ['Telekinese-Puls', 'Schwebekuppel'],
    passiveName: 'Synapsen-Übertaktung', passiveSummary: '+17 % Angriffskraft & +8 % Krit durch Kortexresonanz', passiveType: 'mutagen_surge', passiveVal: 17,
    a1Name: 'Injektornadel-Stich', a1Dmg: 30, a1Dot: 15,
    a2Name: 'Psionische Serumwelle', a2Dmg: 36, a2Shield: 26, a2Aoe: true,
    headNote: ['Überdimensioniertes Großhirn', 'Schwimmt hellwach in smaragdgrüner Nährlösung unter Panzerglas.'],
    dorsalNote: ['Kupferne Lebenserhaltung', 'Bronzeringe und Schläuche halten die Kortexsphäre in der Schwebe.'],
    limbNote: ['Schwebende Spritzen-Tentakel', 'Mechanische Greifkabel injizieren Toxin aus der Luft.'],
  },
  {
    key: 'mutagengorilla',
    name: 'Mutagen-Prankengorilla',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 3, 0),
    hp: 162, atk: 35, def: 22, spd: 98, crit: 17,
    prefix: 'Mutagen', suffix: 'affe',
    traits: ['Adernglut', 'Belagerungswucht'], canBreakGate: true,
    passiveName: 'Pulsierende Serumadern', passiveSummary: '+16 % Angriffskraft & +8 % Krit durch grüne Adernglut', passiveType: 'mutagen_surge', passiveVal: 16,
    a1Name: 'Injektorfaust-Hieb', a1Dmg: 32, a1Dot: 13,
    a2Name: 'Reaktor-Bodenkracher', a2Dmg: 38, a2Shield: 24, a2Aoe: true,
    headNote: ['Brüllender Primatenkiefer', 'Smaragdgrün leuchtende Adern durchziehen Nacken und Stirn.'],
    dorsalNote: ['Angeschnallter Rückentank', 'Versorgt beide Unterarm-Zylinder ununterbrochen mit Serum.'],
    limbNote: ['Armmanschetten-Kolben', 'Verstärken jeden Prankenschlag mit chemischem Überdruck.'],
  },
  {
    key: 'injektormantis',
    name: 'Kanülen-Injektormantis',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 4, 0),
    hp: 124, atk: 37, def: 15, spd: 123, crit: 25,
    prefix: 'Kanülen', suffix: 'mantis',
    traits: ['Doppelspritze', 'Chitin-Spleißung'],
    passiveName: 'Neurotoxin-Reflex', passiveSummary: '+16 Initiative & blitzschneller Kanülenkonter', passiveType: 'counter_haste', passiveVal: 16,
    a1Name: 'Doppelkanülen-Einstich', a1Dmg: 31, a1Dot: 16,
    a2Name: 'Letale Überdosis', a2Dmg: 39, a2Heal: 18, a2Speed: 2,
    headNote: ['Kaltblütige Labor-Facetten', 'Chirurgisch geschärfter Blick für ungeschützte Adern.'],
    dorsalNote: ['Schlauchgespeiste Flügeldecken', 'Rückenampullen leiten frisches Gift direkt in die Fangarme.'],
    limbNote: ['Riesenspritzen-Vorderarme', 'Statt Klauen tragen die Sicheln tödliche Hochdruck-Kanülen.'],
  },
  {
    key: 'seuchenratte',
    name: 'Gasmasken-Seuchenratte',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 0, 1),
    hp: 128, atk: 33, def: 17, spd: 118, crit: 21,
    prefix: 'Masken', suffix: 'ratte',
    traits: ['Giftnebel-Immun', 'Alchemie-Saboteur'],
    passiveName: 'Filter-Immunität', passiveSummary: 'Heilt 7 % LP & versprüht Ätzgas gegen Angreifer', passiveType: 'thorn_venom', passiveVal: 14,
    a1Name: 'Giftspritzen-Stich', a1Dmg: 28, a1Dot: 16,
    a2Name: 'Seuchenkolben-Wurf', a2Dmg: 34, a2Dot: 16, a2Aoe: true,
    headNote: ['Vernietete Ledergasmaske', 'Grüne Filtergläser schützen vor den eigenen Giftwolken.'],
    dorsalNote: ['Tragbarer Giftkessel-Rucksack', 'Drei brodelnde Phiole-Schornsteine mischen neues Toxin.'],
    limbNote: ['Flinke Kanal-Krallen', 'Huscht mit gezückter Injektionsspritze zwischen Deckungen.'],
  },
  {
    key: 'alchemiekroete',
    name: 'Tankkolben-Alchemiekröte',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 1, 1),
    hp: 160, atk: 31, def: 24, spd: 87, crit: 13,
    prefix: 'Kolben', suffix: 'kröte',
    traits: ['Säureblase', 'Schleimschild'],
    passiveName: 'Brodelnde Rückenkuppel', passiveSummary: 'Heilt 8 % LP & verätzt Angreifer mit Säureschleim', passiveType: 'thorn_venom', passiveVal: 15,
    a1Name: 'Ätzzungen-Schlag', a1Dmg: 28, a1Dot: 15,
    a2Name: 'Glastank-Säureschwall', a2Dmg: 34, a2Heal: 24, a2Shield: 24, a2Aoe: true,
    headNote: ['Träge Goldaugen-Schnauze', 'Unscheinbarer Blick verbirgt einen Hochdruck-Säureschlund.'],
    dorsalNote: ['Riesige Rücken-Glaskuppel', 'Manometer überwachen die giftgrün blubbernde Alchemiebrühe.'],
    limbNote: ['Gepolsterte Sprungschenkel', 'Dämpfen Rückstoß und Landung des schweren Chemietanks.'],
  },
  {
    key: 'serumhund',
    name: 'Vernähter Serum-Spürhund',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 2, 1),
    hp: 138, atk: 34, def: 18, spd: 115, crit: 19,
    prefix: 'Naht', suffix: 'hetzer',
    traits: ['Blutwitterung', 'Kult-Meute'],
    passiveName: 'Serum-Jagdrausch', passiveSummary: '+16 % Angriffskraft & +8 % Krit auf gehetzte Ziele', passiveType: 'mutagen_surge', passiveVal: 16,
    a1Name: 'Geifernder Reißbiss', a1Dmg: 30, a1Dot: 14,
    a2Name: 'Schlauchpuls-Hetze', a2Dmg: 37, a2Heal: 20, a2Speed: 2,
    headNote: ['Säuregeifernde Fangzähne', 'Kupierte Spürhundohren und vernähte Flanken aus den Kult-Laboren.'],
    dorsalNote: ['Flanken-Ampullengurt', 'Leuchtende grüne Leitungen speisen Nacken und Hinterläufe.'],
    limbNote: ['Sehnige Hetzläufe', 'Überbrücken jede Distanz zum Ziel in einem einzigen Satz.'],
  },
  {
    key: 'biomechspringer',
    name: 'Reaktor-Biospringer',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 3, 1),
    hp: 136, atk: 35, def: 19, spd: 117, crit: 20,
    prefix: 'Bio', suffix: 'springer',
    traits: ['Kyber-Spleißung', 'Sprungkolben'], canBreakGate: true,
    passiveName: 'Biokern-Überdruck', passiveSummary: '+16 % Angriffskraft & +8 % Krit durch Bauch-Reaktor', passiveType: 'mutagen_surge', passiveVal: 16,
    a1Name: 'Zangenkanülen-Stoß', a1Dmg: 31, a1Dot: 13,
    a2Name: 'Kolbenbein-Einschlag', a2Dmg: 38, a2Shield: 20, a2Speed: 2,
    headNote: ['Kopfloser Fleisch-Reaktor', 'Sensoren sitzen direkt im vernähten organischen Brustgehäuse.'],
    dorsalNote: ['Schräger Nacken-Serumzylinder', 'Versorgt Fleisch und Stahl gleichzeitig mit Energie.'],
    limbNote: ['Gefederte Stahl-Sprungläufe', 'Mechanische Raubvogelbeine treffen mit enormer Fallwucht.'],
  },
  {
    key: 'saeureschleim',
    name: 'Ätzschleim-Homunkulus',
    race: RaceId.Biohacked,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.biohacked, 4, 1),
    hp: 158, atk: 32, def: 23, spd: 90, crit: 14,
    prefix: 'Schleim', suffix: 'wandler',
    traits: ['Amorpher Körper', 'Rüstungsschmelze'],
    passiveName: 'Ätzende Gallerthülle', passiveSummary: 'Heilt 9 % LP & schmilzt Waffen bei jedem Nahkampftreffer', passiveType: 'thorn_venom', passiveVal: 16,
    a1Name: 'Säureklauen-Schwall', a1Dmg: 29, a1Dot: 14, a1DefBreak: 1,
    a2Name: 'Zellteilungs-Regeneration', a2Dmg: 33, a2Heal: 32, a2Shield: 18,
    headNote: ['Hohle Gallert-Augen', 'Durchscheinender Schleimkopf ohne verwundbare Organe.'],
    dorsalNote: ['Eingeschmolzener Reaktorkern', 'Im Inneren des Gelees schwimmen Pumpen, Schläuche und Ampullen.'],
    limbNote: ['Zerfließende Säurearme', 'Umschließen Schilde und lösen selbst dicken Panzerstahl auf.'],
  },

  // ==========================================================================
  // 7. HIMMLISCH (10 Kreaturen aus 1797033489840_22511d02.png)
  // ==========================================================================
  {
    key: 'ophanimthron',
    name: 'Ophanim-Thronring',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 0, 0),
    hp: 156, atk: 35, def: 24, spd: 112, crit: 19,
    prefix: 'Ophanim', suffix: 'ring',
    traits: ['Allsehende Ringe', 'Ur-Relikt'],
    passiveName: 'Dreiring-Läuterung', passiveSummary: 'Reinigt 1 Debuff pro Zug & gewährt +15 % Lichtbarriere', passiveType: 'radiant_ward', passiveVal: 15,
    a1Name: 'Runenring-Lichtstrahl', a1Dmg: 32,
    a2Name: 'Sechsschwingen-Offenbarung', a2Dmg: 37, a2Heal: 20, a2Shield: 28, a2Aoe: true,
    headNote: ['Schwebendes Saphirherz', 'Kristallkern im Schnittpunkt dreier goldener Runenringe.'],
    dorsalNote: ['Gravierte Himmelsreifen', 'Mit Augen und heiligen Zeichen besetzte Ringe rotieren ewig.'],
    limbNote: ['Sechs Elfenbeinschwingen', 'Tragen das Reliktwesen erhaben über jede irdische Verderbnis.'],
  },
  {
    key: 'kronenloewe',
    name: 'Geflügelter Kronenlöwe',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 1, 0),
    hp: 158, atk: 35, def: 23, spd: 108, crit: 18,
    prefix: 'Kronen', suffix: 'löwe',
    traits: ['Königsmähne', 'Himmelssturm'], canBreakGate: true,
    passiveName: 'Königliche Lichtkrone', passiveSummary: 'Reinigt 1 Debuff & gewährt +13 % goldene Barriere pro Zug', passiveType: 'radiant_ward', passiveVal: 13,
    a1Name: 'Lichtpranken-Streich', a1Dmg: 32,
    a2Name: 'Sonnengebrüll der Gnade', a2Dmg: 37, a2Heal: 22, a2Shield: 24, a2Aoe: true,
    headNote: ['Schwebende Sternenkrone', 'Goldener Heiligenschein über geflochtener weißer Löwenmähne.'],
    dorsalNote: ['Weite Seraph-Schwingen', 'Strahlende Federflügel tragen den Wächterlöwen in die Schlacht.'],
    limbNote: ['Goldgeschiente Löwenpranken', 'Jeder Prankenhieb brennt finstere Flüche aus dem Boden.'],
  },
  {
    key: 'erzengelklinge',
    name: 'Erzengel-Schwertwächter',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 2, 0),
    hp: 154, atk: 37, def: 23, spd: 113, crit: 21,
    prefix: 'Erzengel', suffix: 'klinge',
    traits: ['Sonnenklinge', 'Abtrünnigen-Erbe'], canBreakGate: true,
    passiveName: 'Schild der Abtrünnigen', passiveSummary: 'Reinigt 1 Debuff & hüllt sich in +14 % Lichtschild', passiveType: 'radiant_ward', passiveVal: 14,
    a1Name: 'Flammenschwert-Richtspruch', a1Dmg: 34,
    a2Name: 'Vierschwingen-Himmelssturz', a2Dmg: 40, a2Shield: 26, a2Aoe: true,
    headNote: ['Verhüllte Richter-Kapuze', 'Kein Sterblicher erblickt das Antlitz unter dem goldenen Helm.'],
    dorsalNote: ['Vier Erzengel-Schwingen', 'Goldener Plattenharnisch jener Retter, die den Altar schenkten.'],
    limbNote: ['Gleißendes Sonnenschwert', 'Schneidet Dämonenpanzer wie Licht die Finsternis.'],
  },
  {
    key: 'lichthirsch',
    name: 'Goldgeweih-Astralhirsch',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 3, 0),
    hp: 146, atk: 32, def: 21, spd: 116, crit: 17,
    prefix: 'Astral', suffix: 'hirsch',
    traits: ['Gnadenlicht', 'Segenslauf'],
    passiveName: 'Astralgeweih-Segen', passiveSummary: 'Reinigt 1 Debuff & regeneriert durch +14 % Lichtbarriere', passiveType: 'radiant_ward', passiveVal: 14,
    a1Name: 'Lichtgeweih-Stoß', a1Dmg: 30,
    a2Name: 'Heilender Sternenpfad', a2Dmg: 33, a2Heal: 32, a2Speed: 2,
    headNote: ['Leuchtendes Kronengeweih', 'Reines Goldlicht strömt aus den weit verzweigten Geweihspitzen.'],
    dorsalNote: ['Juwelenbesetzter Brustkragen', 'Elfenbeinweißes Fell schimmert makellos im Aschennebel.'],
    limbNote: ['Ätherflammen-Fesseln', 'Blaues Himmelsfeuer umspielt die flinken goldenen Hufe.'],
  },
  {
    key: 'marmoraegis',
    name: 'Marmor-Ägiskoloss',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 4, 0),
    hp: 176, atk: 33, def: 28, spd: 88, crit: 12,
    prefix: 'Ägis', suffix: 'wächter',
    traits: ['Tempelmarmor', 'Unerschütterlich'], canBreakGate: true,
    passiveName: 'Heiliges Marmorbollwerk', passiveSummary: '+17 % Max-LP Lichtschild zu Beginn jedes eigenen Zuges', passiveType: 'steam_shield', passiveVal: 17,
    a1Name: 'Marmorfaust-Urteil', a1Dmg: 31, a1DefBreak: 1,
    a2Name: 'Tempelwall der Ewigkeit', a2Dmg: 35, a2Heal: 18, a2Shield: 34,
    headNote: ['Gemeißelter Tempelhelm', 'Aus weißem Himmelsmarmor geschlagen, mit Saphir-Augenglut.'],
    dorsalNote: ['Goldverzierte Mäander-Brust', 'Heilige Goldintarsien leiten jeden Fluch wirkungslos ab.'],
    limbNote: ['Säulengleiche Steinbeine', 'Weichen keinen Schritt zurück, selbst vor Höllenkolossen.'],
  },
  {
    key: 'sonnenphoenix',
    name: 'Aureolen-Sonnenphönix',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 0, 1),
    hp: 142, atk: 36, def: 20, spd: 120, crit: 22,
    prefix: 'Sonnen', suffix: 'phönix',
    traits: ['Wiedergeburtsglut', 'Himmelsfeuer'],
    passiveName: 'Unsterbliche Sonnenfeder', passiveSummary: 'Regeneriert 12 % Max-LP pro Zug in goldenem Licht', passiveType: 'regen_spore', passiveVal: 12,
    a1Name: 'Lichtschwingen-Streich', a1Dmg: 32,
    a2Name: 'Aureolen-Feuersturm', a2Dmg: 38, a2Heal: 24, a2Aoe: true,
    headNote: ['Strahlenkranz-Haube', 'Ein leuchtender Sonnenring krönt das edle Raubvogelhaupt.'],
    dorsalNote: ['Goldweiße Flammenflügel', 'Jeder Flügelschlag verstreut wärmendes Läuterungslicht.'],
    limbNote: ['Funkensprühende Schweiffedern', 'Lange Goldfedern lodern wie flüssiges Morgenrot.'],
  },
  {
    key: 'kroneneule',
    name: 'Gepanzerte Kroneneule',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 1, 1),
    hp: 148, atk: 33, def: 23, spd: 111, crit: 19,
    prefix: 'Weisheits', suffix: 'eule',
    traits: ['Allblick', 'Goldharnisch'],
    passiveName: 'Wächterblick-Aureole', passiveSummary: 'Reinigt 1 Debuff & schützt mit +14 % Lichtbarriere', passiveType: 'radiant_ward', passiveVal: 14,
    a1Name: 'Goldfänge-Sturz', a1Dmg: 30,
    a2Name: 'Sternenweisheits-Schild', a2Dmg: 34, a2Heal: 20, a2Shield: 28,
    headNote: ['Schwebende Saphirkrone', 'Durchdringende Bernsteinaugen erkennen jede dunkle List.'],
    dorsalNote: ['Filigraner Goldbrustpanzer', 'Ziselierte Schulterplatten schirmen das weiche Gefieder ab.'],
    limbNote: ['Kräftige Wächterkrallen', 'Halten unerschütterlich Wacht über die Himmels-Städte.'],
  },
  {
    key: 'astraleinhorn',
    name: 'Geflügeltes Lichteinhorn',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 2, 1),
    hp: 150, atk: 34, def: 21, spd: 118, crit: 19,
    prefix: 'Einhorn', suffix: 'schwinge',
    traits: ['Läuterungshorn', 'Pegasusflug'],
    passiveName: 'Reines Einhornlicht', passiveSummary: 'Reinigt 1 Debuff & hüllt sich in +14 % Lichtbarriere', passiveType: 'radiant_ward', passiveVal: 14,
    a1Name: 'Spiralhorn-Lichtstoß', a1Dmg: 31,
    a2Name: 'Pegasus-Gnadenflug', a2Dmg: 35, a2Heal: 30, a2Speed: 2,
    headNote: ['Gedrehtes Elfenbeinhorn', 'Bricht dunkle Verzauberungen mit einer einzigen Berührung.'],
    dorsalNote: ['Schneeweiße Pegasusflügel', 'Goldenes Zaumzeug mit Saphiren ziert die stolze Brust.'],
    limbNote: ['Geflügelte Goldhufe', 'Tragen das Fabelwesen blitzschnell über das Schlachtfeld.'],
  },
  {
    key: 'himmelsglocke',
    name: 'Schwebende Läuterungsglocke',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 3, 1),
    hp: 162, atk: 32, def: 26, spd: 102, crit: 16,
    prefix: 'Glocken', suffix: 'klang',
    traits: ['Heiliger Hall', 'Bannschwinge'],
    passiveName: 'Läuternder Glockenklang', passiveSummary: 'Reinigt 1 Debuff pro Zug & gewährt +16 % Klangbarriere', passiveType: 'radiant_ward', passiveVal: 16,
    a1Name: 'Resonanz-Schallschlag', a1Dmg: 29, a1DefBreak: 1,
    a2Name: 'Domglocken-Segenswelle', a2Dmg: 34, a2Heal: 24, a2Shield: 28, a2Aoe: true,
    headNote: ['Aureolen-Glockenjoch', 'Ein schwebender Heiligenschein krönt die schwere Bronzeglocke.'],
    dorsalNote: ['Ziselierter Goldmantel', 'Jeder Glockenschlag vertreibt Schatten aus allen Herzen.'],
    limbNote: ['Schwingen & Spruchbänder', 'Mächtige Engelsflügel tragen den ehernen Klang in die Schlacht.'],
  },
  {
    key: 'seraphpriesterin',
    name: 'Sechsarmige Seraph-Hüterin',
    race: RaceId.Drakonisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.himmlisch, 4, 1),
    hp: 154, atk: 36, def: 22, spd: 114, crit: 20,
    prefix: 'Seraph', suffix: 'hüterin',
    traits: ['Sonne & Mond', 'Hohe Segnung'],
    passiveName: 'Astralkranz-Segnung', passiveSummary: 'Reinigt 1 Debuff & gewährt +15 % himmlische Lichtbarriere', passiveType: 'radiant_ward', passiveVal: 15,
    a1Name: 'Zwillingszepter-Strahl', a1Dmg: 32,
    a2Name: 'Konvergenz von Sonne & Mond', a2Dmg: 38, a2Heal: 26, a2Shield: 24, a2Aoe: true,
    headNote: ['Strahlenkranz-Diadem', 'Umrahmt von einem rotierenden goldenen Sternenrad.'],
    dorsalNote: ['Sechs segnende Arme', 'Führen Zepter, Sonnenfeuer und Mondessenz in perfekter Harmonie.'],
    limbNote: ['Schwebendes Lichtgewand', 'Berührt niemals die verbrannte Asche der Trümmerwelt.'],
  },

  // ==========================================================================
  // 8. DÄMONISCH (10 Kreaturen aus 1797033479712_a63d221d.png)
  // ==========================================================================
  {
    key: 'erzdaemon',
    name: 'Schwingen-Erzdämon',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 0, 0),
    hp: 162, atk: 38, def: 22, spd: 109, crit: 24,
    prefix: 'Abgrund', suffix: 'fürst',
    traits: ['Abgrundherrscher', 'Höllenschwingen'], canBreakGate: true,
    passiveName: 'Erzdämonen-Richtspruch', passiveSummary: '+30 % Exekutions-Schaden gegen Ziele unter 50 % LP', passiveType: 'ember_exec', passiveVal: 30,
    a1Name: 'Glutklauen-Zerschmetterer', a1Dmg: 34, a1DefBreak: 1,
    a2Name: 'Höllenfürsten-Feuersturm', a2Dmg: 41, a2Dot: 16, a2Aoe: true,
    headNote: ['Geschwungene Großhörner', 'Lodernder Höllenrachen eines Fürsten aus dem ersten Einfall.'],
    dorsalNote: ['Zerrissene Lederschwingen', 'Magmaadern pulsieren durch die kohlschwarze Basalthaut.'],
    limbNote: ['Gespaltene Obsidianhufe', 'Hinterlassen brennende Krater auf jedem Schlachtfeld.'],
  },
  {
    key: 'hoellenhund',
    name: 'Dreiaugen-Höllenhund',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 1, 0),
    hp: 142, atk: 36, def: 18, spd: 117, crit: 23,
    prefix: 'Höllen', suffix: 'hetzer',
    traits: ['Magmageifer', 'Blutjagd'],
    passiveName: 'Blutspur-Exekution', passiveSummary: '+27 % Exekutions-Schaden gegen angeschlagene Beute', passiveType: 'ember_exec', passiveVal: 27,
    a1Name: 'Lavafang-Reißbiss', a1Dmg: 32, a1Dot: 15,
    a2Name: 'Glutfunken-Rudelsprung', a2Dmg: 39, a2Dot: 14, a2Speed: 2,
    headNote: ['Drei glühende Hetzeraugen', 'Flüssiges Magma tropft aus den bleckenden Raubtierfängen.'],
    dorsalNote: ['Basaltdornen-Rückgrat', 'Aufgerissene Hautlinien leuchten wie offene Lavaflüsse.'],
    limbNote: ['Brennende Hetzpranken', 'Jagen fliehende Feinde mit unerbittlicher Geschwindigkeit.'],
  },
  {
    key: 'kettenklingenscheusal',
    name: 'Kettenklingen-Scheusal',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 2, 0),
    hp: 134, atk: 39, def: 17, spd: 119, crit: 26,
    prefix: 'Klingen', suffix: 'scheusal',
    traits: ['Klingentanz', 'Dornenstelze'],
    passiveName: 'Blutrausch-Wirbel', passiveSummary: '+29 % Exekutions-Schaden gegen Ziele unter 50 % LP', passiveType: 'ember_exec', passiveVal: 29,
    a1Name: 'Zwillingsklingen-Schlitz', a1Dmg: 34,
    a2Name: 'Glühender Kettenwirbel', a2Dmg: 41, a2Dot: 15, a2Aoe: true,
    headNote: ['Höhnisches Teufelsgrinsen', 'Vier gezackte Hörner krönen den rasenden Klingentänzer.'],
    dorsalNote: ['Kreuzgespannte Brustketten', 'Schwere Eisenketten halten seine eigene Raserei kaum im Zaum.'],
    limbNote: ['Glutsichel-Arme & Dornbein', 'Pirouettiert auf einer Eisenspitze durch die gesamte Reihe.'],
  },
  {
    key: 'schlundmoloch',
    name: 'Schlundbauch-Moloch',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 3, 0),
    hp: 174, atk: 35, def: 23, spd: 85, crit: 16,
    prefix: 'Schlund', suffix: 'moloch',
    traits: ['Bauchofen', 'Unersättlich'], canBreakGate: true,
    passiveName: 'Verschlingender Bauchofen', passiveSummary: '26 % Lebensraub durch das lodernde Bauchmaul', passiveType: 'soul_leech', passiveVal: 26,
    a1Name: 'Bauchschlund-Schnapper', a1Dmg: 32, a1Dot: 14,
    a2Name: 'Moloch-Flammenrülpser', a2Dmg: 38, a2Heal: 28, a2Aoe: true,
    headNote: ['Geiferndes Stierhorn-Haupt', 'Lacht dröhnend, während sein zweites Maul nach Beute schnappt.'],
    dorsalNote: ['Zahnbewehrter Feuerbauch', 'Im aufgerissenen Leib brennt ein unersättlicher Schmelzofen.'],
    limbNote: ['Stämmige Stampferbeine', 'Tragen den kolossalen Leib unaufhaltsam ins Getümmel.'],
  },
  {
    key: 'magmasalamander',
    name: 'Basalt-Magmasalamander',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 4, 0),
    hp: 154, atk: 35, def: 24, spd: 96, crit: 18,
    prefix: 'Magma', suffix: 'echse',
    traits: ['Vulkanschuppen', 'Schlackepanzer'], canBreakGate: true,
    passiveName: 'Glutschuppen-Hülle', passiveSummary: 'Heilt 7 % LP & verbrennt Angreifer an glühendem Basalt', passiveType: 'thorn_venom', passiveVal: 15,
    a1Name: 'Schlackekiefer-Biss', a1Dmg: 31, a1Dot: 15,
    a2Name: 'Eruptions-Schweifschlag', a2Dmg: 37, a2Shield: 24, a2Dot: 14, a2Aoe: true,
    headNote: ['Gehörnter Basaltkopf', 'Rauch quillt zwischen schwarzen Vulkanschuppen hervor.'],
    dorsalNote: ['Glühende Kraterstacheln', 'Zwischen den Rückenplatten fließt hellorangefarbene Lava.'],
    limbNote: ['Vulkankrallen-Pranken', 'Graben sich mühelos durch geschmolzenes Gestein.'],
  },
  {
    key: 'schattenreisser',
    name: 'Vierarmiger Schattenreißer',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 0, 1),
    hp: 138, atk: 38, def: 18, spd: 118, crit: 25,
    prefix: 'Schatten', suffix: 'reißer',
    traits: ['Vierklauen-Kombo', 'Nachtjäger'],
    passiveName: 'Vierklauen-Hinrichtung', passiveSummary: '+28 % Exekutions-Schaden gegen Ziele unter 50 % LP', passiveType: 'ember_exec', passiveVal: 28,
    a1Name: 'Vierfach-Klauenserie', a1Dmg: 34,
    a2Name: 'Abgrundriss-Amok', a2Dmg: 41, a2Speed: 2, a2DefBreak: 1,
    headNote: ['Dornengekrönte Raubfratze', 'Glühender Schlund in einem stromlinienförmigen Jägerschädel.'],
    dorsalNote: ['Doppeltes Schulterpaar', 'Vier sehnige Klauenarme schlagen gleichzeitig ohne Pause zu.'],
    limbNote: ['Rückgelenk-Sprungklauen', 'Katapultieren den Reißer direkt in die feindliche Flanke.'],
  },
  {
    key: 'hochofenkoloss',
    name: 'Schmiedehammer-Höllenkoloss',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 1, 1),
    hp: 174, atk: 37, def: 26, spd: 86, crit: 17,
    prefix: 'Schmiede', suffix: 'malmer',
    traits: ['Höllenschmiede', 'Magmahammer'], canBreakGate: true,
    passiveName: 'Höllenstahl-Panzer', passiveSummary: '+16 % Max-LP Glutschild zu Beginn jedes eigenen Zuges', passiveType: 'steam_shield', passiveVal: 16,
    a1Name: 'Magmahammer-Schlag', a1Dmg: 34, a1DefBreak: 1,
    a2Name: 'Schmiedefeuer-Erdbeben', a2Dmg: 40, a2Shield: 26, a2Aoe: true,
    headNote: ['Eiserne Feuerrost-Maske', 'Aus dem gepanzerten Visier schlägt blankes Hochofenfeuer.'],
    dorsalNote: ['Drei rauchende Rückenschlote', 'Speien dunklen Qualm und Funken aus der inneren Esse.'],
    limbNote: ['Runenglüh-Kriegshammer', 'Zerschmettert Festungstore in einem Regen aus Funken.'],
  },
  {
    key: 'feuerimp',
    name: 'Aschenflügel-Feuerimp',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 2, 1),
    hp: 120, atk: 34, def: 15, spd: 124, crit: 24,
    prefix: 'Funken', suffix: 'kobold',
    traits: ['Flatterflink', 'Höllenfunken'],
    passiveName: 'Hämischer Funkenkonter', passiveSummary: '+16 Initiative & feuriger Stachelkonter', passiveType: 'counter_haste', passiveVal: 16,
    a1Name: 'Feuerball-Krallenwurf', a1Dmg: 29, a1Dot: 15,
    a2Name: 'Schwefelfunken-Schwarm', a2Dmg: 36, a2Dot: 15, a2Speed: 2, a2Aoe: true,
    headNote: ['Spitzohriges Teufelsgesicht', 'Verschlagenes Grinsen über tanzenden Flammenfingern.'],
    dorsalNote: ['Flinke Fledermausflügel', 'Haken und Sturzflüge machen ihn fast unmöglich zu treffen.'],
    limbNote: ['Pfeilspitzer Teufelsschwanz', 'Lenkt den Feuerimp blitzschnell durch engste Ruinen.'],
  },
  {
    key: 'lavahornspinne',
    name: 'Obsidian-Lavahornspinne',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 3, 1),
    hp: 146, atk: 36, def: 21, spd: 108, crit: 21,
    prefix: 'Lava', suffix: 'weber',
    traits: ['Glutnetz', 'Achtfach-Klaue'],
    passiveName: 'Magmanetz-Brand', passiveSummary: 'Heilt 7 % LP & versengt Angreifer an glühendem Chitin', passiveType: 'thorn_venom', passiveVal: 15,
    a1Name: 'Glutfang-Einstich', a1Dmg: 30, a1Dot: 16,
    a2Name: 'Obsidiannetz-Eruption', a2Dmg: 37, a2Shield: 20, a2Dot: 15, a2Aoe: true,
    headNote: ['Gehörnte Vielaugen-Krone', 'Zwei Dämonenhörner über sechs glühenden Spinnenaugen.'],
    dorsalNote: ['Rissiger Magma-Hinterleib', 'Dunkler Vulkankörper pulsiert voll flüssiger Höllenhitze.'],
    limbNote: ['Glühende Speerspitzen-Beine', 'Jeder der acht Schritte brennt tiefe Löcher in Stein.'],
  },
  {
    key: 'hoellenkobra',
    name: 'Glutpanzer-Höllenkobra',
    race: RaceId.Aquatisch,
    imageUrl: sheetCellUrl(CATALOG_SHEETS.daemonisch, 4, 1),
    hp: 144, atk: 37, def: 19, spd: 115, crit: 23,
    prefix: 'Flammen', suffix: 'viper',
    traits: ['Höllengift', 'Flammenschweif'],
    passiveName: 'Aschenviper-Exekution', passiveSummary: '+28 % Exekutions-Schaden gegen brennende oder schwache Ziele', passiveType: 'ember_exec', passiveVal: 28,
    a1Name: 'Feuerzahn-Vorstoß', a1Dmg: 31, a1Dot: 16,
    a2Name: 'Höllenwindungs-Inferno', a2Dmg: 39, a2Dot: 16, a2Aoe: true,
    headNote: ['Gehörnter Drachenviper-Kopf', 'Sprüht flüssiges Höllenfeuer zwischen langen Giftzähnen.'],
    dorsalNote: ['Glühende Bauchschuppen', 'Schwarze Basaltschuppen umschließen einen Kern aus Feuer.'],
    limbNote: ['Lodernde Schweifspitze', 'Peitscht wie eine brennende Fackel durch die Feindreihe.'],
  },
  {
    key: 'seraphwaechter',
    name: 'Gloriolen-Erzengelwächter',
    race: RaceId.Himmlisch,
    imageUrl: spriteHimmlischImg,
    hp: 176, atk: 32, def: 30, spd: 108, crit: 16,
    prefix: 'Gloriolen', suffix: 'seraph',
    traits: ['Porzellanmaske', 'Ophanim-Schild'],
    passiveName: 'Heiligtums-Gloriole', passiveSummary: 'Gewährt zu Kampfbeginn einen schützenden Lichtschild', passiveType: 'radiant_ward', passiveVal: 28,
    a1Name: 'Sonnenlanzen-Urteil', a1Dmg: 30, a1DefBreak: 1,
    a2Name: 'Ophanim-Lichtkranz', a2Dmg: 37, a2Shield: 26, a2Aoe: true,
    headNote: ['Stille Porzellanmaske', 'Erhabene Elfenbeinmaske unter strahlender Goldgloriole.'],
    dorsalNote: ['Vierfache Goldschwingen', 'Makellose Federschwingen mit feinen Goldfiligran-Rändern.'],
    limbNote: ['Marmor-Beinschienen', 'Schreitet würdevoll über die Asche des Sanctums.'],
  },
  {
    key: 'abgrundmarquis',
    name: 'Karmesin-Abgrundmarquis',
    race: RaceId.Daemonisch,
    imageUrl: spriteDaemonischImg,
    hp: 158, atk: 39, def: 22, spd: 114, crit: 24,
    prefix: 'Karmesin', suffix: 'marquis',
    traits: ['Höllenadel', 'Blutsamt'],
    passiveName: 'Abgrund-Dekadenz', passiveSummary: '+28 % Exekutions-Schaden gegen geschwächte Ziele', passiveType: 'ember_exec', passiveVal: 28,
    a1Name: 'Scharlachdegen-Stich', a1Dmg: 33, a1Dot: 15,
    a2Name: 'Abgrundpakt-Finale', a2Dmg: 42, a2DefBreak: 2,
    headNote: ['Gekrönte Adelshörner', 'Arroganter, ruhiger Blick unter vergoldeten Obsidianhörnern.'],
    dorsalNote: ['Karmesinsamt-Mantel', 'Reich bestickter Hofmantel über dunklem Plattenharnisch.'],
    limbNote: ['Obsidian-Sporenstiefel', 'Kalt glänzende Klauenstiefel des tiefen Hofes.'],
  },
];

for (const spec of EXPANDED_CATALOG_SPECS) {
  const defaultAccent: 'amber' | 'cyan' | 'dual' =
    spec.race === RaceId.Mechanisch ||
    spec.race === RaceId.Drakonisch ||
    spec.race === RaceId.Himmlisch
      ? 'amber'
      : spec.race === RaceId.Biohacked || spec.race === RaceId.Daemonisch
        ? 'dual'
        : 'cyan';

  BASE_SPECIES[spec.key] = {
    speciesKey: spec.key,
    name: spec.name,
    race: spec.race,
    maxHp: spec.hp,
    atk: spec.atk,
    def: spec.def,
    speed: spec.spd,
    critChance: spec.crit,
    imageUrl: spec.imageUrl,
    accentType: defaultAccent,
    fieldTraits: [...spec.traits],
    canBreakGate: Boolean(spec.canBreakGate),
    namePrefix: spec.prefix,
    nameSuffix: spec.suffix,
    passiveCore: {
      name: spec.passiveName,
      summary: spec.passiveSummary,
      effectType: spec.passiveType,
      value: spec.passiveVal,
    },
    attack1: {
      name: spec.a1Name,
      damage: spec.a1Dmg,
      cooldown: 0,
      dotDamage: spec.a1Dot,
      dotTurns: spec.a1Dot ? 2 : undefined,
      defBreakTurns: spec.a1DefBreak,
      summary: buildCompactAttackSummary(spec.a1Dmg, 0, {
        dot: spec.a1Dot,
        defBreak: spec.a1DefBreak,
      }),
    },
    attack2: {
      name: spec.a2Name,
      damage: spec.a2Dmg,
      cooldown: 2,
      selfHeal: spec.a2Heal,
      selfShield: spec.a2Shield,
      dotDamage: spec.a2Dot,
      dotTurns: spec.a2Dot ? 2 : undefined,
      defBreakTurns: spec.a2DefBreak,
      speedBoostTurns: spec.a2Speed,
      aoe: spec.a2Aoe,
      summary: buildCompactAttackSummary(spec.a2Dmg, 2, {
        heal: spec.a2Heal,
        shield: spec.a2Shield,
        dot: spec.a2Dot,
        defBreak: spec.a2DefBreak,
        speed: spec.a2Speed,
        aoe: spec.a2Aoe,
      }),
    },
    baseTorsoNote: { title: spec.headNote[0], detail: spec.headNote[1] },
    donorCrestNote: { title: spec.dorsalNote[0], detail: spec.dorsalNote[1] },
    limbNote: { title: spec.limbNote[0], detail: spec.limbNote[1] },
  };
}

export const ALL_BASE_KEYS = Object.keys(BASE_SPECIES);

export const ALL_RACES: RaceId[] = [
  RaceId.Natuerlich,
  RaceId.Pflanzlich,
  RaceId.Mechanisch,
  RaceId.Insekt,
  RaceId.Aquatisch,
  RaceId.Drakonisch,
  RaceId.Biohacked,
  RaceId.Untot,
  RaceId.Himmlisch,
  RaceId.Daemonisch,
];

// 10-Race Counter Cycle:
// 6-Cycle (+25%): Mechanisch > Natürlich > Pflanzlich > Insekt > Biohacked > Untot > Mechanisch
// Urgewalten Duality (+30% mutual): Aquatisch ⚔️ Drakonisch
// Sphären Duality (+30% mutual): Himmlisch ⚔️ Dämonisch
const SIX_CYCLE_TARGET: Partial<Record<RaceId, RaceId>> = {
  [RaceId.Mechanisch]: RaceId.Natuerlich,
  [RaceId.Natuerlich]: RaceId.Pflanzlich,
  [RaceId.Pflanzlich]: RaceId.Insekt,
  [RaceId.Insekt]: RaceId.Biohacked,
  [RaceId.Biohacked]: RaceId.Untot,
  [RaceId.Untot]: RaceId.Mechanisch,
};

export function getRaceCounterInfo(
  attackerRace: RaceId,
  defenderRace: RaceId
): { multiplier: number; label: string | null } {
  if (
    (attackerRace === RaceId.Aquatisch && defenderRace === RaceId.Drakonisch) ||
    (attackerRace === RaceId.Drakonisch && defenderRace === RaceId.Aquatisch)
  ) {
    return { multiplier: 1.3, label: 'Urgewalten-Konter +30 %' };
  }
  if (
    (attackerRace === RaceId.Himmlisch && defenderRace === RaceId.Daemonisch) ||
    (attackerRace === RaceId.Daemonisch && defenderRace === RaceId.Himmlisch)
  ) {
    return { multiplier: 1.3, label: 'Sphären-Konter +30 %' };
  }
  if (SIX_CYCLE_TARGET[attackerRace] === defenderRace) {
    return { multiplier: 1.25, label: 'Konter +25 %' };
  }
  if (SIX_CYCLE_TARGET[defenderRace] === attackerRace) {
    return { multiplier: 0.85, label: 'Resistenz -15 %' };
  }
  return { multiplier: 1.0, label: null };
}

export function getSpeciesKeysByRace(race: RaceId): string[] {
  const keys = Object.values(BASE_SPECIES)
    .filter((tpl) => tpl.race === race)
    .map((tpl) => tpl.speciesKey);
  return keys.length > 0 ? keys : ['eisenkiefer'];
}

export function rollRandomSpeciesKeyByRace(race: RaceId): string {
  const keys = getSpeciesKeysByRace(race);
  return keys[Math.floor(Math.random() * keys.length)];
}

export function getSpeciesKeyByRace(race: RaceId): string {
  const found = Object.values(BASE_SPECIES).find((tpl) => tpl.race === race);
  return found ? found.speciesKey : 'eisenkiefer';
}

export function getRaceTemplate(race: RaceId): BaseSpeciesTemplate {
  const found = Object.values(BASE_SPECIES).find((b) => b.race === race);
  return found ?? BASE_SPECIES.eisenkiefer;
}

let uidCounter = Date.now() % 100000;
export function nextSpecimenUid(prefix = 'mon'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}`;
}

export function getStarStatMultiplier(stars: 3 | 4 | 5, awakening = 0): number {
  const baseMult = stars === 3 ? 1.0 : stars === 4 ? 1.25 : 1.56;
  return baseMult * (1 + awakening * 0.14);
}

export function createSpecimenFromBase(
  speciesKey: string,
  stars: 3 | 4 | 5 = 3,
  levelScale = 1
): CreatureSpecimen {
  const tpl = BASE_SPECIES[speciesKey] ?? BASE_SPECIES.eisenkiefer;
  const mult = getStarStatMultiplier(stars, 0) * levelScale;
  const maxHp = Math.round(tpl.maxHp * mult);
  const atk = Math.round(tpl.atk * mult);
  const def = Math.round(tpl.def * mult);
  const speed = Math.round(tpl.speed + (stars - 3) * 5);

  return {
    uid: nextSpecimenUid(tpl.speciesKey),
    speciesKey: tpl.speciesKey,
    name: tpl.name,
    primaryRace: tpl.race,
    dnaLabel: tpl.race,
    generation: 0,
    stars,
    awakening: 0,
    hp: maxHp,
    maxHp,
    atk,
    def,
    speed,
    critChance: tpl.critChance + (stars - 3) * 2,
    passiveCore: { ...tpl.passiveCore },
    organSlots: {
      head: tpl.speciesKey,
      dorsal: tpl.speciesKey,
      limbs: tpl.speciesKey,
    },
    imageUrl: tpl.imageUrl,
    accentType: tpl.accentType,
    fieldTraits: [...tpl.fieldTraits],
    canBreakGate: tpl.canBreakGate,
    attack1: { ...tpl.attack1 },
    attack2: { ...tpl.attack2 },
    anatomyNotes: [
      { ...tpl.donorCrestNote },
      { ...tpl.baseTorsoNote },
      { ...tpl.limbNote },
    ],
  };
}

const AVIAN_WINGED_SPECIES_KEYS = new Set<string>([
  'aureolengreif',
  'sonnenphoenix',
  'kronenloewe',
  'erzengelklinge',
  'kroneneule',
  'astraleinhorn',
  'ophanimthron',
  'himmelsglocke',
  'seraphpriesterin',
  'sekretaervogel',
  'uhrwerkeule',
]);

const DEMON_WINGED_SPECIES_KEYS = new Set<string>([
  'aschenteufel',
  'erzdaemon',
  'feuerimp',
]);

const ANTLER_SPECIES_KEYS = new Set<string>([
  'lichthirsch',
  'herbstgeweihhirsch',
]);

export function classifyPartnerVisualTrait(
  partnerSpeciesKey: string,
  partnerRace: RaceId,
  generationAdded: number
): InheritedVisualTrait {
  const key = BASE_SPECIES[partnerSpeciesKey]
    ? partnerSpeciesKey
    : getSpeciesKeyByRace(partnerRace);

  let dorsalKind: DorsalVisualKind;
  if (partnerRace === RaceId.Drakonisch || AVIAN_WINGED_SPECIES_KEYS.has(key)) {
    dorsalKind =
      partnerRace === RaceId.Mechanisch && key === 'uhrwerkeule'
        ? 'mech_smokestacks'
        : 'demon_wings';
  } else if (partnerRace === RaceId.Aquatisch || DEMON_WINGED_SPECIES_KEYS.has(key)) {
    dorsalKind = 'primal_crest';
  } else if (partnerRace === RaceId.Untot) {
    dorsalKind = 'undead_ribcrest';
  } else if (partnerRace === RaceId.Mechanisch) {
    dorsalKind = 'mech_smokestacks';
  } else if (partnerRace === RaceId.Biohacked) {
    dorsalKind = 'bio_cylinders';
  } else if (partnerRace === RaceId.Pflanzlich) {
    dorsalKind = 'plant_thorns';
  } else if (partnerRace === RaceId.Insekt) {
    dorsalKind = 'insect_wings';
  } else {
    dorsalKind = 'primal_crest';
  }

  let crownKind: CrownVisualKind;
  if (ANTLER_SPECIES_KEYS.has(key)) {
    crownKind = 'plant_antlers';
  } else if (partnerRace === RaceId.Drakonisch) {
    crownKind = 'demon_horns';
  } else if (partnerRace === RaceId.Aquatisch) {
    crownKind = 'primal_horn_crest';
  } else if (partnerRace === RaceId.Pflanzlich) {
    crownKind = 'plant_antlers';
  } else if (partnerRace === RaceId.Untot) {
    crownKind = 'undead_bone_crown';
  } else if (partnerRace === RaceId.Mechanisch) {
    crownKind = 'mech_brass_crest';
  } else if (partnerRace === RaceId.Biohacked) {
    crownKind = 'bio_injector_crest';
  } else if (partnerRace === RaceId.Insekt) {
    crownKind = 'insect_chitin_horns';
  } else {
    crownKind = 'primal_horn_crest';
  }

  return {
    partnerSpeciesKey: key,
    partnerRace,
    dorsalKind,
    crownKind,
    generationAdded,
  };
}

export function mergeInheritedVisualTraits(
  existing: InheritedVisualTrait[] | undefined,
  incoming: InheritedVisualTrait
): InheritedVisualTrait[] {
  const prev = (existing ?? []).filter(
    (t) =>
      !(
        t.partnerRace === incoming.partnerRace &&
        t.dorsalKind === incoming.dorsalKind &&
        t.crownKind === incoming.crownKind
      )
  );
  const combined = [...prev, incoming];
  if (combined.length <= 3) return combined;

  // Preserve any earlier grand wing mutation (e.g. Gen-1 celestial/demon/insect wings) when trimming to 3!
  const firstWingIdx = combined.findIndex(
    (t) =>
      t.dorsalKind === 'celestial_wings' ||
      t.dorsalKind === 'demon_wings' ||
      t.dorsalKind === 'insect_wings'
  );
  if (firstWingIdx === 0) {
    return [combined[0], ...combined.slice(combined.length - 2)];
  }
  return combined.slice(combined.length - 3);
}

// Determine active visual recipe for a specimen (honors visualLockRecipe if sealed!)
export function getActiveVisualRecipe(specimen: CreatureSpecimen): VisualSynthesisRecipe {
  if (specimen.visualLockRecipe) {
    return specimen.visualLockRecipe;
  }
  const slotDonorKey =
    specimen.organSlots.head !== specimen.speciesKey
      ? specimen.organSlots.head
      : specimen.organSlots.dorsal !== specimen.speciesKey
        ? specimen.organSlots.dorsal
        : specimen.organSlots.limbs !== specimen.speciesKey
          ? specimen.organSlots.limbs
          : undefined;

  const resolvedPartnerKey =
    specimen.partnerSpeciesKey && BASE_SPECIES[specimen.partnerSpeciesKey]
      ? specimen.partnerSpeciesKey
      : slotDonorKey && BASE_SPECIES[slotDonorKey]
        ? slotDonorKey
        : specimen.generation > 0 && specimen.secondaryRace
          ? getSpeciesKeyByRace(specimen.secondaryRace)
          : specimen.generation > 0
            ? specimen.speciesKey
            : undefined;

  const isPureBase =
    specimen.generation === 0 &&
    !resolvedPartnerKey &&
    (!specimen.inheritedVisualTraits || specimen.inheritedVisualTraits.length === 0);

  let resolvedTraits: InheritedVisualTrait[] | undefined =
    specimen.inheritedVisualTraits && specimen.inheritedVisualTraits.length > 0
      ? specimen.inheritedVisualTraits
      : undefined;

  if (!isPureBase && !resolvedTraits && resolvedPartnerKey) {
    const partnerTpl = BASE_SPECIES[resolvedPartnerKey];
    resolvedTraits = [
      classifyPartnerVisualTrait(
        resolvedPartnerKey,
        partnerTpl?.race ?? specimen.secondaryRace ?? specimen.primaryRace,
        Math.max(1, specimen.generation)
      ),
    ];
  }

  const isCanonicalGen1Chimera =
    specimen.generation === 1 &&
    ((specimen.speciesKey === 'eisenkiefer' && resolvedPartnerKey === 'moosfang') ||
      (specimen.speciesKey === 'moosfang' && resolvedPartnerKey === 'eisenkiefer'));

  const resolvedFusionDNA: FusionDNA | undefined = isPureBase
    ? undefined
    : specimen.fusionDNA && specimen.fusionDNA.traits.length > 0
      ? {
          baseSpeciesId: specimen.speciesKey,
          traits: specimen.fusionDNA.traits.slice(-4),
        }
      : resolvedTraits && resolvedTraits.length > 0
        ? {
            baseSpeciesId: specimen.speciesKey,
            traits: resolvedTraits.map((t) => ({
              partnerSpeciesId: t.partnerSpeciesKey,
              partnerRace: t.partnerRace,
            })),
          }
        : undefined;

  return {
    baseSpeciesKey: specimen.speciesKey,
    partnerSpeciesKey: isPureBase ? undefined : resolvedPartnerKey,
    generation: specimen.generation,
    inheritedVisualTraits: isPureBase ? undefined : resolvedTraits,
    fusionDNA: resolvedFusionDNA,
    organSlots: { ...specimen.organSlots },
    primaryRace: specimen.primaryRace,
    secondaryRace: isPureBase ? undefined : specimen.secondaryRace,
    useCanonicalChimeraPreset: isCanonicalGen1Chimera,
  };
}

export function needsHybridSynthesis(specimen: CreatureSpecimen): boolean {
  const rec = getActiveVisualRecipe(specimen);
  if (rec.useCanonicalChimeraPreset) return true;
  if ((rec.generation ?? 0) > 0) return true;
  if (rec.inheritedVisualTraits && rec.inheritedVisualTraits.length > 0) return true;
  if (rec.partnerSpeciesKey && rec.partnerSpeciesKey !== rec.baseSpeciesKey) return true;
  return Boolean(rec.secondaryRace && rec.secondaryRace !== rec.primaryRace);
}

// ============================================================================
// ESSENCE & MATERIAL FUSION (~67% Basis / ~33% Partner, Comic-Ink Mutations)
// ============================================================================
export interface OrganFusionPreview {
  newGeneration: number;
  hybridName: string;
  dnaLabel: string;
  nextStars: 3 | 4 | 5;
  nextAwakening: number;
  starUpgraded: boolean;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  critChance: number;
  attack1: AttackDef;
  attack2: AttackDef;
  passiveCore: PassiveCoreDef;
  nextOrganSlots: OrganSlots;
  nextPartnerSpeciesKey: string;
  nextInheritedVisualTraits: InheritedVisualTrait[];
  nextFusionDNA: FusionDNA;
  nextSecondaryRace?: RaceId;
  nextVisualLock?: VisualSynthesisRecipe;
  fieldTraits: string[];
  canBreakGate: boolean;
  anatomyNotes: [AnatomyNote, AnatomyNote, AnatomyNote];
  zoneSummary: string;
}

export function computeOrganFusionPreview(
  base: CreatureSpecimen,
  donor: CreatureSpecimen,
  zone: OrganZone,
  usePhenotypeSeal: boolean
): OrganFusionPreview {
  const newGeneration = Math.max(base.generation, donor.generation) + 1;
  const baseTpl = BASE_SPECIES[base.speciesKey] ?? getRaceTemplate(base.primaryRace);
  const donorTpl = BASE_SPECIES[donor.speciesKey] ?? getRaceTemplate(donor.primaryRace);

  // Star & Prismatic Awakening Ascension if same race OR donor stars >= base stars
  const qualifiesStarAscend =
    base.primaryRace === donor.primaryRace || donor.stars >= base.stars;
  let nextStars: 3 | 4 | 5 = base.stars;
  let nextAwakening = base.awakening;
  let starUpgraded = false;

  if (qualifiesStarAscend) {
    if (nextStars < 5) {
      nextStars = (nextStars + 1) as 3 | 4 | 5;
      starUpgraded = true;
    } else if (nextAwakening < 5) {
      nextAwakening += 1;
      starUpgraded = true;
    }
  }

  // Naming & Lineage logic:
  // "Reinblut" ONLY when two identical species are fused (base.speciesKey === donor.speciesKey)!
  const isTruePureblood = base.speciesKey === donor.speciesKey;
  const isSameFactionDifferentSpecies =
    !isTruePureblood && base.primaryRace === donor.primaryRace;
  const isCanonicalDornenkessel =
    newGeneration === 1 &&
    ((base.speciesKey === 'eisenkiefer' && donor.speciesKey === 'moosfang') ||
      (base.speciesKey === 'moosfang' && donor.speciesKey === 'eisenkiefer'));

  let coreName: string;
  if (isCanonicalDornenkessel) {
    coreName = 'Dornenkessel';
  } else if (isTruePureblood) {
    coreName = `Erz-${baseTpl.name}`;
  } else {
    const combined = `${baseTpl.namePrefix}${donorTpl.nameSuffix}`;
    coreName = combined.toLowerCase() === baseTpl.name.toLowerCase()
      ? `${baseTpl.namePrefix}-${donorTpl.name}`
      : combined;
  }

  if (newGeneration >= 2) {
    coreName = `${coreName} ${toRoman(newGeneration)}`;
  }

  const nextSecondaryRace =
    donor.primaryRace !== base.primaryRace ? donor.primaryRace : base.secondaryRace;

  const dnaLabel = isTruePureblood
    ? `Reinblut-Aufstieg · ${base.primaryRace}`
    : isSameFactionDifferentSpecies
      ? `Fraktionsbund ${base.primaryRace}`
      : `67 % ${base.primaryRace} · 33 % ${donor.primaryRace}`;

  // ~67% Host + ~33% Partner weighted stats + evolutionary generation & star growth
  const starBoost = starUpgraded ? 1.14 : 1.05;
  const genBoost = 1.08;
  const maxHp = Math.max(
    base.maxHp + 14,
    Math.round((base.maxHp * 0.67 + donor.maxHp * 0.33) * genBoost * starBoost)
  );
  const atk = Math.max(
    base.atk + 4,
    Math.round((base.atk * 0.67 + donor.atk * 0.33) * genBoost * starBoost)
  );
  const def = Math.max(
    base.def + 3,
    Math.round((base.def * 0.67 + donor.def * 0.33) * genBoost * starBoost)
  );

  const limbSpeedBonus =
    zone === 'limbs' ? (donorTpl.race === RaceId.Insekt ? 12 : 7) : 2;
  const speed = Math.min(
    210,
    Math.max(base.speed, Math.round(base.speed * 0.72 + donor.speed * 0.28)) + limbSpeedBonus
  );
  const critChance = Math.min(
    65,
    Math.max(base.critChance, donor.critChance) + (zone === 'head' ? 3 : 1)
  );

  // Track ability lineage & Bestiary notes without surgical organ-slicing labels
  const nextOrganSlots: OrganSlots = { ...base.organSlots };
  const anatomyNotes: [AnatomyNote, AnatomyNote, AnatomyNote] = [
    { ...base.anatomyNotes[0] },
    { ...base.anatomyNotes[1] },
    { ...base.anatomyNotes[2] },
  ];

  let attack1: AttackDef = { ...base.attack1 };
  let attack2: AttackDef = { ...base.attack2 };
  let passiveCore: PassiveCoreDef = { ...base.passiveCore };
  let zoneSummary = '';

  const skillPowerScale = 1 + Math.min(newGeneration, 15) * 0.06;

  if (zone === 'head') {
    const alreadyInheritedHead =
      base.organSlots.head !== base.speciesKey && base.organSlots.head !== donor.speciesKey;
    nextOrganSlots.head = donor.speciesKey;

    const srcA1 = donor.attack1;
    const scaledDmg = Math.round(
      Math.max(base.attack1.damage, srcA1.damage) * (alreadyInheritedHead ? 1.14 : 1.07)
    );
    const mergedDot = srcA1.dotDamage ?? base.attack1.dotDamage;
    const mergedDefBreak = srcA1.defBreakTurns ?? base.attack1.defBreakTurns;
    const skillName = alreadyInheritedHead
      ? `${donorTpl.namePrefix}-${base.attack1.name.split('-')[0]}`
      : srcA1.name;

    attack1 = {
      ...srcA1,
      name: skillName,
      damage: scaledDmg,
      cooldown: 0,
      dotDamage: mergedDot ? Math.round(mergedDot * 1.08) : undefined,
      dotTurns: mergedDot ? 2 : undefined,
      defBreakTurns: mergedDefBreak,
      summary: formatAttackSummary(
        scaledDmg,
        0,
        srcA1.selfHeal,
        srcA1.selfShield,
        mergedDot,
        mergedDefBreak
      ),
    };

    anatomyNotes[1] = {
      title: `${donorTpl.baseTorsoNote.title} (Essenz-Gabe)`,
      detail: donorTpl.baseTorsoNote.detail,
    };
    zoneSummary = `Essenz-Verschmelzung vererbt "${attack1.name}"`;
  } else if (zone === 'dorsal') {
    nextOrganSlots.dorsal = donor.speciesKey;
    const srcPassive = donor.passiveCore;
    const boostedVal = Math.round(srcPassive.value + Math.min(newGeneration, 10) * 1.5);
    passiveCore = {
      ...srcPassive,
      value: boostedVal,
      summary: srcPassive.summary.replace(/\d+/, String(boostedVal)),
    };

    anatomyNotes[0] = {
      title: `${donorTpl.donorCrestNote.title} (Seelen-Kern)`,
      detail: donorTpl.donorCrestNote.detail,
    };
    zoneSummary = `Seelenbund erweckt Passiv "${passiveCore.name}"`;
  } else {
    nextOrganSlots.limbs = donor.speciesKey;
    const srcA2 = donor.attack2;
    const scaledDmg = Math.round(Math.max(base.attack2.damage, srcA2.damage) * 1.08);
    const scaledHeal = srcA2.selfHeal ? Math.round(srcA2.selfHeal * skillPowerScale) : undefined;
    const scaledShield = srcA2.selfShield
      ? Math.round(srcA2.selfShield * skillPowerScale)
      : undefined;
    const scaledDot = srcA2.dotDamage ? Math.round(srcA2.dotDamage * skillPowerScale) : undefined;

    attack2 = {
      ...srcA2,
      damage: scaledDmg,
      selfHeal: scaledHeal,
      selfShield: scaledShield,
      dotDamage: scaledDot,
      summary: formatAttackSummary(
        scaledDmg,
        srcA2.cooldown,
        scaledHeal,
        scaledShield,
        scaledDot,
        srcA2.defBreakTurns
      ),
    };

    anatomyNotes[2] = {
      title: `${donorTpl.limbNote.title} (+${limbSpeedBonus} Astral-Tempo)`,
      detail: donorTpl.limbNote.detail,
    };
    zoneSummary = `Astral-Bund vererbt "${attack2.name}" & +${limbSpeedBonus} Initiative`;
  }

  // Accumulate up to 3 multi-generational visual traits (preserving Gen-1 wings into Gen-2+!)
  const baseActiveTraits = getActiveVisualRecipe(base).inheritedVisualTraits ?? [];
  // If donor itself is already a hybrid with visual traits, also carry over its top trait if distinct
  const donorNewTrait = classifyPartnerVisualTrait(
    donor.speciesKey,
    donor.primaryRace,
    newGeneration
  );
  let nextInheritedVisualTraits = mergeInheritedVisualTraits(baseActiveTraits, donorNewTrait);
  if (donor.inheritedVisualTraits && donor.inheritedVisualTraits.length > 0) {
    const latestDonorTrait =
      donor.inheritedVisualTraits[donor.inheritedVisualTraits.length - 1];
    nextInheritedVisualTraits = mergeInheritedVisualTraits(
      nextInheritedVisualTraits,
      latestDonorTrait
    );
  }

  // Build deterministic multi-generational fusionDNA (carrying donor lineage across Gen-1 -> Gen-2 -> Gen-3+)
  const existingDnaTraits: FusionDNATrait[] =
    getActiveVisualRecipe(base).fusionDNA?.traits ??
    baseActiveTraits.map((t) => ({
      partnerSpeciesId: t.partnerSpeciesKey,
      partnerRace: t.partnerRace,
    }));
  const incomingDnaTraits: FusionDNATrait[] = [
    ...(donor.fusionDNA?.traits ?? []),
    {
      partnerSpeciesId: donor.speciesKey,
      partnerRace: donor.primaryRace,
    },
  ];
  const mergedDnaTraits: FusionDNATrait[] = [...existingDnaTraits];
  for (const cand of incomingDnaTraits) {
    const dupIdx = mergedDnaTraits.findIndex(
      (x) =>
        x.partnerSpeciesId === cand.partnerSpeciesId &&
        x.partnerRace === cand.partnerRace
    );
    if (dupIdx !== -1) {
      mergedDnaTraits.splice(dupIdx, 1);
    }
    mergedDnaTraits.push(cand);
  }
  const nextFusionDNA: FusionDNA = {
    baseSpeciesId: base.speciesKey,
    traits: mergedDnaTraits.slice(-4),
  };

  // Phänotyp-Siegel (DNA-Blocker): Freeze current visual appearance if toggled on, or keep existing lock
  let nextVisualLock: VisualSynthesisRecipe | undefined = base.visualLockRecipe;
  if (usePhenotypeSeal && !nextVisualLock) {
    nextVisualLock = getActiveVisualRecipe(base);
  }

  const mergedTraits = Array.from(new Set([...base.fieldTraits, ...donor.fieldTraits])).slice(0, 4);
  const canBreakGate = base.canBreakGate || donor.canBreakGate;

  return {
    newGeneration,
    hybridName: coreName,
    dnaLabel,
    nextStars,
    nextAwakening,
    starUpgraded,
    maxHp,
    atk,
    def,
    speed,
    critChance,
    attack1,
    attack2,
    passiveCore,
    nextOrganSlots,
    nextPartnerSpeciesKey: donor.speciesKey,
    nextInheritedVisualTraits,
    nextFusionDNA,
    nextSecondaryRace,
    nextVisualLock,
    fieldTraits: mergedTraits,
    canBreakGate,
    anatomyNotes,
    zoneSummary,
  };
}

function formatAttackSummary(
  dmg: number,
  cd: number,
  heal?: number,
  shield?: number,
  dot?: number,
  defBreak?: number
): string {
  const parts = [`${dmg} Kraft`];
  if (heal) parts.push(`+${heal} LP`);
  if (shield) parts.push(`+${shield} Schild`);
  if (dot) parts.push(`${dot} Gift`);
  if (defBreak) parts.push('Rüstungsriss');
  if (cd > 0) parts.push(`CD ${cd}`);
  return parts.join(' · ');
}

function toRoman(num: number): string {
  if (num <= 1) return 'I';
  if (num === 2) return 'II';
  if (num === 3) return 'III';
  if (num === 4) return 'IV';
  if (num === 5) return 'V';
  return `G${num}`;
}

// ============================================================================
// GACHA SUMMONING POOL (100% Real Local BASE_SPECIES Sprites, 50 Pity, 3-4-3)
// ============================================================================
export interface GachaPullResult {
  pulled: CreatureSpecimen[];
  nextPity: number;
}

const STANDARD_RACE_POOL_WEIGHTS: Array<{ race: RaceId; weight: number }> = [
  { race: RaceId.Natuerlich, weight: 10 },
  { race: RaceId.Pflanzlich, weight: 10 },
  { race: RaceId.Mechanisch, weight: 10 },
  { race: RaceId.Insekt, weight: 10 },
  { race: RaceId.Aquatisch, weight: 10 },
  { race: RaceId.Drakonisch, weight: 10 },
  { race: RaceId.Biohacked, weight: 10 },
  { race: RaceId.Untot, weight: 10 },
  { race: RaceId.Himmlisch, weight: 10 },
  { race: RaceId.Daemonisch, weight: 10 },
];

function rollSpeciesKey(mode: 'standard' | 'astral', wishRace: RaceId, stars: 3 | 4 | 5): string {
  if (mode === 'astral') {
    const focusChance = stars === 5 ? 0.84 : stars === 4 ? 0.72 : 0.56;
    if (Math.random() < focusChance) {
      return rollRandomSpeciesKeyByRace(wishRace);
    }
  }
  const totalWeight = STANDARD_RACE_POOL_WEIGHTS.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * totalWeight;
  for (const item of STANDARD_RACE_POOL_WEIGHTS) {
    r -= item.weight;
    if (r <= 0) return rollRandomSpeciesKeyByRace(item.race);
  }
  return rollRandomSpeciesKeyByRace(RaceId.Mechanisch);
}

export function performGachaPull(
  count: 1 | 10,
  mode: 'standard' | 'astral',
  currentPity: number,
  wishRace: RaceId
): GachaPullResult {
  let pity = currentPity;
  const starsRolled: Array<3 | 4 | 5> = [];

  for (let i = 0; i < count; i++) {
    pity += 1;
    if (pity >= 50) {
      starsRolled.push(5);
      pity = 0;
    } else {
      const roll = Math.random() * 100;
      if (roll < 7) {
        starsRolled.push(5);
        pity = 0;
      } else if (roll < 35) {
        // 7..35 = 28% for 4★
        starsRolled.push(4);
      } else {
        // 65% for 3★
        starsRolled.push(3);
      }
    }
  }

  // Guarantee at least one 4★+ in every 10-pull
  if (count === 10 && !starsRolled.some((s) => s >= 4)) {
    starsRolled[4] = 4; // Center highlight slot
  }

  const pulled = starsRolled.map((stars) => {
    const key = rollSpeciesKey(mode, wishRace, stars);
    return createSpecimenFromBase(key, stars, 1);
  });

  return { pulled, nextPity: pity };
}

// ============================================================================
// 6 PURE SUPPORT TRAINER CLASSES & 3-BRANCH PARCHMENT TALENT TREES (0 DMG!)
// ============================================================================
export interface TrainerSkillDef {
  id: string;
  name: string;
  cooldown: number;
  summary: string;
}

export interface TrainerBranchDef {
  title: string;
  bonusPerRank: string;
}

export interface TrainerClassDef {
  id: TrainerClassId;
  name: string;
  roleTag: string;
  description: string;
  accent: 'cyan' | 'amber';
  branches: [TrainerBranchDef, TrainerBranchDef, TrainerBranchDef];
  skills: [TrainerSkillDef, TrainerSkillDef, TrainerSkillDef];
}

export const TRAINER_CLASSES: Record<TrainerClassId, TrainerClassDef> = {
  [TrainerClassId.Priester]: {
    id: TrainerClassId.Priester,
    name: 'Priester',
    roleTag: 'Heilung · Cleanse · Wiederbelebung',
    description:
      'Reiner Licht-Unterstützer (0 eigener Schaden): Heilt schwere Wunden, läutert Flüche und erweckt gefallene Team-Monster wieder zum Leben.',
    accent: 'cyan',
    branches: [
      { title: 'Gnadenstrom', bonusPerRank: '+12 % Heilwirkung auf alle Gebete' },
      { title: 'Läuterungsglocke', bonusPerRank: '+10 % Max-LP Lichtschild bei Cleanse' },
      { title: 'Seelenanker', bonusPerRank: '+15 % Wiederbelebungs-LP nach Res' },
    ],
    skills: [
      {
        id: 'priest_heal',
        name: 'Geweihtes Feld',
        cooldown: 0,
        summary: 'Heilt alle lebenden Monster um 22 % LP & reinigt 1 Debuff',
      },
      {
        id: 'priest_cleanse_ward',
        name: 'Aureolen-Segen',
        cooldown: 2,
        summary: 'Starke Einzelheilung (42 % LP) + Läuterung & Segensschild (CD 2)',
      },
      {
        id: 'priest_resurrect',
        name: 'Seelen-Auferstehung',
        cooldown: 3,
        summary: 'Belebt ein gefallenes Monster mit 45 % LP wieder (oder Gruppenheilung, CD 3)',
      },
    ],
  },
  [TrainerClassId.Waechter]: {
    id: TrainerClassId.Waechter,
    name: 'Wächter',
    roleTag: 'Rüstungs-Buffs · 25 %-Tank-Schwelle',
    description:
      'Besitzt einen eigenen Trainer-Tank-HP-Balken: Fängt oberhalb seiner 25 %-Mindest-HP-Schwelle aktiv 38 % des Monster-Schadens ab, stirbt an der Schwelle niemals und regeneriert.',
    accent: 'amber',
    branches: [
      { title: 'Bollwerk-Platten', bonusPerRank: '+8 % mehr abgefangener Schaden oberhalb 25 % HP' },
      { title: 'Eiserner Atem', bonusPerRank: '+7 % Wächter-HP-Regeneration pro Runde' },
      { title: 'Bastions-Schwur', bonusPerRank: '+12 % stärkere Team-Schilde' },
    ],
    skills: [
      {
        id: 'guard_bulwark',
        name: 'Stahlwall-Ruf',
        cooldown: 0,
        summary: 'Gewährt allen Monstern +18 % Schild & regeneriert 12 % Wächter-HP',
      },
      {
        id: 'guard_aegis',
        name: 'Ägis-Verriegelung',
        cooldown: 2,
        summary: '+35 % DEF-Buff für 2 Rd. & 22 % Wächter-Selbstheilung (CD 2)',
      },
      {
        id: 'guard_fortress',
        name: 'Unbrechbare Bastion',
        cooldown: 3,
        summary: 'Großer Team-Schild (32 % Max-LP) & volle Wächter-Bereitschaft (CD 3)',
      },
    ],
  },
  [TrainerClassId.Magier]: {
    id: TrainerClassId.Magier,
    name: 'Magier',
    roleTag: 'Reiner ATK-, Krit- & Tempo-Buffer',
    description:
      'Arkane Resonanz-Leitung (0 eigener Schaden!): Verstärkt Angriffskraft, kritische Trefferchance und Initiative deiner Monster massiv.',
    accent: 'cyan',
    branches: [
      { title: 'Äther-Fokus', bonusPerRank: '+9 % stärkerer Angriffs-Buff auf Monster' },
      { title: 'Sternen-Präzision', bonusPerRank: '+6 % zusätzliche Krit-Chance für das Team' },
      { title: 'Zeitschleife', bonusPerRank: '+8 % Zugleisten-Schub bei jedem Magier-Zauber' },
    ],
    skills: [
      {
        id: 'mage_empower',
        name: 'Arkane Klinge',
        cooldown: 0,
        summary: '+28 % Angriffskraft für alle eigenen Monster (2 Rd.)',
      },
      {
        id: 'mage_haste',
        name: 'Chrono- Impuls',
        cooldown: 2,
        summary: '+25 % Initiative-Schub & Tempo-Buff für das gesamte Team (CD 2)',
      },
      {
        id: 'mage_crit_surge',
        name: 'Astral-Konvergenz',
        cooldown: 3,
        summary: '+35 % ATK & +25 % Krit-Chance für 2 Runden (0 Eigenschaden, CD 3)',
      },
    ],
  },
  [TrainerClassId.Schamane]: {
    id: TrainerClassId.Schamane,
    name: 'Schamane',
    roleTag: '3-fach-Hybrid (Priester + Wächter + Magier)',
    description:
      'Harmonischer 3-fach-Hybrid: Wirkt Heilung, Verteidigungs-Schild und Angriffs-/Tempo-Buff gleichzeitig – vielseitig, aber moderater skaliert als Einzel-Spezialisten.',
    accent: 'cyan',
    branches: [
      { title: 'Lebenswurzel', bonusPerRank: '+9 % mehr Totem-Heilung' },
      { title: 'Steinrinde', bonusPerRank: '+9 % stärkere Totem-Schilde & Rüstung' },
      { title: 'Sturmgeist', bonusPerRank: '+7 % mehr Totem-ATK & Tempo' },
    ],
    skills: [
      {
        id: 'shaman_triad',
        name: 'Dreiklang-Totem',
        cooldown: 0,
        summary: 'Gleichzeitig: +14 % LP Heilung, +12 % Schild & +16 % ATK (2 Rd.)',
      },
      {
        id: 'shaman_wind_earth',
        name: 'Geisterpfad-Gesang',
        cooldown: 2,
        summary: '+18 % Heilung, +20 % DEF-Buff & +15 % Zugleiste für alle (CD 2)',
      },
      {
        id: 'shaman_ancestral',
        name: 'Ahnen-Harmonie',
        cooldown: 3,
        summary: 'Großer 3-fach-Segen: +24 % LP, +22 % Schild, +22 % ATK/Tempo (CD 3)',
      },
    ],
  },
  [TrainerClassId.Ritualist]: {
    id: TrainerClassId.Ritualist,
    name: 'Ritualist',
    roleTag: 'Feind-Sabotage & Lebensraub-Pakt',
    description:
      'Dunkler Saboteur (0 direkter Schaden): Bricht feindliche Rüstung, belegt Gegner mit Schwäche-/Verlangsamungs-Flüchen und knüpft Lebensraub-Pakte.',
    accent: 'amber',
    branches: [
      { title: 'Rostfluch', bonusPerRank: '+8 % stärkerer Rüstungsbruch auf Feinde' },
      { title: 'Schattenfessel', bonusPerRank: '+8 % stärkere Feind-Schwächung & Verlangsamung' },
      { title: 'Blutpakt', bonusPerRank: '+10 % Lebensraub für verbündete Monster' },
    ],
    skills: [
      {
        id: 'ritual_armor_break',
        name: 'Schatten-Ernte',
        cooldown: 0,
        summary: 'Rüstungsbruch (-30 % DEF) auf alle Feinde für 2 Runden (0 Schaden)',
      },
      {
        id: 'ritual_enfeeble',
        name: 'Siechender Bann',
        cooldown: 2,
        summary: 'Schwäche (-25 % Feind-ATK), Verlangsamung & Heilblockade (2 Rd., CD 2)',
      },
      {
        id: 'ritual_lifesteal',
        name: 'Seelenblut-Pakt',
        cooldown: 3,
        summary: 'Gewährt deinem Team +35 % Lebensraub & bricht Feind-Schilde (CD 3)',
      },
    ],
  },
  [TrainerClassId.Ingenieur]: {
    id: TrainerClassId.Ingenieur,
    name: 'Ingenieur',
    roleTag: 'Ätherschilde · Spulen · Cooldown-Reset',
    description:
      'Steampunk-Taktiker (0 eigener Schaden): Errichtet Ätherschilde, mehrrundige Reparatur-Spulen und setzt per Relais-Übertaktung Monster-Cooldowns sofort auf 0.',
    accent: 'amber',
    branches: [
      { title: 'Kondensator-Kern', bonusPerRank: '+12 % stärkere Ätherschilde' },
      { title: 'Reparatur-Drohne', bonusPerRank: '+8 % mehr LP pro Spulen-Tick' },
      { title: 'Übertaktungs-Relais', bonusPerRank: '+12 % extra Zug-Vorschub bei Cooldown-Reset' },
    ],
    skills: [
      {
        id: 'eng_shield_coil',
        name: 'Ätherschild-Spule',
        cooldown: 0,
        summary: '+20 % Team-Ätherschild & 2 Rd. Reparatur-Regeneration',
      },
      {
        id: 'eng_overclock',
        name: 'Relais-Übertaktung',
        cooldown: 2,
        summary: 'Setzt alle Cooldowns deines stärksten Monsters auf 0 + 45 % Zugleiste (CD 2)',
      },
      {
        id: 'eng_tesla_dome',
        name: 'Kupferkuppel-Feld',
        cooldown: 3,
        summary: '+30 % Ätherschild, +25 % DEF & -1 Runde Cooldown für alle (CD 3)',
      },
    ],
  },
};

export const ALL_TRAINER_CLASSES: TrainerClassDef[] = Object.values(TRAINER_CLASSES);

// ============================================================================
// RELAY TOWER (1..100+) & 8 FACTION TRIAL TOWERS WAVE GENERATORS
// ============================================================================
export interface BattleEncounterConfig {
  mode: 'relay' | 'faction';
  stage: number;
  factionRace?: RaceId;
  title: string;
  enemies: CreatureSpecimen[];
  rewards: {
    essence: number;
    ashScrolls: number;
    astralScrolls: number;
    phenotypeSeals: number;
    bonusCardRace?: RaceId;
  };
}

export function buildRelayEncounter(stage: number): BattleEncounterConfig {
  const isBossStage = stage % 5 === 0;
  const scale = 0.82 + stage * 0.14;
  const stars: 3 | 4 | 5 = stage >= 25 ? 5 : stage >= 10 ? 4 : 3;

  const enemies: CreatureSpecimen[] = [];
  if (isBossStage) {
    // Boss Wave featuring SPRITE_ASSETS.alphaRelais + 2 escort constructs
    const escortLeftKey = ALL_BASE_KEYS[(stage * 3) % ALL_BASE_KEYS.length];
    const escortRightKey = ALL_BASE_KEYS[(stage * 5 + 2) % ALL_BASE_KEYS.length];

    const bossBase = createSpecimenFromBase('eisenkiefer', 5, scale * 1.18);
    const alphaBoss: CreatureSpecimen = {
      ...bossBase,
      uid: `boss_alpha_${stage}`,
      name: `Alpha-Relaiswächter S${stage}`,
      primaryRace: stage % 10 === 0 ? RaceId.Drakonisch : RaceId.Mechanisch,
      secondaryRace: RaceId.Biohacked,
      dnaLabel: 'Relais-Alpha · Koloss',
      imageUrl: SPRITE_ASSETS.alphaRelais,
      isBoss: true,
      attack1: {
        name: 'Hochspannungs-Klaue',
        damage: Math.round(32 * (0.9 + stage * 0.05)),
        cooldown: 0,
        summary: 'Schwerer Relais-Hieb',
      },
      attack2: {
        name: 'Äther-Entladung',
        damage: Math.round(28 * (0.9 + stage * 0.05)),
        cooldown: 2,
        selfShield: Math.round(35 * scale),
        aoe: true,
        summary: 'Flächen-Entladung + Reaktorschild',
      },
    };

    enemies.push(createSpecimenFromBase(escortLeftKey, stars, scale * 0.88));
    enemies.push(alphaBoss);
    enemies.push(createSpecimenFromBase(escortRightKey, stars, scale * 0.88));
  } else {
    const count = stage === 1 ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const key = ALL_BASE_KEYS[(stage * 2 + i * 3) % ALL_BASE_KEYS.length];
      const e = createSpecimenFromBase(key, stars, scale * (i === 1 ? 1.02 : 0.92));
      e.name = `${e.name} (S${stage})`;
      enemies.push(e);
    }
  }

  return {
    mode: 'relay',
    stage,
    title: isBossStage
      ? `Nordpass-Relais · Boss-Stufe ${stage}`
      : `Nordpass-Relais · Stufe ${stage}`,
    enemies,
    rewards: {
      essence: 85 + stage * 25 + (isBossStage ? 120 : 0),
      ashScrolls: isBossStage ? 4 : 1,
      astralScrolls: 0,
      phenotypeSeals: 0,
    },
  };
}

export function buildFactionEncounter(race: RaceId, stage: number): BattleEncounterConfig {
  const raceKeys = getSpeciesKeysByRace(race);
  const leftKey = raceKeys[(stage * 2) % raceKeys.length];
  const leaderKey = raceKeys[(stage * 3 + 1) % raceKeys.length];
  const rightKey = raceKeys[(stage * 5 + 2) % raceKeys.length];
  const scale = 0.85 + stage * 0.16;
  const stars: 3 | 4 | 5 = stage >= 12 ? 5 : stage >= 5 ? 4 : 3;
  const isMilestone = stage % 3 === 0;

  const enemies: CreatureSpecimen[] = [
    createSpecimenFromBase(leftKey, stars, scale * 0.92),
    createSpecimenFromBase(leaderKey, stars, scale * (isMilestone ? 1.15 : 1.04)),
    createSpecimenFromBase(rightKey, stars, scale * 0.9),
  ];
  enemies[1].name = `Erz-${enemies[1].name} F${stage}`;
  if (isMilestone) {
    enemies[1].isBoss = true;
  }

  return {
    mode: 'faction',
    stage,
    factionRace: race,
    title: `Prüfungsturm: ${race} · Stufe ${stage}`,
    enemies,
    rewards: {
      essence: 95 + stage * 28,
      ashScrolls: isMilestone ? 3 : 1,
      astralScrolls: 0,
      phenotypeSeals: 0,
    },
  };
}

// ============================================================================
// BLIND ORGAN-FUSION ROLL HELPER (SURPRISE MUTATION AT ALTAR DER FUSION)
// ============================================================================
export function rollBlindOrganZone(base: CreatureSpecimen, donor: CreatureSpecimen): OrganZone {
  const zones: OrganZone[] = ['head', 'dorsal', 'limbs'];
  // Prefer zones where donor actually introduces a distinct organ if available, else uniform 1/3 roll
  const distinctZones = zones.filter((z) => {
    const donorKey = donor.organSlots[z];
    return donorKey !== base.organSlots[z];
  });
  const pool = distinctZones.length > 0 ? distinctZones : zones;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getBlindRevealAbilityInfo(
  zone: OrganZone,
  preview: OrganFusionPreview
): { organLabel: string; abilityTitle: string; abilityDetail: string } {
  const mythicHeader =
    preview.newGeneration <= 1
      ? `ESSENZ-VERSCHMELZUNG · GEN-${preview.newGeneration}`
      : `SEELENBUND · GEN-${preview.newGeneration}`;

  if (zone === 'head') {
    return {
      organLabel: mythicHeader,
      abilityTitle: preview.attack1.name,
      abilityDetail: preview.attack1.summary,
    };
  }
  if (zone === 'dorsal') {
    return {
      organLabel: mythicHeader,
      abilityTitle: preview.passiveCore.name,
      abilityDetail: preview.passiveCore.summary,
    };
  }
  return {
    organLabel: mythicHeader,
    abilityTitle: preview.attack2.name,
    abilityDetail: preview.attack2.summary,
  };
}

// ============================================================================
// OFFICIAL WORLD LORE (CHRONICLE & BESTIARY CODEX)
// ============================================================================
export interface WorldLoreChapter {
  id: string;
  roman: string;
  title: string;
  body: string;
}

export const WORLD_LORE_CHAPTERS: WorldLoreChapter[] = [
  {
    id: 'lore_unbelief',
    roman: 'I',
    title: 'Das Zeitalter des Unglaubens & Der Dämonenfall',
    body:
      'Weil die Menschen weder an das Himmelreich noch an Dämonen glaubten, erstarkten die Dämonen unbemerkt im Abgrund und fielen über die Welt her. Sie vermischten sich mit Menschen und Tieren – der Ursprung aller Untoten –, lehrten ihre fanatischen Anhänger das verbotene Biohacking und wandelten als Dämonische schließlich selbst leibhaftig auf der Erde.',
  },
  {
    id: 'lore_renegades',
    roman: 'II',
    title: 'Das Schweigen des Himmels & Die Zwei Gaben',
    body:
      'Natürliche Tiere, Pflanzliche Wächter, Schwärme und Himmlische stehen auf der Seite der Schöpfung – doch das Himmelreich griff nicht ein. Nur wenige abtrünnige Himmelswesen wandten sich vom Ur-Schöpfer ab, um die Menschheit vor der Auslöschung zu bewahren, und schenkten ihr zwei heilige Gaben: den Altar der Fusion und den Klassen-Skilltree der Gesegneten (Priester, Wächter, Magier, Schamane, Ritualist, Ingenieur).',
  },
  {
    id: 'lore_automata',
    roman: 'III',
    title: 'Der Krieg der Automaten-Waffen',
    body:
      'Aus letzter Verzweiflung schmiedeten die Menschen Mechanische Kampfautomaten und zündeten schließlich verheerende Automaten-Waffen. Sie gewannen den Krieg, verwüsteten jedoch die gesamte Erde und löschten dabei fast alle Dämonen – aber auch nahezu alle abtrünnigen Himmelswesen – aus.',
  },
  {
    id: 'lore_shattered',
    roman: 'IV',
    title: 'Die Gespaltene Trümmerwelt',
    body:
      'Heute liegt die Aschenwelt in Trümmern, zerrissen zwischen fanatischen Himmels-Städten (die den Gefallenen Engeln voll Inbrunst für den Altar der Fusion danken), extremen Dämonen-Städten (erfüllt von brennendem Hass auf das untätige Himmelreich) und den freien Überlebenden dazwischen.',
  },
];

export const RACE_LORE_CODEX: Record<
  RaceId,
  { allegiance: string; originText: string }
> = {
  [RaceId.Natuerlich]: {
    allegiance: 'Seite der Schöpfung · Ur-Wildnis',
    originText:
      'Echte Tiere der ursprünglichen Schöpfung. Trotz des schweigenden Himmelreichs verteidigten sie Wälder und freie Überlebende gegen die Dämonenflut.',
  },
  [RaceId.Pflanzlich]: {
    allegiance: 'Seite der Schöpfung · Lebendiger Forst',
    originText:
      'Erwachte Flora der Schöpfung, deren Sporen und Dornen nach den verheerenden Automaten-Waffen die verwüsteten Krater der Erde überwucherten.',
  },
  [RaceId.Aquatisch]: {
    allegiance: 'Tiefsee-Abgrund · Leviathan-Brut',
    originText:
      'Uralte Raubwesen der lichtlosen Tiefseegräben, die den Feuersturm der Automaten-Waffen unter gewaltigem Wasserdruck überdauerten und nun an den Küsten der Aschenwelt jagen.',
  },
  [RaceId.Insekt]: {
    allegiance: 'Seite der Schöpfung · Aschenschwärme',
    originText:
      'Uralte Chitinschwärme der Schöpfung, die das Feuer der Automaten-Waffen unter der Erde überdauerten und heute zwischen den freien Ruinen jagen.',
  },
  [RaceId.Untot]: {
    allegiance: 'Gezeichnete des Einfalls · Dämonenblut-Erbe',
    originText:
      'Entstanden im ersten Dämonenkrieg, als einfallende Dämonen ihr Wesen gewaltsam mit Menschen und Tieren vermischten und ruhelose Gebeine hinterließen.',
  },
  [RaceId.Biohacked]: {
    allegiance: 'Kult-Alchemie · Verbotene Dämonenlehre',
    originText:
      'Schöpfungen des Biohackings, das die Dämonen einst ihren menschlichen Anhängern beibrachten und das in extremen Kult-Laboren der Trümmerwelt weiterlebt.',
  },
  [RaceId.Drakonisch]: {
    allegiance: 'Sturmgipfel · Herrscher der Lüfte',
    originText:
      'Geflügelte Raubvögel, Greifen, Basilisken und Wyvern-Drachen der ascheverhangenen Höhenwinde, die über den Ruinen kreisen und mit Schwingen und Klauen herrschen.',
  },
  [RaceId.Mechanisch]: {
    allegiance: 'Menschliche Verzweiflung · Kriegsautomaten',
    originText:
      'Aus Not geschmiedete Automaten, Bergungsdroiden und Uhrwerkwächter der Menschheit – von stoischen Helfern bis zu kalten Belagerungsmaschinen.',
  },
  [RaceId.Himmlisch]: {
    allegiance: 'Obere Sphäre · Heiligtums-Wacht',
    originText:
      'Strenge, erhabene Hüter des Himmels in Elfenbein, Marmor, Porzellanmasken und goldenen Ophanim-Ringen, die über die Ordnung über Ashfall wachen.',
  },
  [RaceId.Daemonisch]: {
    allegiance: 'Tiefer Hof · Abgrund-Adel & Unholde',
    originText:
      'Dekadente Fürsten in Karmesinsamt und Goldfiligran Seite an Seite mit bizarren Kreaturen der bodenlosen Schluchten unter Ashfall.',
  },
};

// ============================================================================
// ALL 6 CALIBRATED OVERWORLD HUB POIS (NOBLE TYPOGRAPHY DIRECTLY UNDER BUILDINGS)
// ============================================================================
export const WORLD_POIS: PoiDef[] = [
  {
    id: PoiId.Relay,
    title: 'NORDPASS-RELAIS',
    hubSubtitle: 'Haupt-Kampfturm',
    actionWord: 'Relais-Turm',
    nx: 0.565,
    ny: 0.205,
    labelNx: 0.565,
    labelNy: 0.205,
    radius: 0.115,
    accent: 'amber',
  },
  {
    id: PoiId.Gate,
    title: 'TOR DER FRAKTIONEN',
    hubSubtitle: '10 Fraktions-Prüfungen',
    actionWord: 'Fraktionen',
    nx: 0.535,
    ny: 0.395,
    labelNx: 0.535,
    labelNy: 0.395,
    radius: 0.11,
    accent: 'amber',
  },
  {
    id: PoiId.Watchtower,
    title: 'HALLE DER GESEGNETEN',
    hubSubtitle: '6 Trainer-Klassen & Skilltree',
    actionWord: 'Gesegnete',
    nx: 0.24,
    ny: 0.435,
    labelNx: 0.24,
    labelNy: 0.435,
    radius: 0.115,
    accent: 'cyan',
  },
  {
    id: PoiId.Shrine,
    title: 'SCHREIN DER RUFE',
    hubSubtitle: 'Körperteile beschwören',
    actionWord: 'Teile ziehen',
    nx: 0.495,
    ny: 0.558,
    labelNx: 0.495,
    labelNy: 0.558,
    radius: 0.115,
    accent: 'cyan',
  },
  {
    id: PoiId.Camp,
    title: 'THE SANCTUM · ALTAR',
    hubSubtitle: 'Chimären am Altar montieren',
    actionWord: 'The Sanctum',
    nx: 0.255,
    ny: 0.648,
    labelNx: 0.255,
    labelNy: 0.648,
    radius: 0.12,
    accent: 'amber',
  },
  {
    id: PoiId.Spores,
    title: 'SPOREN-CHRONIK',
    hubSubtitle: 'AFK-Beute, Lore & Krämer',
    actionWord: 'Chronik',
    nx: 0.765,
    ny: 0.625,
    labelNx: 0.765,
    labelNy: 0.625,
    radius: 0.12,
    accent: 'cyan',
  },
];

// ============================================================================
// PERSISTENT SAVE STATE (CRASH-SAFE LOCALSTORAGE WITHOUT BASE64 STRINGS!)
// ============================================================================
export interface GameSaveData {
  version: number;
  roster: CreatureSpecimen[];
  teamUids: string[]; // Up to 3 active team monster UIDs
  ashScrolls: number;
  astralScrolls: number;
  phenotypeSeals: number;
  essence: number;
  pityCounter: number;
  astralWishRace: RaceId;
  relayMaxStage: number;
  factionStages: Record<RaceId, number>;
  trainerClass: TrainerClassId;
  trainerTalents: Record<TrainerClassId, [number, number, number]>;
  afkLastClaimAt: number;
  totalPulls: number;
  totalFusions: number;
  totalVictories: number;
  claimedChronicleIds: string[];
  scrollGrant1000Applied?: boolean;
}

const SAVE_STORAGE_KEY = 'aschenwald_gacha_rpg_v2';

export function createInitialGameSave(): GameSaveData {
  // New savegames start with Row 0 (Silberrücken), combat starter squad, and 10 Schriftrollen:
  const starter1 = createSpecimenFromBase('silberruecken', 3, 1);
  const starter2 = createSpecimenFromBase('eisenkiefer', 3, 1);
  const starter3 = createSpecimenFromBase('dornenschlund', 3, 1);

  return {
    version: 2,
    roster: [starter1, starter2, starter3],
    teamUids: [starter1.uid, starter2.uid, starter3.uid],
    ashScrolls: 10,
    astralScrolls: 0,
    phenotypeSeals: 10,
    essence: 1500,
    pityCounter: 0,
    astralWishRace: RaceId.Untot,
    relayMaxStage: 1,
    factionStages: {
      [RaceId.Natuerlich]: 1,
      [RaceId.Pflanzlich]: 1,
      [RaceId.Mechanisch]: 1,
      [RaceId.Insekt]: 1,
      [RaceId.Aquatisch]: 1,
      [RaceId.Drakonisch]: 1,
      [RaceId.Biohacked]: 1,
      [RaceId.Untot]: 1,
      [RaceId.Himmlisch]: 1,
      [RaceId.Daemonisch]: 1,
    },
    trainerClass: TrainerClassId.Schamane,
    trainerTalents: {
      [TrainerClassId.Priester]: [1, 1, 1],
      [TrainerClassId.Waechter]: [1, 1, 1],
      [TrainerClassId.Magier]: [1, 1, 1],
      [TrainerClassId.Schamane]: [1, 1, 1],
      [TrainerClassId.Ritualist]: [1, 1, 1],
      [TrainerClassId.Ingenieur]: [1, 1, 1],
    },
    afkLastClaimAt: Date.now() - 1000 * 60 * 12,
    totalPulls: 0,
    totalFusions: 0,
    totalVictories: 0,
    claimedChronicleIds: [],
    scrollGrant1000Applied: true,
  };
}

export function getMaxTalentPoints(relayMaxStage: number): number {
  return Math.min(9, 3 + Math.floor(relayMaxStage / 2));
}

export function saveGameToStorage(state: GameSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    // CRITICAL: Never store data:image/png;base64 strings in localStorage,
    // and NEVER replace forged/AI creature URLs with static BASE_SPECIES sprites!
    const compactRoster = state.roster.map((m) => {
      const isForgedOrAi = Boolean(m.isAiForged) || m.uid.startsWith('forged5_');
      const fallbackUrl =
        BASE_SPECIES[m.speciesKey]?.imageUrl ?? SPRITE_ASSETS.mechanisch;
      const safeUrl = isForgedOrAi
        ? ''
        : m.imageUrl.startsWith('data:')
          ? fallbackUrl
          : m.imageUrl;
      return {
        ...m,
        hp: m.maxHp,
        imageUrl: safeUrl,
      };
    });
    const payload: GameSaveData = {
      ...state,
      roster: compactRoster,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Fail-safe against private mode or quota limits
  }
}

export function loadGameFromStorage(): GameSaveData {
  if (typeof window === 'undefined') return createInitialGameSave();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialGameSave();
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.roster) || parsed.roster.length < 1) {
      return createInitialGameSave();
    }
    const baseInit = createInitialGameSave();

    // Sanitize roster & re-bind valid local image URLs (strictly purging any invalid/banned keys)
    const sanitizeKey = (key: string | undefined, fallbackRace: RaceId): string => {
      if (key && BASE_SPECIES[key]) return key;
      return fallbackRace === RaceId.Untot ? 'skelettritter' : getSpeciesKeyByRace(fallbackRace);
    };

    const hydratedRoster = parsed.roster.map((m) => {
      const isForged5 = typeof m.uid === 'string' && m.uid.startsWith('forged5_');
      const isAiForged = Boolean(m.isAiForged);
      const baseKey = sanitizeKey(m.speciesKey, m.primaryRace);
      const baseUrl = BASE_SPECIES[baseKey].imageUrl;
      const cleanSlots: OrganSlots =
        isForged5 || isAiForged
          ? {
              head: m.organSlots?.head || m.name,
              dorsal: m.organSlots?.dorsal || m.name,
              limbs: m.organSlots?.limbs || m.name,
              arms: m.organSlots?.arms,
              legs: m.organSlots?.legs,
            }
          : {
            head: sanitizeKey(m.organSlots?.head, m.primaryRace),
            dorsal: sanitizeKey(m.organSlots?.dorsal, m.primaryRace),
            limbs: sanitizeKey(m.organSlots?.limbs, m.primaryRace),
          };
      const slotDiffKey =
        cleanSlots.head !== baseKey
          ? cleanSlots.head
          : cleanSlots.dorsal !== baseKey
            ? cleanSlots.dorsal
            : cleanSlots.limbs !== baseKey
              ? cleanSlots.limbs
              : undefined;
      const cleanPartnerKey =
        m.partnerSpeciesKey && BASE_SPECIES[m.partnerSpeciesKey]
          ? m.partnerSpeciesKey
          : slotDiffKey
            ? slotDiffKey
            : m.generation > 0 && m.secondaryRace
              ? getSpeciesKeyByRace(m.secondaryRace)
              : undefined;

      // Sanitize legacy false "Reinblut" label when two different species of the same race were fused
      let cleanDnaLabel = m.dnaLabel;
      if (
        m.generation > 0 &&
        cleanPartnerKey &&
        cleanPartnerKey !== baseKey &&
        cleanDnaLabel?.includes('Reinblut')
      ) {
        cleanDnaLabel = `Fraktionsbund ${m.primaryRace}`;
      }

      // Hydrate or reconstruct multi-generational inheritedVisualTraits for saved hybrids
      let cleanTraits: InheritedVisualTrait[] | undefined = Array.isArray(m.inheritedVisualTraits)
        ? m.inheritedVisualTraits.filter((t) => Boolean(t && t.partnerRace && t.dorsalKind))
        : undefined;
      if (m.generation > 0 && (!cleanTraits || cleanTraits.length === 0) && cleanPartnerKey) {
        const pTpl = BASE_SPECIES[cleanPartnerKey];
        cleanTraits = [
          classifyPartnerVisualTrait(
            cleanPartnerKey,
            pTpl?.race ?? m.secondaryRace ?? m.primaryRace,
            m.generation
          ),
        ];
      }

      const cleanFusionDNA: FusionDNA | undefined =
        m.generation > 0
          ? m.fusionDNA && Array.isArray(m.fusionDNA.traits) && m.fusionDNA.traits.length > 0
            ? {
                baseSpeciesId: baseKey,
                traits: m.fusionDNA.traits
                  .filter((t) => Boolean(t && BASE_SPECIES[t.partnerSpeciesId]))
                  .slice(-4),
              }
            : cleanTraits && cleanTraits.length > 0
              ? {
                  baseSpeciesId: baseKey,
                  traits: cleanTraits.map((t) => ({
                    partnerSpeciesId: t.partnerSpeciesKey,
                    partnerRace: t.partnerRace,
                  })),
                }
              : undefined
          : undefined;

      return {
        ...m,
        speciesKey: baseKey,
        partnerSpeciesKey: cleanPartnerKey,
        inheritedVisualTraits: cleanTraits,
        fusionDNA: cleanFusionDNA,
        dnaLabel: cleanDnaLabel,
        hp: m.maxHp,
        organSlots: cleanSlots,
        // Never overwrite forged/AI creatures with static BASE_SPECIES sprites!
        imageUrl: isForged5 || isAiForged ? '' : baseUrl,
      };
    });

    const validUids = new Set(hydratedRoster.map((m) => m.uid));
    let teamUids = (parsed.teamUids ?? []).filter((id) => validUids.has(id));
    if (teamUids.length === 0) {
      teamUids = hydratedRoster.slice(0, 3).map((m) => m.uid);
    }

    const nextAshScrolls =
      typeof parsed.ashScrolls === 'number' && Number.isFinite(parsed.ashScrolls)
        ? Math.max(0, Math.floor(parsed.ashScrolls))
        : baseInit.ashScrolls;
    const nextAstralScrolls =
      typeof parsed.astralScrolls === 'number' && Number.isFinite(parsed.astralScrolls)
        ? Math.max(0, Math.floor(parsed.astralScrolls))
        : 0;

    return {
      ...baseInit,
      ...parsed,
      roster: hydratedRoster,
      teamUids: teamUids.slice(0, 3),
      ashScrolls: nextAshScrolls,
      astralScrolls: nextAstralScrolls,
      scrollGrant1000Applied: true,
      factionStages: { ...baseInit.factionStages, ...(parsed.factionStages ?? {}) },
      trainerTalents: { ...baseInit.trainerTalents, ...(parsed.trainerTalents ?? {}) },
    };
  } catch {
    return createInitialGameSave();
  }
}

// ============================================================================
// SEASON CHRONICLE MILESTONES
// ============================================================================
export interface ChronicleQuest {
  id: string;
  title: string;
  progress: (s: GameSaveData) => number;
  target: number;
  rewardText: string;
  reward: {
    ashScrolls?: number;
    astralScrolls?: number;
    phenotypeSeals?: number;
    essence?: number;
  };
}

export const CHRONICLE_QUESTS: ChronicleQuest[] = [
  {
    id: 'q_pull_10',
    title: 'Schrein der Rufe: 10 Körperteile beschwören',
    progress: (s) => s.totalPulls,
    target: 10,
    rewardText: '+5 Schriftrollen · +200 Essenz',
    reward: { ashScrolls: 5, essence: 200 },
  },
  {
    id: 'q_pull_30',
    title: 'Sammler der Artefakte: 30 Körperteile beschwören',
    progress: (s) => s.totalPulls,
    target: 30,
    rewardText: '+10 Schriftrollen · +350 Essenz',
    reward: { ashScrolls: 10, essence: 350 },
  },
  {
    id: 'q_fuse_1',
    title: 'Gabe der Abtrünnigen: Erste Kreatur in der Schmiede erwecken',
    progress: (s) => s.totalFusions,
    target: 1,
    rewardText: '+5 Schriftrollen · +250 Essenz',
    reward: { ashScrolls: 5, essence: 250 },
  },
  {
    id: 'q_fuse_4',
    title: 'Meister der Schmiede: 4 Kreaturen erwecken',
    progress: (s) => s.totalFusions,
    target: 4,
    rewardText: '+10 Schriftrollen · +400 Essenz',
    reward: { ashScrolls: 10, essence: 400 },
  },
  {
    id: 'q_relay_5',
    title: 'Trümmerwelt-Durchbruch: Nordpass-Relais Stufe 5 erreichen',
    progress: (s) => s.relayMaxStage,
    target: 5,
    rewardText: '+10 Schriftrollen · +300 Essenz',
    reward: { ashScrolls: 10, essence: 300 },
  },
  {
    id: 'q_relay_15',
    title: 'Herr der Automaten-Ruinen: Relais-Stufe 15 bezwingen',
    progress: (s) => s.relayMaxStage,
    target: 15,
    rewardText: '+15 Schriftrollen · +500 Essenz',
    reward: { ashScrolls: 15, essence: 500 },
  },
];

// ============================================================================
// WEB AUDIO SFX
// ============================================================================
let sharedAudioCtx: AudioContext | null = null;

export function playSfx(
  kind: 'step' | 'swap' | 'heal' | 'shrine' | 'capture' | 'gate' | 'fusion' | 'hit' | 'victory',
  muted: boolean
): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'swap') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.11);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'heal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(528, now + 0.28);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (kind === 'capture') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.setValueAtTime(523, now + 0.11);
      osc.frequency.setValueAtTime(659, now + 0.22);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (kind === 'shrine') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.24);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (kind === 'gate') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.28);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (kind === 'fusion' || kind === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(330, now + 0.12);
      osc.frequency.setValueAtTime(440, now + 0.24);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.start(now);
      osc.stop(now + 0.48);
    } else if (kind === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.15);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  } catch {
    // Fail-safe
  }
}
