export const GLOBAL_CONCEPT_ART_STYLE_BASE =
  'Stylized dark fantasy concept art, hand-painted digital RPG card illustration (Darksiders / Warcraft aesthetic), bold chunky proportions, crisp inked contours, rich painterly shading, warm amber and ember rim lighting, subtle glowing energy accents. Dark atmospheric ashen wasteland background with cracked stone and glowing embers. Seamless visual transitions with overlapping armor plates, belts, chains, or organic tendrils.';

export const SIMPLIFIED_SAFE_FANTASY_STYLE_BASE =
  'Stylized tabletop fantasy RPG card illustration (Warcraft / Hearthstone concept art aesthetic), bold heroic proportions, crisp inked contours, rich hand-painted shading, warm golden-amber rim lighting, subtle glowing rune energy. Atmospheric ancient stone ruin background with warm glowing amber embers.';

export const SAFE_FANTASY_PROMPT_FOOTER =
  'T-rated tabletop fantasy RPG card illustration, clean fantasy art, non-gory, no blood, no text, no UI.';

// Purely visual, T-rated High-Fantasy animal/elemental archetype + armor descriptors for all 64 Ur-Wesen
export const SAFE_ARCHETYPE_VISUAL_MAP: Record<string, string> = {
  // 1. Natürlich
  fuchs: 'swift forest fox guardian with russet fur and bronze scout armor',
  zebra: 'striped plains war-steed guardian with silver-and-ebony barding',
  giraffe: 'horned savanna tall-guardian with golden-spotted hide and bronze plates',
  schlange: 'hooded emerald serpent guardian clad in bronze scale armor',
  nashorn: 'twin-horned stone-hide rhinoceros guardian in heavy iron-bronze plate',
  gorilla: 'mighty silverback ape guardian wearing primal bronze gauntlets',
  loewe: 'golden-maned royal lion guardian in ornate sun-bronze armor',
  elefant: 'ivory-tusked colossal war-elephant guardian in gilded bronze war-plate',
  // 2. Insekt
  nachtmotte: 'velvet lunar moth guardian with patterned wings and silver chitin',
  ameisenloewe: 'amber desert sand-beetle guardian with curved chitin mandibles',
  tausendfuessler: 'ruby-and-onyx segmented centipede guardian in lacquered carapace',
  hornisse: 'amber-and-obsidian winged hornet lancer in polished chitin armor',
  hirschkaefer: 'antler-mandibled bronze stag-beetle guardian in heavy carapace plate',
  vogelspinne: 'eight-eyed amber arachnid guardian in ornate chitin armor',
  gottesanbeterin: 'emerald blade-mantis guardian with crystalline wings and bronze trim',
  skorpion: 'obsidian-and-gold emperor scorpion guardian in royal carapace armor',
  // 3. Pflanzlich
  sporenpilz: 'bioluminescent forest mushroom treant guardian in mossy bark armor',
  wuestenkaktus: 'crowned desert cactus guardian in spiked emerald-and-ruby armor',
  wurzeldorn: 'ancient ironwood treant guardian with glowing amber sap runes',
  trauerweide: 'mystic silver-bark willow treant guardian with glowing teal foliage',
  lianenwuerger: 'jungle vine guardian woven from braided emerald lianas and bronze',
  blutrose: 'royal crimson-ruby rose sylvan guardian in emerald briar-plate armor',
  venusfliegenfalle: 'giant emerald orchid-snapper plant guardian with crimson-ruby petals',
  dorneneiche: 'antler-crowned ancient oak treant king in autumn-gold bark armor',
  // 4. Mechanisch
  schweissbrennerdrohne: 'brass-and-copper clockwork forge automaton with glowing blue lenses',
  kettenpanzerlaeufer: 'heavy iron steam-tank golem on geared caterpillar treads',
  uhrwerkassassine: 'sleek brass-and-steel clockwork duelist automaton with golden gears',
  kreissaegenautomaton: 'heavy iron foundry gear-golem with spinning bronze cog-shields',
  geschuetzzenturio: 'bronze-crested iron centurion automaton in legionary plate armor',
  lichtbogenwaechter: 'ornate bronze Tesla-coil sentinel automaton with cyan lightning arcs',
  dampfkolbenkoloss: 'colossal brass-and-iron steam-piston titan automaton',
  hochofengolem: 'forged cast-iron furnace golem glowing with warm molten amber light',
  // 5. Untot -> Spectral Relic / Ancient Wraithplate High-Fantasy Guardians
  seuchenghul: 'spectral shadow-prowler guardian in ancient rune-bound relic armor',
  bansheegeist: 'ethereal cyan spirit valkyrie shrouded in flowing starlight veil robes',
  mumienpriester: 'ancient desert pharaoh guardian wrapped in golden rune-linen and bronze',
  henkerwiedergaenger: 'hooded iron dread-sentinel knight in runic obsidian wraithplate armor',
  gruftklingenritter: 'crowned ancient wraithplate knight glowing with teal rune energy',
  knochenkoloss: 'colossal ornate bone-crest relic golem bound in engraved bronze chains',
  vampirfuerst: 'noble crimson-ruby dusk-lord knight in fluted gothic plate with wing cloak',
  phylakteriumlich: 'crowned arcane arch-mage guardian in ancient wraithplate with cyan lantern core',
  // 6. Biohacked -> Alchemical Crystal & Brass Construct Guardians
  fleischamalgam: 'hulking alchemical stone-and-brass golem construct with glowing emerald runes',
  seuchentanktraeger: 'copper-armored alchemical construct carrying glowing emerald crystal flasks',
  saeurebluthybride: 'agile emerald-scaled alchemical drake-hybrid with glowing emerald venom-energy runes',
  knochenklingensubjekt: 'ivory crystal-blade warrior construct in bronze-and-iron alchemical armor',
  vielaugenhomunkulus: 'mystic alchemical homunculus sentinel studded with glowing golden arcane orbs',
  aetzgiftmutant: 'emerald-armored alchemical juggernaut with glowing jade potion canisters',
  elektrohirnexperiment: 'arcane crystal-dome psi-construct crackling with cyan lightning coils',
  stimmberserker: 'colossal emerald-powered alchemical champion in heavy bronze piston gauntlets',
  // 7. Aquatisch
  muraene: 'deep-sea teal moray-drake guardian with bioluminescent fin crests',
  koenigskrabbe: 'barnacle-armored crimson-ruby king-crab guardian with massive shell pincers',
  panzerschildkroete: 'ancient slate-shelled snapping-turtle guardian in coral-bronze armor',
  hammerhai: 'armored slate-blue hammerhead shark warrior with silver fin-plates',
  tiefseeanglerfisch: 'bioluminescent indigo deep-sea lantern-fish guardian with glowing cyan lure',
  krokodil: 'emerald-scaled river-crocodile guardian in heavy bronze ridge armor',
  riesenkrake: 'royal abyssal kraken guardian with bioluminescent tentacles and bronze armor',
  weisserhai: 'apex ocean-silver great shark warrior in weathered bronze sea-plate',
  // 8. Drakonisch
  schattenrabe: 'obsidian-feathered giant raven guardian in dark bronze talon armor',
  knochengeier: 'ivory-crested mountain condor guardian in weathered bronze armor',
  nachteule: 'silver-feathered horned great-owl guardian with glowing golden eyes',
  vampirfledermaus: 'winged dusk-bat guardian in charcoal fur and crimson-ruby bronze armor',
  sturmkondor: 'storm-winged thunder-condor guardian crackling with golden wind sparks',
  basilisk: 'emerald-scaled winged cockatrice-drake guardian with crimson-ruby crest feathers',
  greifadler: 'majestic royal eagle-griffin guardian in gilded antique-gold war armor',
  wyverndrache: 'horned obsidian-and-ember wyvern dragon guardian in forged dragonscale armor',
};

