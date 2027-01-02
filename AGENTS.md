# AGENTS.md — Verbindliche Architektur-, Rigging- & Art-Direction-Regeln für ASHFALL

Diese Datei definiert die verbindlichen technischen und gestalterischen Leitplanken für das Projekt **ASHFALL** (`The Sanctum` / `Altar`). Jede Änderung an Renderer, Solver, Katalog oder Asset-Pipeline muss diese Regeln strikt einhalten.

---

## 1. Verbindliche Frontend- & Renderer-Architektur (`Rig-v7.1` DOM-WebP-System)

1. **Kein `<canvas>`- oder WebGL-Umbau am Live-Altar**:
   - Das bestehende deterministische **5-Ebenen-DOM-WebP-Layer-System** in `src/fusion/ChimeraRenderer.tsx` und `src/fusion/localFusionRenderer.ts` bleibt zwingend erhalten.
   - Baue den Live-Renderer **NICHT** auf `<canvas>`-2D-Zeichnungen, SVG-Generatoren oder WebGL um und zerstöre nicht das bestehende `The Sanctum`- / `Altar`-UI (`src/fusion/ForgeModal.tsx`, `src/campaign/BestiaryModal.tsx`).
2. **Feste Eltern-Kind-DOM-Hierarchie gegen Naht-Trennung**:
   - `lower_body` (`legs`) steht mit **`0px` eigener Animation** fest am Boden verankert (`zIndex: 1`).
   - `arm_back` (`zIndex: 1`), `torso` (`zIndex: 3`), `head` (`zIndex: 4`) und `arm_front` (`zIndex: 5`) liegen gemeinsam in **einem einzigen Eltern-Container `upperBodyGroup`** (`[data-testid="upper-body-group"]`) mit `transform-origin` exakt auf dem finalen `waistSocket`.
   - Innerhalb von `upperBodyGroup` besitzen `torso` und `head` **`0px` eigene Translation**; `arm_front` und `arm_back` rotieren ausschließlich minimal (`±0.75deg`) um ihren `shoulderSocket`.
3. **Dual-WebP-Asset-Format für Mobile-Performance (0 Laufzeit-API-Calls)**:
   - Jedes Bauteil liegt unter `public/assets/parts/` als hochauflösendes `1024×1024` `.webp` (für Altar & Bestiarium) sowie als `160×160` `_thumb.webp` (für Slot-Buttons, Auswahlkarten, Zieh-Karten und Wunschliste).

---

## 2. Anatomische Socket-, Proportions- & Freistellungs-Gesetze (`Rig-v7.1+`)

1. **Echte anatomische Taillen-/Halsstumpf-Erkennung statt Bounding-Box-Mitte**:
   - `waistSocketX`, `waistSocketY` und `waistSocketWidth` (`hipSocketX`, `hipSocketY`, `cupOuterWidth` in `src/fusion/rigSockets34Config.json`) müssen exakt den **tatsächlichen anatomischen Torso-Anschlussstumpf** des `lower_body` vermessen – niemals die Bounding-Box-Mitte und niemals globale `y_min`-Spitzen von aufgestellten Schweifen (`Meisterin Akiko`), Rückenflügeln (`Astraea`) oder Rucksäcken/Satteltaschen (`Bufonidas`).
2. **Proportionale Zentauren- & Vierbeiner-Skalierung über `waistSocketWidth`**:
   - Skaliere `lower_body` relativ zu `torso` (und breiten Oberkörper-Armen) strikt über die tatsächliche Anschlussbreite `waistSocketWidth` am Hals-/Taillenstumpf – **niemals** über die gesamte äußere Sprite-Breite inklusive Schweif oder gespreizter Beine.
   - Halte eine kräftige Min/Max-Masseklammer für Zentauren/Vierbeiner ein, damit selbst unter massiven Armen (`Silberrücken Korgath`) kein „Pony-Effekt“ (`Astraea`, `Sternenhirsch Aurelion`) entsteht.
