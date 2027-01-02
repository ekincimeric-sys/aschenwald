# HERO-FIRST REBUILD PROGRESS — ASHFALL: FALLEN SANCTUM (36/36 ALTAR-HELDEN · 100 % ASHFALL-TUSCHESTIL · 1:7,8 · STRENGE QUOTEN)

Pipeline pro Held:
- **Stufe A**: Ganzkörper-Master-Held via **Nano Banana** (`generate_image`) im harten ASHFALL-Dark-Fantasy-Tuschestil (`1:7,8`) → `public/assets/master_heroes/master_{archetypeId}.webp`
- **Stufe B**: 1:1-referenzgebundene 5-Layer-Zerlegung mit Verdeckungs-Ergänzung auf `#C8D0D8` via **Nano Banana** (`generate_image`)
- **Stufe C**: `Rig-v7.1` HiDPI-Slicing (`1024×1024` `.webp` + `160×160` `_thumb.webp`), `#08090C` Dark-Ink-Defringing (`0px` Halo auf `#0A0C10`), abgedunkelter Taillen-Socket & Kalibrierung in `src/fusion/rigSockets34Config.json`

---

## Batch 1 — `Himmlisch` (`himmlisch`, 8/8 Helden · 4× Finster/Wuchtig + 3× Erhaben/Gotisch-Schön + 1× Kauzig · 0 Laternen!)
### Finster / Wuchtig (4× — Grimdark-Kern)
- [x] 01. `ophanimseraph` — **Thronwächter Ophaniel** (Finster/Wuchtig · Frontal-zentrierter schwebender Reliquiar-/Thronrock-Seraph)
- [x] 04. `erzengelmonarch` — **Großinquisitor Eklipsion** (Finster/Wuchtig · Eiserner Heiligenschein, Richtaxt & Ketten-Grimoire auf Kriegsbeinen)
- [x] 06. `glockenwaechter` — **Bollwerk-Kantor Campaniel** (Finster/Wuchtig · Bußglocken-Champion mit Kriegshammer & gotischem Turmschild)
- [x] 07. `marmorkoloss` — **Richterkoloss Praetor-Lux** (Finster/Wuchtig · Zweibeiniger Marmor-Richterkoloss mit Zweihand-Richtschwert & Schildtafel mit Gold-Filigran/heiliger Geometrie statt KI-Text!)
### Edel / Erhaben-Schön (3× — Ernst & Stolz im harten Tuschestil, KEIN Anime!)
- [x] 02. `lichthirsch` — **Kathedral-Monarch Aurelion** (Edel/Erhaben · Königlicher, ernster 1:7,8-Kathedral-Monarch in verwittertem Elfenbein, Smaragd & Antik-Gold mit edlem Hirsch-Visier/Geweihkrone)
- [x] 03. `alabastereinhorn` — **Richterin Astraea** (Edel/Gotisch-Schön · Stolze, vernarbte 1:7,8-Astral-Paladina in verwittertem Elfenbein, Königsblau & Antik-Gold mit eisernem Heiligenschein)
- [x] 08. `sonnenphoenix` — **Seraphin Solaria** (Edel/Erhaben-Schön · Kampfgezeichnete, ernste 1:7,8-Sonnen-Seraphin in verwittertem Elfenbein, Karmesinrot & Antik-Gold mit scharf getuschten Flammenflügeln)
### Sympathisch / Kauzig (NUR 1× — Volle 1:7,8-Größe im harten Tuschestil!)
- [x] 05. `porzellaneule` — **Archivar Noctuin** (Sympathisch/Kauzig · Weiser, kauziger 1:7,8-Eulen-Inquisitor in schwerer verwitterter Königsblau-Gold-Kathedralrüstung mit Kettenbuch ohne Text & Sternenstab)
- [x] **Batch 1 Upgrade Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Tafel geprüft · `npm run lint && npm run build` · `git commit` & `git push` live!

---