const SAFE_RACE_FACTION_MAP: Record<string, string> = {
  Natürlich: 'primal wildborn beast',
  Natuerlich: 'primal wildborn beast',
  Insekt: 'armored chitin carapace',
  Pflanzlich: 'ancient sylvan thornwood',
  Mechanisch: 'clockwork bronze-and-iron automaton',
  Untot: 'ancient wraithplate spectral relic',
  Biohacked: 'alchemical emerald-crystal construct',
  Aquatisch: 'abyssal tidal sea-guardian',
  Drakonisch: 'winged draconic sky-guardian',
};

export function extractArchetypeIdFromPartId(
  partId: string | undefined
): string | null {
  if (!partId || typeof partId !== 'string') return null;
  const match = partId.match(
    /^part_[a-z0-9]+_(?:head|torso|arms|legs)_([a-z0-9]+)$/i
  );
  return match ? match[1].toLowerCase() : null;
}

export function resolveCleanArchetypeVisual(options: {
  archetypeId?: string;
  partId?: string;
  race?: string;
  stars?: 3 | 4 | 5;
}): string {
  const key = (
    options.archetypeId ??
    extractArchetypeIdFromPartId(options.partId) ??
    ''
  )
    .trim()
    .toLowerCase();

  const known = SAFE_ARCHETYPE_VISUAL_MAP[key];
  const stars = options.stars ?? 4;
  const armorTier =
    stars >= 5
      ? 'gilded masterwork bronze-and-gold relic armor'
      : stars === 4
        ? 'ornate reinforced dark-bronze battle armor'
        : 'runic bronze adventure armor';

  if (known) {
    return `${known} (${armorTier})`;
  }

  const raceTheme =
    (options.race && SAFE_RACE_FACTION_MAP[options.race]) ||
    'mythical fantasy guardian';
  return `${raceTheme} in ${armorTier}`;
}

