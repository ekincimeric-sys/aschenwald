# GEMINI.md — Verbindliche Oberste Technik-, Stil-, Proportions-, Quoten- & Pipeline-Gesetze für ASHFALL: FALLEN SANCTUM

Alle KI-Agenten und Sessions in diesem Repository unterliegen ausnahmslos den Gesetzen aus `AGENTS.md` sowie `LORE.md`:

1. **ABSOLUTES CANVAS-VERBOT**:
   - Niemals im Frontend/Altar (`src/fusion/ChimeraRenderer.tsx`, `src/fusion/localFusionRenderer.ts`) auf HTML5 `<canvas>`, WebGL, PixiJS oder SVG umbauen!
   - Niemals Charakterteile prozedural per Python-PIL-Zeichenbefehlen, SVG oder Canvas-Skripten malen!
2. **BILDERSTELLUNG ZWINGEND MIT NANO BANANA (`generate_image`)**:
   - Jeder der 36 Helden durchläuft zwingend **Stufe A** (Ganzkörper-Master-Held via `generate_image` → `public/assets/master_heroes/master_{archetypeId}.webp`) und **Stufe B** (1:1 referenz-gebundene 5-Teile-Zerlegung mit vollständig ergänztem, ärmellosem Rumpf auf `#C8D0D8` via `generate_image`).
3. **SCHNEIDEN, DEFRINGING, SOCKETS & DOM-RENDERING ZWINGEND MIT `Rig-v7` / `Rig-v7.1`**:
   - Nutze `scripts/rig_v7_crisp_webp.py`, `scripts/fix_rig_v71_sockets_and_defringe.py`, `src/fusion/rigSockets34Config.json`, `src/fusion/gameAssetsLoader.ts`, `src/fusion/ChimeraRenderer.tsx` und `src/fusion/localFusionRenderer.ts`.
   - Exportiere scharfe `1024×1024` HiDPI-WebPs + `160×160` `_thumb.webp` mit Color-Decontamination und `1.5px–2px` `#08090C` Tusche-Außenkontur (`0px` grauer Halo auf `#0A0C10`-Reinschwarz).
   - **0 seitliche Vierbeiner / Reitsättel / 6-8-Bein-Fahrgestelle!** Nur die 4 erlaubten `lower_body`-Bauformen mit mittigem, dunkel schattiertem Taillen-Ring (`biped_34`, `tentacle_mantle_34`, `hover_rings_smoke_34`, `serpentine_naga_34`).
   - **Laternen-Sperre & KI-Text-Sperre**: Außer `tiefseeanglerfisch` **0 Laternen/Rauchfässer/Waagen/Lyren** und **0 KI-Buchstabensalat** auf Büchern/Steintafeln!
4. **EIN EINZIGER GRIMDARK-TUSCHESTIL, VOLLE `1:7,8`-GRÖSSE & STRENGE QUOTEN-REGEL**:
   - **100 % einheitlicher Zeichenstil für alle 36 Helden**: `gritty hand-inked dark-fantasy 2D illustration, heavy bold black ink outlines, deep chiaroscuro cross-hatched pen shadows, battle-worn weathered armor textures, rich saturated jewel-tone faction colors, tall upright adult heroic 1:7.8 proportions, 3/4 view facing right, 45° top-right lighting — STRICTLY NO soft anime/manhwa faces, NO smooth cel-shading, NO chibi/stubby proportions, NO children's storybook cartoons!`
   - **Strenge Quoten-Verteilung pro 8er-Fraktion**:
     * **4–5× Finster, Bedrohlich & Brutal-Wuchtig** (Grimdark-Kern mit kräftigen Fraktionsfarben).
     * **1–3× Erhaben, Gotisch-Schön & Stolz** (ernste, vernarbte, edle Banner-Helden — NICHT niedlich, NICHT Anime!).
     * **NUR 1–2× Sympathisch-Niedlich oder Kauzig-Witzig** (ausschließlich die benannten 1–2 Helden pro Rasse, zwingend in voller `1:7,8`-Erwachsenengröße und verwitterter ASHFALL-Kriegsrüstung!).