## Batch 2 — `Aquatisch` (`aquatisch`, 8/8 Helden · 5× Finster/Wuchtig + 1× Düster-Schön + 2× Niedlich/Schräg)
### Finster / Wuchtig (5× — Stage A+B bereits im harten Tuschestil fertig -> Stage C schneiden!)
- [ ] 09. `riesenkrake` — **Kraken-Admiral Charybdor** (Finster/Wuchtig · Frontal-symmetrische Tentakel, Harpunen-Hellebarde & Bullaugenschild)
- [ ] 11. `muraene` — **Tiefsee-Fürst Muraenor** (Finster/Wuchtig · Mittig gewundener Muränen-Naga, Kriegsglefe & Haikieferschild)
- [ ] 12. `koenigskrabbe` — **Festungsritter Krustallos** (Finster/Wuchtig · Aufrechter Zweibeiner mit Schiffsanker & Karapaxschild)
- [ ] 13. `panzerschildkroete` — **Panzerkoloss Morla-Kai** (Finster/Wuchtig · Massiver, ernster Tiefsee-Panzerkoloss in Jade-Panzer & vernieteter Taucher-Bronze)
- [ ] 14. `weisserhai` — **Korsarenfürst Carcharos** (Finster/Wuchtig · Aufrechter Zweibeiner mit Zweihand-Haizahnklinge & Enterhaken)
### Edel / Düster-Schön (1× — Harter Tuschestil!)
- [ ] 10. `qualle` — **Abyss-Kaiserin Aurelia** (Edel/Düster-Schön · Unheimlich-schöne, stolze 1:7,8-Tiefsee-Kaiserin mit edlem, ernstem Antlitz & leuchtend türkis-violettem Quallenschleier)
### Niedlich / Schräg (NUR 2× — Volle 1:7,8-Größe im harten Tuschestil!)
- [ ] 15. `axolotl` — **Korallen-Wächter Lotl** (1× Sympathisch-Niedlich · Hochgewachsener 1:7,8-Axolotl-Krieger mit freundlichem Axolotl-Gesicht, leuchtend rosa Kiemen & verwitterter Grünspan-Korallen-Rüstung)
- [ ] 16. `tiefseeanglerfisch` — **Käpt'n Barnaby** (1× Schräg/Rauer Seebär · Aufrechter Korsaren-Kapitän mit Harpunen-Kanone & einziger erlaubter Köderlaterne — Stage A+B vorhanden)
- [ ] **Batch 2 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Tafel geprüft · `npm run lint && npm run build` · `git commit` & `git push` live!

---

## Batch 3 — `Natürlich` (`natuerlich`, 8/8 Helden · 5× Finster/Wuchtig + 2× Edel/Anmutig + 1× Charmant · Alle 1:7,8 Zweibeiner/Naga!)
- [ ] 17. `loewe` — **König Kavir** (Finster/Wuchtig · Stolzer, vernarbter 1:7,8-Wüstenlöwen-Kriegskönig in Sonnengold, Karmesinrot & Knochenplatte)
- [ ] 18. `elefant` — **Kriegsherr Ganeshvara** (Finster/Wuchtig · Kolossaler zweibeiniger 1:7,8-Elfenbein-Belagerungskriegsherr in Gold, Karmesin & Jade)
- [ ] 19. `nashorn` — **Sturmbrecher Rokhar** (Finster/Wuchtig · Schwer gepanzerter 1:7,8-Aschesteppen-Sturmbrecher in Eisen, Türkis & Bernstein-Glut)
- [ ] 20. `gorilla` — **Häuptling Korgath** (Finster/Wuchtig · Aufrechter 1:7,8-Silberrücken-Kriegshäuptling mit Karmesin-Kriegsbemalung & Stahl-Knochen-Brechern)
- [ ] 22. `giraffe` — **Wächterfürst Kibo** (Finster/Wuchtig · Ernster, hochgewachsener 1:7,8-Ödland-Wächterfürst in schwerer Stammes-Plattenrüstung)
- [ ] 23. `fuchs` — **Meisterin Akiko** (Edel/Anmutig-Schön · Scharfsinnige, ernste 1:7,8-Fuchs-Schwertmeisterin in Karmesinrot & Gold mit kompaktem Schweif)
- [ ] 24. `schlange` — **Priesterin Naja-Kali** (Edel/Mystisch-Ernst · Mystisch-ernste 1:7,8-Schlangen-Priesterin in Smaragd & Gold auf mittig gewundenem Naga-Leib)
- [ ] 21. `zebra` — **Klingenmeister Zafiro** (1× Charmant/Witzig · Verschmitzter, draufgängerischer 1:7,8-Steppen-Klingenmeister mit charismatischem Grinsen & buntem Türkis-Gold-Stammesschmuck)
- [ ] **Batch 3 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Tafel geprüft · `npm run lint && npm run build` · `git commit` & `git push` live!

