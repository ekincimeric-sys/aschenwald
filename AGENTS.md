# AGENTS.md — Verbindliche Oberste Technik-, Pipeline-, Rigging- & Art-Direction-Gesetze für ASHFALL

Diese Datei definiert die unumstößlichen technischen, anatomischen und gestalterischen Gesetze für **ASHFALL: FALLEN SANCTUM** (`THE SANCTUM` / `THE ALTAR`). Jede Änderung an Frontend, Solver, Katalog oder Asset-Pipeline muss diese Regeln ohne Ausnahme einhalten. Siehe ergänzend `LORE.md` für die verbindliche Welt- und Fraktions-Bibel.

---

## 0. DIE 4 OBERSTEN TECHNIK- & PIPELINE-GESETZE

1. **ABSOLUTES CANVAS-VERBOT (NIRGENDWO CANVAS BENUTZEN!)**:
   - Baue im Frontend / Live-Altar (`src/fusion/ChimeraRenderer.tsx`, `src/fusion/ForgeModal.tsx`, `src/campaign/BestiaryModal.tsx`) **NIEMALS** auf HTML5 `<canvas>`, WebGL, PixiJS oder SVG um!
   - Zeichne oder bastle Charakterteile **NIEMALS** prozedural per Python-PIL-Zeichenbefehlen, SVG oder Canvas-Skripten!
2. **BILDERSTELLUNG ZWINGEND MIT NANO BANANA (`generate_image`)**:
   - **ALLE** Helden-Grafiken — sowohl der Ganzkörper-Master-Held in **Stufe A** (`public/assets/master_heroes/master_{archetypeId}.webp`) als auch die referenz-gebundene 5-Teile-Zerlegung in **Stufe B** — **MÜSSEN** zwingend mit dem Bildmodell **Nano Banana** (`generate_image`-Tool) als echte, hochdetaillierte 2D-Grimdark-Illustrationen generiert werden!
   - Es ist strikt verboten, ein 5-Teile-Sheet ohne vorherigen Ganzkörper-Master-Helden zu erzeugen oder ein altes 5-Teile-Sheet eines anderen Helden als Posen-/Waffen-Vorlage zu übergeben.
3. **RENDERING, SCHNEIDEN & SOCKETS ZWINGEND MIT `Rig-v7` / `Rig-v7.1`**:
   - Arbeite zwingend mit dem bestehenden deterministischen **5-Ebenen-DOM-WebP-System (`Rig-v7.1`)** weiter:
     * Altar-DOM-Renderer: `src/fusion/ChimeraRenderer.tsx` & `src/fusion/localFusionRenderer.ts` (`lower_body` stationär mit `0px` Bewegung + gemeinsamer `upperBodyGroup`-Elterncontainer für `arm_back`, `torso`, `head`, `arm_front` mit `transform-origin` auf `waistSocket`, `0px` Atmungs-Versatz und harter `1:7,8` Head-Scale-Klammer).
     * Socket-Konfiguration & Asset-Loader: `src/fusion/rigSockets34Config.json`, `src/fusion/gameAssetsLoader.ts`, `public/assets/spielstand-daten.json` (`1024×1024` HiDPI `.webp` + `160×160` `_thumb.webp`).
     * Schneide-, HiDPI-WebP-, Stumpf-Socket- & Tusche-Defringing-Skripte: `scripts/rig_v7_crisp_webp.py` und `scripts/fix_rig_v71_sockets_and_defringe.py` (`1.5px–2px` `#08090C` Grimdark-Tusche-Außenkontur, `0px` grauer Halo auf `#0A0C10`-Reinschwarz, `0` eingeschlossene Hintergrund-Inseln).
4. **ECHTES HERO-FIRST + OFFIZIELLE ASHFALL-LORE (`LORE.md`)**:
   - Jeder der 36 aktiven Archetypen (`144/144` ziehbare Altar-Teile unter Beibehaltung aller technischen `archetypeId`-Keys und `part_*`-Dateipfade) ist ein stolzer, namentlicher **Banner-Held** (Silhouetten- & Sammel-Benchmark: *AFK Arena* trifft handgetuschtes *Darkest Dungeon* / *Blasphemous*).
   - Da Nano Banana (`generate_image`) Projektdateien wie `LORE.md` nicht selbst einliest, **MUSS** jeder einzelne Nano-Banana-Prompt die konkreten Fraktions-Materialien, Kriegsspuren, Lichtregeln (`3/4 nach RECHTS`, `45°`-Licht von rechts oben, `0` `flipX`) und den AFK-Arena-Grimdark-Tuschestil aus `LORE.md` direkt im englischen Prompt-Text enthalten!

---

## 1. Verbindliche Frontend- & DOM-Renderer-Architektur (`Rig-v7.1`)

1. **Feste Eltern-Kind-DOM-Hierarchie gegen Naht-Trennung**:
   - `lower_body` (`legs`) steht mit **`0px` eigener Animation** fest am Boden verankert (`zIndex: 1`).
   - `arm_back` (`zIndex: 1`), `torso` (`zIndex: 3`), `head` (`zIndex: 4`) und `arm_front` (`zIndex: 5`) liegen gemeinsam in **einem einzigen Eltern-Container `upperBodyGroup`** (`[data-testid="upper-body-group"]`) mit `transform-origin` exakt auf dem finalen `waistSocket`.
   - Innerhalb von `upperBodyGroup` besitzen `torso` und `head` **`0px` eigene Translation**; `arm_front` und `arm_back` rotieren ausschließlich minimal (`±0.75deg`) um ihren `shoulderSocket`.
