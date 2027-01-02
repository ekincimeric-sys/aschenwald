# GEMINI.md — Verbindliche Oberste Technik-, Pipeline- & Lore-Gesetze für ASHFALL: FALLEN SANCTUM

Alle KI-Agenten und Sessions in diesem Repository unterliegen ausnahmslos den vier obersten Gesetzen aus `AGENTS.md` sowie der offiziellen Welt- und Fraktions-Bibel in `LORE.md`:

1. **ABSOLUTES CANVAS-VERBOT**:
   - Niemals im Frontend/Altar (`src/fusion/ChimeraRenderer.tsx`, `src/fusion/localFusionRenderer.ts`) auf HTML5 `<canvas>`, WebGL, PixiJS oder SVG umbauen!
   - Niemals Charakterteile prozedural per Python-PIL-Zeichenbefehlen, SVG oder Canvas-Skripten malen oder basteln!
2. **BILDERSTELLUNG ZWINGEND MIT NANO BANANA (`generate_image`)**:
   - Jeder der 36 Helden durchläuft zwingend **Stufe A** (zusammenhängender Ganzkörper-Master-Held via `generate_image` → `public/assets/master_heroes/master_{archetypeId}.webp`) und **Stufe B** (1:1 referenz-gebundene 5-Teile-Zerlegung mit vollständig ergänztem, ärmellosem Brustpanzer auf `#C8D0D8` via `generate_image`).
3. **SCHNEIDEN, DEFRINGING, SOCKETS & DOM-RENDERING ZWINGEND MIT `Rig-v7` / `Rig-v7.1`**:
   - Nutze `scripts/rig_v7_crisp_webp.py`, `scripts/fix_rig_v71_sockets_and_defringe.py`, `src/fusion/rigSockets34Config.json`, `src/fusion/gameAssetsLoader.ts`, `src/fusion/ChimeraRenderer.tsx` und `src/fusion/localFusionRenderer.ts`.
   - Exportiere scharfe `1024×1024` HiDPI-WebPs + `160×160` `_thumb.webp` mit Color-Decontamination und `1.5px–2px` `#08090C` Grimdark-Tusche-Außenkontur (`0px` grauer Halo auf `#0A0C10`-Reinschwarz).
   - **Keine seitlichen Vierbeiner / Reitsättel / 6-8-Bein-Spinnen- oder Krabbengestelle!** Nur die 4 erlaubten `lower_body`-Bauformen mit mittigem, dunkel schattiertem Taillen-Ring (`biped_34`, `tentacle_mantle_34`, `hover_rings_smoke_34`, `serpentine_naga_34`).
4. **ECHTES HERO-FIRST & OFFIZIELLE ASHFALL-LORE (`LORE.md`)**:
   - Alle 36 Archetypen sind legendäre Grimdark-Banner-Helden (*AFK Arena* trifft *Darkest Dungeon* / *Blasphemous* in `3/4`-Ansicht nach rechts, `45°`-Licht von rechts oben, `1:7,8`-Proportionen).
   - Bettet die Fraktions-Materialien, Kriegsspuren und das Laternen-Verbot (außer `tiefseeanglerfisch` **0 Laternen/Rauchfässer/Waagen/Lyren**!) aus `LORE.md` direkt in jeden englischen Nano-Banana-Prompt ein.
