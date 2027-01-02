# GEMINI.md — Verbindliche Oberste Technik-, Detail-, Stil-, Proportions- & Kreativitäts-Gesetze für ASHFALL

Alle KI-Agenten und Sessions in diesem Repository unterliegen ausnahmslos den Gesetzen aus `AGENTS.md` sowie `LORE.md`:

1. **STRENG 0 % `<canvas>` & 0 % WebGL**:
   - Niemals `<canvas>`, 2D-Context, WebGL, PixiJS oder prozedurale Python-PIL-/SVG-Zeichenbefehle zum Zeichnen, Färben oder Zusammensetzen von Helden nutzen.
   - Rendering, Schneiden, `#08090C`-Tusche-Defringing (`0px` Halo auf `#0A0C10`) und Taillen-Ring-Sockets laufen ausschließlich über **`Rig-v7.1`** (`ChimeraRenderer.tsx`, `localFusionRenderer.ts`, `rigSockets34Config.json`, `rig_v7_crisp_webp.py`, `fix_rig_v71_sockets_and_defringe.py`, `process_hero_first_batch.py`).
2. **ECHTES 2-STUFEN-HERO-FIRST-VERFAHREN MIT NANO BANANA (`generate_image`)**:
   - **Stufe A**: Ultra-detaillierter, kompletter Ganzkörper-Master-Held (`3/4 view facing right`, `45° top-right lighting`, flacher `#C8D0D8`-Hintergrund, `0` Text/UI/Rahmen, `0` geklonte Laternen außer `tiefseeanglerfisch`) → `public/assets/master_heroes/master_{archetypeId}.webp`.
   - **Stufe B**: Strikte 1:1-Referenz-Zerlegung ohne Detailverlust auf `#C8D0D8` in 5 vollständige Modular-Teile (`head`, komplett ärmelloser `torso` ohne Rumpf-Löcher, `arm_front`, `arm_back`, `lower_body` mit dunkel schattiertem Taillen-Ring).
   - **Stufe C**: `1024×1024` `.webp` + `160×160` `_thumb.webp`, `#08090C` Defringing, Socket-Kalibrierung & Cross-Rig-Prüftafel auf `#0A0C10`.
3. **KOMPATIBLE HUMANOIDE `1:7,8`-ACHSE & ULTRA-DETAILLIERTER AFK-ARENA-GRIMDARK-TUSCHESTIL**:
   - Aufrechte, erwachsene `1:7,8`-Proportionen für alle 36 Helden (`0` Chibi-Zwerge, `0` seitliche Vierbeiner/Sättel; kreative Unterkörper mittig unter dem Rumpf über `biped_34`, `hover_rings_smoke_34`, `tentacle_mantle_34`, `serpentine_naga_34`).
   - Einheitlicher, maximal detaillierter harter Tuschestil (`ultra-detailed intricate gritty hand-inked 2D dark-fantasy character illustration, bold clean black ink outlines, dense micro-filigree, relics, scars, deep cross-hatched ink shadows, rich saturated jewel-tone faction colors` — **KEIN** grauer Asche-Filter, **KEIN** Anime/Manhwa, **KEINE** Kinderbuch-Cartoons, **KEIN** KI-Textsalat).
4. **GRENZENLOSE KREATIVITÄT FÜR 8 UNIKATE PRO RASSE & 6:2-MIX**:
   - Gehe verrückt mit der Kreativität: 8 maximal unterschiedliche Silhouetten, Gewänder, Mutationen, Apparaturen, Reliquien, Waffen und Persönlichkeiten pro 8er-Rasse (keine 8 gleichen Rüstungs-/Schild-Typen!).
   - **6 Helden kompromisslos düster/ernst/grimdark + 2 Helden charmanter, niedlicher oder herrlich skurril/verrückt** (alle in voller `1:7,8`-Größe, maximal detailliert und im exakt selben harten schwarzen Tuschestil).