---

## Batch 4 — `Biohacked` (`biohacked`, 8/8 Helden · 5× Finster/Wuchtig + 1× Düster-Elegant + 2× Sympathisch/Exzentrisch)
- [ ] 25. `seuchentanktraeger` — **Dr. Moros** (Finster/Wuchtig · Seuchen-Großchirurg in Smaragd-Leder & Messing mit leuchtend giftgrünen Serumpumpen, Knochensäge & Injektor)
- [ ] 28. `knochenklingensubjekt` — **Klingenfürst Malphas** (Finster/Wuchtig · Zweibeiniger Vivisektions-Champion mit Knochen-Großklingen & leuchtend violetten Serum-Schläuchen)
- [ ] 29. `saeurebluthybride` — **Henker Vexor** (Finster/Wuchtig · Zweibeiniger Säureblut-Henker mit leuchtend giftgrünen Serum-Schläuchen & Ätz-Flegel)
- [ ] 30. `fleischamalgam` — **Juggernaut Goliath-IX** (Finster/Wuchtig · Massiver 1:7,8-Messing-Alchemie-Juggernaut in genietetem Kupfer-Harnisch mit leuchtenden Bernstein-/Smaragd-Seren)
- [ ] 32. `stimmberserker` — **Resonanzfürst Zerberus** (Finster/Wuchtig · Zweibeiniger Resonanz-Berserker mit Messing-Schallkragen, Violett-Seren & Belagerungsfäusten)
- [ ] 31. `vielaugenhomunkulus` — **Alchemistin Lyra-VII** (1× Edel/Düster-Elegant · Kühle, unheimlich-elegante 1:7,8-Arkan-Alchemistin in Smaragd-Leder & Kupfer auf frontalem Schweberock)
- [ ] 26. `aetzgiftmutant` — **Alchemie-Bomber Pippo** (1× Sympathisch/Frech · Aufrechter 1:7,8-Alchemie-Amphibien-Bomber mit Trankgürtel, verwitterter Kupfer-Rüstung & verschmitztem Ausdruck)
- [ ] 27. `elektrohirnexperiment` — **Archont Volt-IX** (1× Exzentrisch/Witzig · Exzentrisch-witziges 1:7,8-Labor-Genie mit leuchtender Panzerglas-Hirnkuppel & Lichtbogen-Handschuhen)
- [ ] **Batch 4 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Tafel geprüft · `npm run lint && npm run build` · `git commit` & `git push` live!

---

## Batch 5 — `Preview-Helden` (`untot` / `daemonisch` / `drakonisch` / `insekt`, 4/4 Helden · 0× Niedlich · 2× Finster/Wuchtig + 2× Gefährlich-Schön!)
- [ ] 33. `phylakteriumlich` (`untot`) — **Erz-Prälat Vesperon** (Finster/Wuchtig · Grab-Violett & knalliges Smaragd-Seelenfeuer auf frontalem Geisternebel-Rock)
- [ ] 35. `wyverndrache` (`drakonisch`) — **Großfürst Igniszar** (Finster/Wuchtig · Aufrechter 1:7,8-Drachen-Kriegsherr in dunkler Schuppenplatte mit glühendem Rubin-Magma-Brustkern)
- [ ] 34. `scharlachmarquis` (`daemonisch`) — **Marquis Malakor** (Edel/Gefährlich-Schön · Verführerisch-edler 1:7,8-Höllen-Aristokrat in Obsidian, Karmesinrot & Gold mit Blutklinge)
- [ ] 36. `gottesanbeterin` (`insekt`) — **Kaiserin Vespira** (Edel/Gefährlich-Schön · Tödlich-elegante 1:7,8-Orchideen-Mantis-Kaiserin in schillerndem Violett-Rosa-Gold-Chitin mit Doppel-Sichelklingen)
- [ ] **Batch 5 Gate (36/36 FINALE)**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` komplett · Finale 36/36 `#0A0C10` Cross-Rig-Härtetest-Tafel geprüft · `npm run lint && npm run build` · `git commit` & `git push` live!