/**
 * PROMPT-SANITIZER VOR JEDEM NANO-BANANA-3-CALL:
 * 1. Ersetzt Gore-/Violence-/Undead-Trigger automatisch durch sichere High-Fantasy-Begriffe:
 *    - "Säure" / "Säureblut" / "acid" -> "glowing emerald venom-energy"
 *    - "Blut" / "blood" / "bleeding" -> "crimson ruby" / "glowing crimson ruby"
 *    - "Totenkopf" / "Schädel" / "skull" -> "ornate bone-crest"
 *    - "Leiche" / "Kadaver" / "corpse" / "carcass" -> "spectral dark-fantasy relic"
 *    - "Untot" / "undead" -> "ancient wraithplate"
 * 2. Entfernt "Fleisch", "flesh", "raw cutoffs", "body parts", "anatomical", "severed"
 *    sowie isolierte Abtrennungs-Phrasen restlos.
 */
export function sanitizeFantasyPromptText(rawText: string | undefined): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText;

  // 1. Strip isolated dismemberment/cutout headers first
  text = text
    .replace(/^ISOLATED[^:]*:\s*/gim, '')
    .replace(/\(no human legs\)/gi, '(coiled serpentine lower stance)')
    .replace(
      /\((?:no torso|no head|no arms|no legs|waist down|left and right[^)]*)\)/gi,
      ''
    )
    .replace(
      /,?\s*clean (?:modular )?(?:neck|shoulder|waist) (?:cut|socket|joints?)s?/gi,
      ''
    );

  // 2. Acid & Säureblut -> "glowing emerald venom-energy" (run BEFORE blood rules!)
  text = text
    .replace(
      /säureblut[a-zäöüß]*|saeureblut[a-zäöüß]*|acid[- ]?blood/gi,
      'glowing emerald venom-energy'
    )
    .replace(
      /verdauungssaft[a-zäöüß]*|digestive\s+acids?/gi,
      'glowing emerald venom-energy'
    )
    .replace(
      /acid[- ]?(?:green|veins?|hybrids?)|acid\s+droplets?/gi,
      'glowing emerald venom-energy'
    )
    .replace(
      /[a-zäöüß]*säure[a-zäöüß]*|[a-zäöüß]*saeure[a-zäöüß]*|[a-zäöüß]*ätz[a-zäöüß]*|\bacids?\b|\bacidic\b|\bcaustic\b/gi,
      'glowing emerald venom-energy'
    );

  // 3. Blood / Blut / bleeding -> "crimson ruby" / "glowing crimson ruby"
  text = text
    .replace(
      /blood[- ]?(?:stained|worn|soaked|drenched|spattered|covered)|blutverschmiert[a-zäöüß]*/gi,
      'crimson-ruby etched'
    )
    .replace(/blood[- ]?fangs?/gi, 'crimson-ruby fangs')
    .replace(/blood[- ]?(?:red|crimson)|blutrot[a-zäöüß]*/gi, 'crimson ruby')
    .replace(
      /\bbleeding\b|blutend[a-zäöüß]*|blutung[a-zäöüß]*/gi,
      'glowing crimson ruby'
    )
    .replace(
      /[a-zäöüß]*blut[a-zäöüß]*|\bbloody\b|\bbleeds?\b|\bblood\b|\bgory\b|\bgore\b/gi,
      'crimson ruby'
    );

  // 4. Totenkopf / Schädel / Leiche / Kadaver / Untot -> Safe High-Fantasy Relics
  text = text
    .replace(/human\s+skulls?/gi, 'ornate bone-crests')
    .replace(
      /totenkopf[a-zäöüß]*|totenkrone[a-zäöüß]*|vielschädel[a-zäöüß]*|[a-zäöüß]*schädel[a-zäöüß]*|death[- ]?head|skull[- ]?ports?|[a-z]*skulls?\b/gi,
      'ornate bone-crest'
    )
    .replace(
      /desiccated\s+corpses?|[a-zäöüß]*leichen?[a-zäöüß]*|corpse[- ]?(?:grey|claws?|jaws?)|[a-z]*corpses?\b/gi,
      'spectral dark-fantasy relic'
    )
    .replace(
      /[a-zäöüß]*kadaver[a-zäöüß]*|aasfresser[a-zäöüß]*|aasreißer[a-zäöüß]*|\baas\b|\bcarcass(?:es)?\b|\bcarrion\b|\brotten\b|\bputrid\b|\bfestering\b/gi,
      'spectral dark-fantasy relic'
    )
    .replace(
      /[a-zäöüß]*untot[a-zäöüß]*|\bundead\b|\bnecromantic\b|necro[- ]?(?:plate|armor)|death[- ]?knight/gi,
      'ancient wraithplate'
    );

  // 5. Complete Removals: "Fleisch", "flesh", "raw cutoffs", "body parts", "anatomical", "severed"
  text = text
    .replace(/\braw\s+cutoffs?\b/gi, '')
    .replace(/\bcutoffs?\b/gi, '')
    .replace(/\bbody\s+parts?\b/gi, '')
    .replace(/[a-zäöüß]*körperteile?[a-zäöüß]*/gi, '')
    .replace(/\banatomical(?:ly)?\b/gi, '')
    .replace(/\banatomy\b/gi, '')
    .replace(
      /\bsevered\b|\bdismembered\b|\bamputated\b|\bmutilated\b|\bdecapitated\b|\bviscera\b|\bentrails\b/gi,
      ''
    )
    .replace(
      /bruised[- ]?flesh|flesh[- ]?amalgam|[a-zäöüß]*fleisch[a-zäöüß]*|\bfleshy\b|\bflesh\b/gi,
      ''
    );

  // 6. Sanitize secondary self-harm / medical-horror / execution triggers into clean fantasy craft
  text = text
    .replace(
      /\bhangman\b|\bgallows\b|galgen[a-zäöüß]*|schafott[a-zäöüß]*/gi,
      'dread-iron'
    )
    .replace(
      /\bexecutioners?\b|henker[a-zäöüß]*|schlächter[a-zäöüß]*|\bbutchers?\b|enthauptung[a-zäöüß]*|hinrichtung[a-zäöüß]*|massaker[a-zäöüß]*/gi,
      'dread-sentinel'
    )
    .replace(/\bsurgical\s+staples\b/gi, 'forged bronze clasps')
    .replace(/\bsurgical\b/gi, 'alchemical brass')
    .replace(
      /\bsuture\s+cord\b|\bsutures?\b|\bstitched\b|\bgrafted\b/gi,
      'forged'
    )
    .replace(
      /\bstim[- ]?syringes?\b|\bsyringe[- ]?injectors?\b|\bauto[- ]?injectors?\b|\bsyringes?\b|\binjectors?\b|überdosis/gi,
      'alchemical crystal canisters'
    )
    .replace(/\bexposed\s+oversized\b/gi, 'encased luminous')
    .replace(
      /\bexposed\s+ribs\b|\bexposed\s+tendon[- ]?tubes\b/gi,
      'armored bronze plating'
    )
    .replace(/\bbrain\b/gi, 'glowing arcane crystal core')
    .replace(/\beyeballs?\b/gi, 'glowing mystic amber orbs')
    .replace(/\bplague[- ]?ghoul\b/gi, 'shadow-wraith')
    .replace(/\bplague\b|seuchen[a-zäöüß]*/gi, 'alchemical mist')
    .replace(/\bvampire[- ]?bat\b/gi, 'dusk-bat')
    .replace(/\bvampires?\b/gi, 'crimson-ruby dusk-lord')
    .replace(/\bcarnivorous\b/gi, 'thorned sylvan')
    .replace(/\bgrotesque\b|\bhorrifying\b|\bterrifying\b/gi, 'imposing');

  // 7. Tidy punctuation and redundant spaces after word removals
  text = text
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/([,.;:])\s*,+/g, '$1')
    .replace(/,\s*\./g, '.')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

/**
 * Sanitizes the entire prompt body and guarantees the exact T-rated Safe-Fantasy
 * framing footer is appended at the very end (preserving "no blood" verbatim).
 */
export function finalizeSafeFantasyPrompt(promptBody: string): string {
  const withoutFooter = promptBody
    .replace(SAFE_FANTASY_PROMPT_FOOTER, '')
    .trim();
  const sanitizedBody = sanitizeFantasyPromptText(withoutFooter);
  return `${sanitizedBody}\n\n${SAFE_FANTASY_PROMPT_FOOTER}`;
}
