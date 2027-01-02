# HERO-FIRST REBUILD PROGRESS — ASHFALL: FALLEN SANCTUM (36/36 ALTAR-HELDEN)

Pipeline pro Held:
- **Stufe A**: Ganzkörper-Master-Held via **Nano Banana** (`generate_image`) → `public/assets/master_heroes/master_{archetypeId}.webp`
- **Stufe B**: 1:1-referenzgebundene 5-Layer-Zerlegung mit Verdeckungs-Ergänzung auf `#C8D0D8` via **Nano Banana** (`generate_image`)
- **Stufe C**: `Rig-v7.1` HiDPI-Slicing (`1024×1024` `.webp` + `160×160` `_thumb.webp`), `#08090C` Dark-Ink-Defringing (`0px` Halo auf `#0A0C10`), abgedunkelter Taillen-Socket & Kalibrierung in `src/fusion/rigSockets34Config.json`

---

## Batch 1 — `Himmlisch` (`himmlisch`, 8/8 Helden · 0 Laternen!)
- [x] 01. `ophanimseraph` — **Thronwächter Ophaniel** (Frontal-zentrierter schwebender Reliquiar-/Thronrock-Seraph, Zweihand-Astrolabium-Kriegsglefe & Eisen-Heiligenscheinschild, 0 Laterne)
- [x] 02. `lichthirsch` — **Kathedral-Monarch Aurelion** (Aufrechter Zweibeiner mit Bronze-Geweihkrone, Huf-Plattenstiefel, Richt-Großschwert & Eklipsenschild — KEIN Vierbeiner)
- [x] 03. `alabastereinhorn` — **Astraea** (Aufrechte zweibeinige Astral-Richterin / Paladina mit Einhorn-Klingenvisier, Licht-Richtklinge & Kathedralschild — KEIN Pferdekörper)
- [x] 04. `erzengelmonarch` — **Großinquisitor Eklipsion** (Aufrechter Großinquisitor mit eisernem Heiligenschein-Kragen, Richtaxt & Ketten-Grimoire auf schweren Kriegsbeinen — KEINE Spinnenbeine)
- [x] 05. `porzellaneule` — **Inquisitorin Noctua** (Unheimliche Kathedral-Inquisitorin mit gesprungener Porzellan-Eulenmaske, Kriegssense & Eisen-Kodex auf Plattenbeinen — KEINE niedliche Eule, 0 Laterne)
- [x] 06. `glockenwaechter` — **Bollwerk-Kantor Campaniel** (Schwer gepanzerter zweibeiniger Bußglocken-Champion mit Kriegshammer & gotischem Turmschild)
- [x] 07. `marmorkoloss` — **Richterkoloss Praetor-Lux** (Rußgeschwärzter zweibeiniger Marmor-Richterkoloss mit Augenbinde, Zweihand-Richtschwert & Gesetzestafel — 0 Waage)
- [x] 08. `sonnenphoenix` — **Asche-Seraph Solarius** (Verbrannter zweibeiniger Asche-Seraph-Kriegsfürst in verkohlter Goldfiligran-Rüstung mit Flammenklinge & Phönixschild)
- [x] **Batch 1 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Härtetest-Tafel geprüft · `npm run lint && npm run build` grün · `git commit` & `git push` live!

---

