# ASHFALL · 5-Ebenen-3/4-Rig & Art-Direction Rollout (10 Fraktionen · 80 Arten · 100 % KOMPLETT)

> **Aktueller Stand**: **100 % KOMPLETT — Alle 10 Fraktionen (80 Arten · 320 Altar-Slots · 400 5-Ebenen-Sprites · 0 Platzhalter) live deployed!**  
> - **Live-URL (GitHub Pages)**: `https://ekincimeric-sys.github.io/aschenwald/` (`Public`, `build_type=workflow`, `HTTP 200`).
> - **Terminologie**: **ASHFALL** · **The Sanctum** · **Altar**.
> - **Deterministisches 5-Ebenen-3/4-Compositing**: `1_arm_back` → `2_lower_body` → `3_torso` → `4_head` → `5_arm_front` (3/4-Blickrichtung nach rechts; Gegnerteam per `scaleX(-1)` gespiegelt; Raritäts- & Status-Overlays per Code-Shader mit 0 Extra-Sprites).
> - **Socket- & Anker-Konfiguration**: Zentral gepflegt für alle 80 Arten in [`src/fusion/rigSockets34Config.json`](src/fusion/rigSockets34Config.json).
> - **Art-Direction**: Echter Kontrast in jeder Fraktion (**Majestätisch/Erhaben** · **Putzig/Stoisch/Gesichtslos** · **Wild/Furchteinflößend**) ohne Einheits-Grimdark, inklusive Spezial-Unterkörpern (`quadruped_centaur_34`, `serpentine_naga_34`, `root_canopy_34`, `arachnid_walker_34`, `tentacle_mantle_34`, `tracked_crawler_34`, `hover_rings_smoke_34`).

## Rollout-Protokoll

| Schritt | Umfang | Status |
| :--- | :--- | :--- |
| **Schritt 1** | Repo/Pages prüfen, 10-Fraktionen-Katalog (`Himmlisch` & `Dämonisch`), 5-Ebenen-Socket-JSON (`rigSockets34Config.json`), Alt-Prompts archivieren | ✅ **Erledigt** |
| **Schritt 2** | **1-Kit-Smoke-Test** (`kettenpanzerlaeufer`) im 5-Ebenen-3/4-Rig am Altar abgenommen | ✅ **Abgenommen** |
| **Schritt 3 (Neu-Etappe A)** | `Natürlich`, `Pflanzlich`, `Mechanisch`, `Insekt` (32 Kits = 160 Layer) generiert, geschnitten, kalibriert & live gepusht | ✅ **Live (32/32)** |
| **Schritt 4 (Neu-Etappe B)** | `Aquatisch`, `Drakonisch`, `Biohacked`, `Untot` (32 Kits = 160 Layer) generiert, geschnitten, kalibriert & live gepusht | ✅ **Live (32/32)** |
| **Schritt 5 (Neu-Etappe C)** | `Himmlisch` & `Dämonisch` (16 Kits = 80 Layer) generiert, geschnitten, kalibriert & live gepusht | ✅ **Live (16/16)** |
| **Schritt 6 (Universal-Rig v4.2)** | Dynamisches Socket-to-Socket-Docking für Rumpf, Arme & Unterkörper über alle 80 Arten & Kreuz-Kombinationen | ✅ **Live (80/80)** |
| **Schritt 7 (Kopf-Kalibrierung v5.1)** | Beleuchtungsunabhängige Kragen-Mitte (`headMountSocket`), Goldilocks-Kopfproportionen (`Median 0.72`) & 2.5D-Trapezhals-Einpassung ohne Halsloch über alle 6.400 Kopf×Rumpf-Kombis | ✅ **Live (80/80)** |
| **Schritt 8 (Universal-Rig v6)** | Lückenlose Rumpf↔Bein-Verbindung (`0` Hüftloch, `0` Trichterrand, `0` Hüftkugel), natürliche Hinterarm-Länge, verlustfreie 32-Bit-Originalfarben mit tiefschwarzen Tuschelinien (`0` `#C8D0D8`-Halos) & formfolgende 3D-Kontaktschatten auf farbneutralem Obsidian-Altar | ✅ **Live (80/80)** |