2. **Dual-WebP-Asset-Format (`0` Laufzeit-API-Calls)**:
   - Jedes Bauteil liegt unter `public/assets/parts/` als `1024×1024` `.webp` (Altar & Bestiarium) sowie als `160×160` `_thumb.webp` (UI-Karten, Slot-Buttons, Summon-Grid, Wunschliste) und jeder Ganzkörper-Master-Held unter `public/assets/master_heroes/master_{archetypeId}.webp`.

---

## 2. Anatomie-, Unterkörper- & Socket-Gesetze (`0` seitliche Vierbeiner!)

1. **STRIKTES VERBOT seitlicher Vierbeiner, Reitsättel & Mehrbein-Fahrgestelle**:
   - **KEINE** seitlichen 4-Beiner- oder Zentauren-Tierkörper (kein Pferde-, Hirsch-, Einhorn-, Löwen-, Elefanten-, Nashorn-, Zebra-, Giraffen- oder Kröten-Rücken)!
   - **KEINE** Reitsättel, Steigbügel oder Sattelknäufe!
   - **KEINE** breit seitlich ausladenden 4-/6-/8-beinigen Spinnen- oder Krabben-Fahrgestelle und **KEINE** riesigen einseitigen Schweife, die die Bounding-Box-Mitte vom Taillen-Ring wegziehen!
2. **Die 4 erlaubten `lower_body`-Bauformen (alle mit mittigem, flachem, dunkel schattiertem Taillen-Ring oben)**:
   - **Aufrechte Zweibeiner (`biped_34`)**: Kraftvolle Helden-Beine in `3/4`-Ansicht nach rechts (schwere Plattenstiefel, Kriegstassetten oder zweibeinige Bestien-Kriegerbeine; Schweife kompakt dicht hinter den Beinen).
   - **Frontal-symmetrische Tentakel-Unterkörper (`tentacle_mantle_34`)**: Von *vorne* / radial gezeigt mit mittigem Ankergürtel-Ring oben.
   - **Frontal-zentrierte Geister-, Quallen- & Reliquiar-Unterkörper (`hover_rings_smoke_34`)**: Vertikal symmetrisch unter einem mittigen Gürtelring schwebend.
   - **Mittig gewundene Schlangen-/Naga-Unterkörper (`serpentine_naga_34`)**: Kompakt und zentriert direkt unter dem Taillen-Ring gewunden.
3. **Echte anatomische Taillen-Ring-Kalibrierung & `1:7,8` Head-Scale-Klammer**:
   - `hipSocketX`, `hipSocketY`, `cupOuterWidth` (`waistSocketX`, `waistSocketY`, `waistSocketWidth`) in `src/fusion/rigSockets34Config.json` vermessen exakt den oberen, dunkel schattierten Taillen-Ring (`0` helle „Wurst-Stumpf-Deckel“, keine alten Vierbeiner-/Arachniden-Sonderregeln).
   - Der anatomische Schädel-/Gesichtskern (`skullCoreH512`, `skullCoreW512`) ist hart auf `38 %–44,5 %` der reinen Rumpf-Wirbelsäulenhöhe und `≤ 61 %` der Kern-Schulterbreite begrenzt.

---

## 3. Waffen-Vielfalt, Laternen-Sperre & 3-Stufen-Zerlegung

1. **Strikte Laternen-Sperre**:
   - Außer `tiefseeanglerfisch` (*Käpt'n Barnaby*) darf **KEINER** der anderen 35 Altar-Helden eine Laterne, ein Weihrauchfass, eine hängende Waage oder eine hängende Lyra tragen!
   - Keine geklonten `45°`-Speere vorm Bauch — jeder Held führt eine eigenständige AFK-Arena-würdige Signatur-Bewaffnung (geschulterte Zweihand-Richtschwerter, Turm-/Sargschild + Kriegshammer/Schiffsanker/Flegel, Doppel-Sicheln/Äxte/Klauen, Harpunen-Kanone, Injektor-Werfer, Knochensäge, Kriegssense, offenes Ketten-Grimoire).
2. **Saubere Verdeckungs-Ergänzung in Stufe B (`#C8D0D8`-Hintergrund)**:
   - `head`: Kopf/Helm/Krone + kurzer gepanzerter Halskragen (**KEINE** Schultern).
   - `torso`: Komplett **ÄRMELLOSER** Rumpf mit sauberen dunklen Armloch-Sockets und lückenlos durchgezeichnetem Brust-/Bauchpanzer hinter dem ehemaligen Vorderarm (`0` Löcher, `0` Waffenreste!).
   - `arm_front`: Rechter Vorderarm ab runder Schulterkappe/Pauldron mit anatomisch korrektem Außenhand-Griff (`dorsal grip`) + Hauptwaffe.
   - `arm_back`: Linker Hinterarm ab Schulterkappe + Zweitwaffe/Schild/Klaue/Grimoire (`0` Laternen!).
   - `lower_body`: Mit flachem, dunkel schattiertem, mittigem Taillen-Socket oben (`0` helle Stumpf-Kappen!).
