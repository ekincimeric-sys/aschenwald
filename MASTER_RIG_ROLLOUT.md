# ASHFALL · 5-Ebenen-3/4-Rig & Art-Direction Rollout (10 Fraktionen · 80 Arten)

> **Aktueller Stand**: **Schritt 1 & Schritt 2 (1-Kit-Smoke-Test) abgeschlossen — STOPP-PUNKT vor Neu-Etappe A!**  
> - **Live-URL (GitHub Pages)**: `https://ekincimeric-sys.github.io/aschenwald/` (`Public`, `build_type=workflow`, `HTTP 200`).
> - **Terminologie**: **ASHFALL** · **The Sanctum** · **Altar**.
> - **Deterministisches 5-Ebenen-3/4-Compositing**: `1_arm_back` → `2_lower_body` → `3_torso` → `4_head` → `5_arm_front` (3/4-Blickrichtung nach rechts; Gegnerteam per `scaleX(-1)` gespiegelt; Raritäts- & Status-Overlays per Code-Shader mit 0 Extra-Sprites).
> - **Socket- & Anker-Konfiguration**: Zentral gepflegt in [`src/fusion/rigSockets34Config.json`](src/fusion/rigSockets34Config.json).
> - **Art-Direction-Sperre**: Alle alten Frontal-Sprites wurden restlos entfernt; erzwungene `grimdark / skull / snarling fangs / spikes / chains`-Prompts wurden archiviert (`scripts/archive/`) und durch echten Kontrast (**Majestätisch/Erhaben** · **Putzig/Stoisch/Gesichtslos** · **Wild/Furchteinflößend**) über alle **10 Fraktionen** ersetzt.

## Rollout-Protokoll (mit festen Abnahme-Stopps)

| Schritt | Umfang | Status |
| :--- | :--- | :--- |
| **Schritt 1** | Repo/Pages prüfen, 10-Fraktionen-Katalog (`Himmlisch` & `Dämonisch`), 5-Ebenen-Socket-JSON (`rigSockets34Config.json`), Alt-Prompts archivieren | ✅ **Erledigt** |
| **Schritt 2 (STOPP & ZEIGEN)** | **1-Kit-Smoke-Test** (`kettenpanzerlaeufer`: `1_arm_back`, `2_lower_body`, `3_torso`, `4_head`, `5_arm_front`) schneiden & auf `390×844` am Altar zeigen | ✅ **Bereit zur Abnahme** |
| **Schritt 3 (Neu-Etappe A)** | Nach Freigabe: `Natürlich`, `Pflanzlich`, `Mechanisch`, `Insekt` im 5-Ebenen-3/4-Stil generieren, schneiden & pushen | ⏸️ Wartet auf OK |
| **Schritt 4 (Neu-Etappe B)** | Nach Check: `Aquatisch`, `Drakonisch`, `Biohacked`, `Untot` im selben Guss generieren, schneiden & pushen | ⏸️ Wartet auf OK |
| **Schritt 5 (Neu-Etappe C)** | Nach Check: `Himmlisch` & `Dämonisch` im selben Guss ergänzen & pushen | ⏸️ Wartet auf OK |

---

## Übersicht der 10 Fraktionen (80 Arten · 320 Altar-Slots · 400 5-Ebenen-Sprites)

1. **Natürlich (0 / 8 Kits)** — Majestätisch (`Löwe`, `Elefant`, `Giraffe`) · Neutral/Elegant (`Zebra`, `Fuchs`) · Wild (`Gorilla`, `Nashorn`, `Schlange`)
2. **Pflanzlich (0 / 8 Kits)** — Majestätisch (`Dornen-Eiche` Baumhirte, `Trauerweide` Waldgeist, `Blutrose` Dryade) · Putzig/Stoisch (`Sporen-Pilz`, `Wüsten-Kaktus`) · Gefährlich (`Venusfliegenfalle`, `Wurzel-Dorn`, `Lianen-Würger`)
3. **Mechanisch (1 / 8 Kits · ✅ 1-Kit-Smoke-Test aktiv: `kettenpanzerlaeufer`)** — Erhaben/Clean (`Uhrwerk-Assassine`, `Lichtbogen-Wächter`) · Putzig/Stoisch (`Kettenpanzer-Läufer` ✅, `Hochofen-Golem`, `Schweißbrenner-Drohne`) · Kalt/Tödlich (`Kreissägen-Automaton`, `Geschütz-Zenturio`, `Dampfkolben-Koloss`)
4. **Insekt (0 / 8 Kits)** — Prächtig/Schillernd (`Nachtmotte`, `Hirschkäfer`, `Gottesanbeterin`) · Stoisch (`Ameisenlöwe`) · Raubtierhaft (`Vogelspinne`, `Skorpion`, `Hornisse`, `Tausendfüßler`)
5. **Aquatisch (0 / 8 Kits)** — Stoisch/Urzeitlich (`Panzer-Schildkröte`, `Königskrabbe`) · Anmutig/Tiefsee (`Muräne`, `Hammerhai`, `Tiefsee-Anglerfisch`, `Krokodil`, `Riesenkrake`, `Weißer Hai`)
6. **Drakonisch (0 / 8 Kits)** — Königlich/Erhaben (`Greif-Adler`, `Sturm-Kondor`, `Nacht-Eule`) · Wild/Furchteinflößend (`Wyvern-Drache`, `Basilisk`, `Vampir-Fledermaus`, `Schattenrabe`, `Knochengeier`)
7. **Biohacked (0 / 8 Kits)** — Tragisch-Stoisch (`Seuchentank-Träger`) · Skurril/Gesichtslos (`Elektro-Hirn-Experiment`, `Vielaugen-Homunkulus`) · Entfesselt (`Fleisch-Amalgam`, `Säureblut-Hybride`, `Knochenklingen-Subjekt`, `Ätzgift-Mutant`, `Stimm-Berserker`)
8. **Untot (0 / 8 Kits)** — Aristokratisch/Düster-Schön (`Vampir-Fürst`, `Gruftklingen-Ritter`, `Banshee-Geist`) · Rituell (`Phylakterium-Lich`, `Mumien-Priester`, `Henker-Wiedergänger`) · Verrottet (`Knochen-Koloss`, `Seuchen-Ghul`)
9. **Himmlisch (0 / 8 Kits)** — Erhabene Pracht & Gesichtslosigkeit (`Porzellan-Erzengel`, `Ophanim-Seraph`, `Heiligtums-Glocke`, `Marmor-Wächter`, `Astral-Hirsch`, `Alabaster-Pegasus`, `Sonnen-Phönix`, `Kronen-Eule`)
10. **Dämonisch (0 / 8 Kits)** — Dekadenter Adel & Abgrund-Unholde (`Scharlach-Marquis`, `Kronen-Abgrundnaga`, `Masken-Kobold`, `Weihrauch-Kultist`, `Rubin-Abgrundspinne`, `Sichel-Tänzer`, `Bankett-Moloch`, `Abgrund-Erzdämon`)