---

## Übersicht der 10 Fraktionen (80 / 80 Arten · 320 Altar-Slots · 400 5-Ebenen-Sprites)

1. **Natürlich (8 / 8 Kits ✅)** — Majestätisch (`Löwe`, `Elefant`, `Giraffe`) · Neutral/Elegant (`Zebra`, `Fuchs`) · Wild (`Gorilla`, `Nashorn`, `Schlange`)
2. **Pflanzlich (8 / 8 Kits ✅)** — Majestätisch (`Dornen-Eiche` Baumhirte, `Trauerweide` Waldgeist, `Blutrose` Dryade) · Putzig/Stoisch (`Sporen-Pilz`, `Wüsten-Kaktus`) · Gefährlich (`Venusfliegenfalle`, `Wurzel-Dorn`, `Lianen-Würger`)
3. **Mechanisch (8 / 8 Kits ✅)** — Erhaben/Clean (`Uhrwerk-Assassine`, `Lichtbogen-Wächter`) · Putzig/Stoisch (`Kettenpanzer-Läufer`, `Hochofen-Golem`, `Schweißbrenner-Drohne`) · Kalt/Tödlich (`Kreissägen-Automaton`, `Geschütz-Zenturio`, `Dampfkolben-Koloss`)
4. **Insekt (8 / 8 Kits ✅)** — Prächtig/Schillernd (`Nachtmotte`, `Hirschkäfer`, `Gottesanbeterin`) · Stoisch (`Ameisenlöwe`) · Raubtierhaft (`Vogelspinne`, `Skorpion`, `Hornisse`, `Tausendfüßler`)
5. **Aquatisch (8 / 8 Kits ✅)** — Stoisch/Urzeitlich (`Panzer-Schildkröte`, `Königskrabbe`) · Anmutig/Tiefsee (`Muräne`, `Hammerhai`, `Tiefsee-Anglerfisch`, `Krokodil`, `Riesenkrake`, `Weißer Hai`)
6. **Drakonisch (8 / 8 Kits ✅)** — Königlich/Erhaben (`Greif-Adler`, `Sturm-Kondor`, `Wyvern-Drache`) · Stoisch/Sympathisch (`Nacht-Eule`, `Schattenrabe`) · Wild/Furchteinflößend (`Basilisk`, `Vampir-Fledermaus`, `Knochengeier`)
7. **Biohacked (8 / 8 Kits ✅)** — Tragisch-Stoisch (`Seuchentank-Träger`, `Fleisch-Amalgam`) · Skurril/Gesichtslos (`Elektro-Hirn-Experiment`, `Vielaugen-Homunkulus`, `Ätzgift-Mutant` Schleim) · Entfesselt (`Säureblut-Hybride`, `Knochenklingen-Subjekt`, `Stimm-Berserker`)
8. **Untot (8 / 8 Kits ✅)** — Aristokratisch/Düster-Schön (`Vampir-Fürst`, `Gruftklingen-Ritter`, `Banshee-Geist`) · Rituell (`Phylakterium-Lich`, `Mumien-Priester`, `Henker-Wiedergänger`) · Verrottet (`Knochen-Koloss`, `Seuchen-Ghul`)
9. **Himmlisch (8 / 8 Kits ✅)** — Erhabene Pracht & Gesichtslosigkeit (`Porzellan-Erzengel`, `Ophanim-Seraph`, `Heiligtums-Glocke`, `Marmor-Wächter`, `Astral-Hirsch`, `Alabaster-Pegasus`, `Sonnen-Phönix`, `Kronen-Eule`)
10. **Dämonisch (8 / 8 Kits ✅)** — Dekadenter Adel & Abgrund-Unholde (`Scharlach-Marquis`, `Kronen-Abgrundnaga`, `Sichel-Tänzer`, `Masken-Kobold`, `Weihrauch-Kultist`, `Rubin-Abgrundspinne`, `Bankett-Moloch`, `Abgrund-Erzdämon`)