## Batch 2 — `Aquatisch` (`aquatisch`, 8/8 Helden · Maximal `tiefseeanglerfisch` mit Köderlaterne!)
- [ ] 09. `riesenkrake` — **Kraken-Admiral Charybdor** (Frontal-symmetrischer Tentakel-Unterkörper mit mittigem Ankergürtel, Harpunen-Kanone & Wrackschild — 0 Laterne)
- [ ] 10. `qualle` — **Abyss-Kaiserin Aurelia** (Frontal-symmetrischer schwebender Tiefsee-Quallenschleier in dunkler Tusche, Korallen-Dreizack & Nesselklaue — 0 Laterne)
- [ ] 11. `muraene` — **Tiefsee-Fürst Muraenor** (Mittig gewundener gepanzerter Muränen-Naga-Unterkörper, gezackte Tiefsee-Kriegsglefe & Hakenklaue — 0 Laterne)
- [ ] 12. `koenigskrabbe` — **Festungsritter Krustallos** (Aufrechter Zweibeiner mit Krabbenpanzer-Gliedern, Chitin-Turmschild & Schiffsanker — KEIN 6-Bein-Krabbengestell)
- [ ] 13. `panzerschildkroete` — **Tiefsee-Koloss Morla-Kai** (Aufrechter Zweibeiner in vernietetem Taucher-Messing & Ur-Schildpatt mit Wrack-Rammhammer & Bugholzschild)
- [ ] 14. `weisserhai` — **Korsarenfürst Carcharos** (Vernarbter aufrechter Zweibeiner mit gezackter Zweihand-Ankerklinge & Enterhaken-Kette)
- [ ] 15. `axolotl` — **Abyss-Duellant Vexolotl** (Düsterer aufrechter Zweibeiner-Seher/Duellant mit blutroten Kiemenhörnern & Doppel-Korallenklingen — KEINE brave Meerjungfrau)
- [ ] 16. `tiefseeanglerfisch` — **Käpt'n Barnaby** (Aufrechter zweibeiniger Tiefsee-Korsarenkapitän mit Harpunen-Waffe & einziger erlaubter Tiefsee-Köderlaterne — KEIN Vierbeiner)
- [ ] **Batch 2 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Härtetest-Tafel geprüft · `npm run lint && npm run build` grün · `git commit` & `git push` live!

---

## Batch 3 — `Natürlich` (`natuerlich`, 8/8 Helden · AFK-Mauler-Benchmark · 0 Vierbeiner, 0 Sättel, 0 Laternen!)
- [ ] 17. `loewe` — **König Kavir** (Aufrechter zweibeiniger Wüstenlöwen-Kriegskönig in schwerer Kriegs- & Knochenrüstung mit Großsäbel & Löwenschild — KEIN Vierbeiner/Sattel)
- [ ] 18. `elefant` — **Belagerungsherr Ganeshvara** (Kolossaler aufrechter Zweibeiner auf eisenbeschlagenen Säulenbeinen mit Belagerungshammer & Eisenschild — KEIN Vierbeiner/Sattel)
- [ ] 19. `nashorn` — **Sturmbrecher Rokhar** (Aufrechter zweibeiniger Aschesteppen-Sturmbrecher in vernietetem Horn- & Eisenpanzer mit Belagerungs-Streitaxt)
- [ ] 20. `gorilla` — **Kriegshäuptling Korgath** (Aufrechter zweibeiniger Silberrücken-Kriegshäuptling mit massiven Knochen-/Stahl-Brechern)
- [ ] 21. `zebra` — **Klingenmeisterin Zafira** (Aufrechte zweibeinige Steppen-Klingenmeisterin in Kriegs-Ornamenten & Knochenplatten mit Doppel-Kriegsklingen — KEIN Zentaur/Sattel)
- [ ] 22. `giraffe` — **Wächterfürst Kibo** (Hochgewachsener aufrechter zweibeiniger Ödland-Wächterfürst in schwerer Stammes-Plattenrüstung mit Großglefe & Langschild — KEIN Vierbeiner)
- [ ] 23. `fuchs` — **Schattenklinge Akiko** (Aufrechte zweibeinige Schatten-Klingenmeisterin mit Doppelklingen & kompaktem Schweif dicht hinter den Beinen — 0 Laterne)
- [ ] 24. `schlange` — **Schamanenfürst Naja-Kar** (Mittig gewundener gepanzerter Naga-Unterkörper mit Ritual-Kriegssense & Schädeltotem — 0 Rauchbecken/Laterne)
- [ ] **Batch 3 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Härtetest-Tafel geprüft · `npm run lint && npm run build` grün · `git commit` & `git push` live!

---