3. **Heroische `1:7,8`-Kopf-Körper-Regel & Hüft-Kopplung**:
   - Der anatomische Schädel-/Gesichtskern (`skullCoreH512`, `skullCoreW512` ohne Hörner/Hüte/Geweihe/Ringe) ist hart auf `38 %–44,5 %` der reinen Rumpf-Wirbelsäulenhöhe und `≤ 61 %` der Kern-Schulterbreite begrenzt (`0` Bobbleheads, `0` Pinheads).
4. **Keine hellen Stumpf-Deckel („Sausage Caps“) & `0` graue Halo-Ränder**:
   - Helle runde Schnittkappen an der oberen `lower_body`-Andockzone müssen offline im WebP-Solver abgeflacht/abgedunkelt (schattierter Sockel-Ansatz) und durch ausreichende Y-Eintauchtiefe des Torsos vollständig verdeckt werden, damit unter schmalen oder ausgefransten Mänteln niemals ein heller Stumpf-Deckel hervorblitzt.
   - Alle freigestellten WebP-Layer durchlaufen striktes Offline-Alpha-Defringing + abgedunkelte Grimdark-Tusche-Außenkonturen (`0` graue/weiße 1–2px-Fransen auf tiefschwarzem `#07080b`-Grund, `0` eingeschlossene Hintergrund-Inseln).

---

## 3. Verbindliche ASHFALL Grimdark Hero-First Art-Direction

1. **Harter post-apokalyptischer ASHFALL-Grimdark-Tuschestil**:
   - Kräftige, tiefschwarze Tusche-Outlines (Ink-Lines), markante Hell-Dunkel-Schatten (Chiaroscuro) und verwitterte, gezeichnete Materialien (angelaufenes Metall, rissiges Porzellan, Asche, Narben, schweres Leder/Chitin) statt weichem, pastelligem High-Fantasy-Spielzeug-Look.
   - Kontrast innerhalb jeder Fraktion wahren (majestätisch/erhaben, stoisch/gesichtslos/kurios, wild/furchteinflößend), aber **alle** im selben düsteren, scharf getuschten ASHFALL-Stil.
2. **Verbot geklonter Arm-/Waffen-Schablonen (Kein Paper-Doll-Klon-Look)**:
   - Schluss mit dem Einheitsmuster „45°-Stangenwaffe links + herunterhängende Laterne/Rauchfass/Lyra/Waage rechts“.
   - Jedes Hero-First-Set benötigt eigenständige, asymmetrische Waffen- und Arm-Silhouetten (Klauen, Großschilde, Kriegsfäuste, Armbrüste, Kettenhaken, Klingenfächer, Scheren, Kanonen, Folianten, mutierte Gliedmaßen).
3. **Keine leeren Reitsättel auf Zentauren-Rücken**:
   - Vierbeiner-/Zentauren-Unterkörper dürfen Schabracken, Panzerplatten, Ketten oder Riemenzeug tragen, aber **NIEMALS einen leeren Reitsattel** hinter einem Zentauren-Oberkörper.
4. **4-Slot-Chimären-Gesetz & geschlossene Schnittstellen (0 `flipX`)**:
   - Jede Kreatur besteht aus 5 echten `3/4`-Rechts-Layern (`arm_back`, `lower_body`, `torso`, `head`, `arm_front`, `0` `flipX`): Kopf eng am Hals geschnitten (ohne eigene Schultern), Rumpf strikt ärmellos (ohne Bizeps-Stümpfe), rechter Vorderarm mit echtem Handrücken außen (`dorsal grip`).
5. **Stopp-Punkt-Disziplin (Kein blinder Massen-Neubau)**:
   - Vor jeder Serien-Generierung neuer Fraktionen oder Stil-Korrekturen zuerst Prototyp + Cross-Rig-Härtetest auf tiefschwarzem Grund visuell prüfen und durch den User freigeben lassen.
