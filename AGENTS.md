# AGENTS.md — Verbindliche Oberste Technik-, Pipeline-, Detail-, Stil-, Proportions- & Kreativitäts-Gesetze für ASHFALL

Diese Datei bündelt verbindlich ALLE technischen und künstlerischen Gesetze für **ASHFALL: FALLEN SANCTUM** (`THE SANCTUM` / `THE ALTAR`). Jede Änderung an Frontend, Solver, Katalog oder Asset-Pipeline muss diese Regeln ohne Ausnahme einhalten. Siehe ergänzend `LORE.md` für die verbindliche Welt- und Fraktions-Bibel.

---

## 1. TECHNIK- & PIPELINE-GESETZE (STRENGSTE PFLICHT)

1. **STRENG 0 % `<canvas>` & 0 % WebGL**:
   - Niemals `<canvas>`, 2D-Context, WebGL, PixiJS oder prozedurale Python-PIL-/SVG-Zeichenbefehle zum Zeichnen, Färben oder Zusammensetzen von Helden nutzen.
   - Das Rendering läuft ausschließlich über DOM/WebP und **`Rig-v7.1`**:
     * Altar-DOM-Renderer: `src/fusion/ChimeraRenderer.tsx` & `src/fusion/localFusionRenderer.ts` (`lower_body` stationär mit `0px` Bewegung + gemeinsamer `upperBodyGroup`-Elterncontainer für `arm_back`, `torso`, `head`, `arm_front` mit `transform-origin` auf `waistSocket`, `0px` Atmungs-Versatz und harter `1:7,8` Head-Scale-Klammer).
     * Socket-Konfiguration & Asset-Loader: `src/fusion/rigSockets34Config.json`, `src/fusion/gameAssetsLoader.ts`, `public/assets/spielstand-daten.json` (`1024×1024` HiDPI `.webp` + `160×160` `_thumb.webp`).
     * Schneide-, HiDPI-WebP-, Stumpf-Socket- & Tusche-Defringing-Skripte: `scripts/rig_v7_crisp_webp.py`, `scripts/fix_rig_v71_sockets_and_defringe.py`, `scripts/process_hero_first_batch.py`.
2. **ECHTES 2-STUFEN-HERO-FIRST-VERFAHREN MIT NANO BANANA (`generate_image`)**:
   - **Stufe A (Master-Held)**: Erschaffe ZUERST den kompletten, freigestellten Ganzkörper-Helden als ultra-detailliertes, eigenständiges Charakter-Unikat (`3/4 view facing right`, `45° top-right lighting`, auf flachem `#C8D0D8`-Studio-Hintergrund, `zero text, zero UI, zero frame`, keine geklonten Hänge-Laternen außer beim `tiefseeanglerfisch`) → `public/assets/master_heroes/master_{archetypeId}.webp`.
   - **Stufe B (1:1-Zerlegung in 5 Layer)**: Übergib genau dieses Master-Bild als Referenz an Nano Banana und zerlege exakt diesen Charakter ohne Stil- oder Detailverlust auf `#C8D0D8` in die **5 vollständigen Modular-Teile** (`head`, komplett ärmelloser `torso` mit sauber geschlossenen verdeckten Rumpfflächen ohne Löcher, `arm_front`, `arm_back`, `lower_body` mit flachem, dunkel schattiertem Taillen-Socket ohne helle „Wurst-Kappen“).
   - **Stufe C (`Rig-v7.1`)**: Schneiden in `1024×1024` HiDPI-WebP + `160×160` `_thumb.webp`, `#08090C`-Tusche-Defringing (`0px` grauer Halo auf `#0A0C10`-Reinschwarz) und Socket-Kalibrierung in `src/fusion/rigSockets34Config.json`.
3. **KOMPATIBLE HUMANOIDE GRUNDACHSE (`1:7,8`)**:
   - Alle 36 Helden besitzen aufrechte, erwachsene **`1:7,8`-Proportionen** auf einer kompatiblen humanoiden Achse (**KEINE** kleinen Chibi-Zwerge, **KEINE** Riesenköpfe, **KEINE** seitlichen Vierbeiner mit Sätteln/Steigbügeln).
   - Ausgefallene, kreative Unterkörper passend zur Rasse und Figur sind ausdrücklich erwünscht, solange sie mittig unter den Rumpf passen (aufrechte Beine `biped_34`, Geister-/Schwebe-/Roben-/Quallenformen `hover_rings_smoke_34`, frontal-zentrierte Tentakel/Oktopus- oder mutierte/mechanische Unterkörper `tentacle_mantle_34`, mittig gewundene Schlangen-/Naga-Leiber `serpentine_naga_34`).

---

## 2. ULTRA-DETAILREICHTUM, STIL & GRENZENLOSE KREATIVITÄT PRO RASSE (AFK-ARENA-MEISTERKLASSE)

1. **Einheitlicher Zeichenstil mit MAXIMALEM DETAILREICHTUM**:
   - Scharfer, extrem detailverliebter, handgetuschter 2D-Grimdark-Illustrationsstil auf höchstem **AFK-Arena**-Sammler-Niveau:
     `ultra-detailed intricate gritty hand-inked 2D dark-fantasy character illustration, masterwork pen-and-ink linework, bold clean black ink outlines, closed crisp dark outer contour, dense micro-engraved filigree, layered textures, battle scars, stitching, talismans, relics, deep chiaroscuro cross-hatched ink shadows, rich saturated jewel-tone faction colors, tall upright adult heroic 1:7.8 proportions, strict 3/4 view facing right, 45° top-right lighting`.
   - **KEIN** grauer Asche-/Schlamm-Filter, **KEIN** weicher Anime-/Manhwa-Stil, **KEINE** glatten Cel-Shading-Gesichter, **KEINE** Kinderbuch-Cartoons und **KEIN** KI-Textsalat auf Büchern oder Tafeln!
2. **GEHE VERRÜCKT MIT DER KREATIVITÄT — 8 MAXIMAL UNTERSCHIEDLICHE UNIKATE PRO RASSE**:
   - Keine langweiligen Standard-Soldaten und keine 8 Rüstungs-/Schild-Klone!
   - Reize bei jedem einzelnen Helden die Fantasie voll aus: verrückte okkulte Apparaturen, lebende Symbionten, mehrschichtige zeremonielle Gewänder, Knochen- & Reliquien-Ornamente, schwebende Sphären, mutierte Anatomie, ausgefallene Waffen, Trophäen, Alchemie-Schläuche, Geisterfeuer, Korallen-Auswüchse und unverwechselbare Silhouetten!
   - Alle 8 Helden einer Rasse gehören klar zur selben Rasse/Lore, sind aber 8 völlig eigenständige, unvergessliche Persönlichkeiten.
3. **Verbindlicher 6-zu-2-Stimmungs-Mix pro 8er-Rasse**:
   - **6 von 8 Helden = Kompromisslos düster, ernst, gefährlich oder düster-erhaben (Grimdark)**.
   - **2 von 8 Helden = Etwas charmanter, niedlicher oder herrlich skurril/verrückt** — zwingend in voller `1:7,8`-Erwachsenengröße, mit demselben extremen Detailreichtum und im exakt selben harten schwarzen Tusche-Zeichenstil!