## Batch 4 — `Biohacked` (`biohacked`, 8/8 Helden · Chirurgische Fleisch-Alchemie · 0 Sattel-Kröten, 0 Spinnenbeine, 0 Laternen!)
- [ ] 25. `seuchentanktraeger` — **Dr. Moros** (Aufrechter Seuchen-Großchirurg mit Messing-Serumpumpen, Pestmaske, Knochensäge & Injektor-Werfer — 0 Räucherfass)
- [ ] 26. `aetzgiftmutant` — **Alchemisten-Lord Bufonidas** (Aufrechter zweibeiniger Mutagen-Alchemisten-Lord in verätztem Messing-Panzer mit Ätz-Streitkolben & Messingschild — KEINE Sattel-Kröte)
- [ ] 27. `elektrohirnexperiment` — **Biopunk-Archont Cortex** (Aufrechter zweibeiniger Biopunk-Archont mit Panzerglas-Hirnkuppel & paarigen Lichtbogen-Kriegshandschuhen)
- [ ] 28. `knochenklingensubjekt` — **Vivisektorin Vivisectra** (Aufrechter zweibeiniger Vivisektions-Champion mit verschmolzenen Knochen-Großklingen — KEINE Spinnenbeine, 0 Laterne)
- [ ] 29. `saeurebluthybride` — **Säureblut-Henkerin Seraphina** (Aufrechte zweibeinige Säureblut-Henkerin mit leuchtenden Serum-Schläuchen, Ätz-Kettenflegel & Injektorschild)
- [ ] 30. `fleischamalgam` — **Juggernaut Goliath-09** (Aufrechter zweibeiniger Fleisch-Alchemie-Juggernaut in genietetem Messing-Harnisch mit Defibrillator-Kriegshammer & Kettenhaken)
- [ ] 31. `vielaugenhomunkulus` — **Bio-Inquisitor Okulus-VII** (Okkulter Bio-Inquisitor mit 7-äugigem Messinghelm, Zangen-Kriegssense & Ketten-Grimoire auf frontal-symmetrischem Serum-/Tentakel-Unterbau)
- [ ] 32. `stimmberserker` — **Resonanzfürst Zerberus** (Aufrechter zweibeiniger Resonanz-Berserkerfürst mit Messing-Schallkragen & Belagerungs-Fäusten)
- [ ] **Batch 4 Gate**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` aktualisiert · `#0A0C10` Cross-Rig-Härtetest-Tafel geprüft · `npm run lint && npm run build` grün · `git commit` & `git push` live!

---

## Batch 5 — `Preview-Helden` (`untot` / `daemonisch` / `drakonisch` / `insekt`, 4/4 Helden · 0 Laternen!)
- [ ] 33. `phylakteriumlich` (`untot`) — **Erz-Prälat Vesperon** (Seelen-Inquisitor auf frontal-zentriertem schwebendem Geisternebel- & Prälaten-Roben-Unterkörper mit Beinhaus-Kriegssense & Ketten-Grimoire — 0 Laterne)
- [ ] 34. `scharlachmarquis` (`daemonisch`) — **Marquis Malakor** (Maskierter Höllen-Adliger auf aufrechten Obsidian-Kriegsstiefeln in dunklem Prunk mit Scharlach-Blutklinge & Klauen-Handschuh — 0 Kandelaber)
- [ ] 35. `wyverndrache` (`drakonisch`) — **Großfürst Igniszar** (Aufrechter zweibeiniger Drachen-Kriegsherr mit glühendem Brustkern, schweren Drachenplatten, Großschwert, Turmschild & kompaktem Schweif)
- [ ] 36. `gottesanbeterin` (`insekt`) — **Kaiserin Vespira** (Aufrechte zweibeinige Orchideen-Mantis-Schwarmkaiserin in edlem Klingen-Chitin mit Doppel-Sichelklingen — KEIN Mehrbein-Gestell)
- [ ] **Batch 5 Gate (36/36 FINALE)**: `rigSockets34Config.json` + `spielstand-daten.json` + `partCatalog.ts` komplett · Finale 36/36 `#0A0C10` Cross-Rig-Härtetest-Tafel geprüft · `npm run lint && npm run build` grün · `git commit` & `git push` live!
