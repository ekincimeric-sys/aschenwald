#!/usr/bin/env python3
"""
Synchronizes `public/assets/spielstand-daten.json` (`partFiles`) German `archetypeName`, `partName`,
and `stars` directly from `src/fusion/partCatalog.ts` so UI manifests and save snapshots stay 100% consistent.
"""

import json
import os
import re

REPO_ROOT = "/home/antigravity/ekincimeric-sys/aschenwald"
CATALOG_TS = os.path.join(REPO_ROOT, "src/fusion/partCatalog.ts")
SPIELSTAND_JSON = os.path.join(REPO_ROOT, "public/assets/spielstand-daten.json")


def parse_catalog_ts(ts_text: str) -> dict:
    blocks = re.split(r"\n\s*\{\s*\n\s*archetypeId:\s*", ts_text)[1:]
    heroes = {}
    for blk in blocks:
        m_aid = re.match(r"'([^']+)'", blk)
        if not m_aid:
            continue
        aid = m_aid.group(1)
        m_rslug = re.search(r"raceSlug:\s*'([^']+)'", blk)
        m_name = re.search(r"archetypeName:\s*(?:'([^']*)'|\"([^\"]*)\")", blk)
        m_stars = re.search(r"baseStars:\s*([345])", blk)
        m_pnames = re.search(
            r"partNames:\s*\{\s*"
            r"head:\s*(?:'([^']*)'|\"([^\"]*)\"),\s*"
            r"torso:\s*(?:'([^']*)'|\"([^\"]*)\"),\s*"
            r"arms:\s*(?:'([^']*)'|\"([^\"]*)\"),\s*"
            r"legs:\s*(?:'([^']*)'|\"([^\"]*)\")",
            blk,
            re.DOTALL,
        )
        if not (m_rslug and m_name and m_stars and m_pnames):
            continue
        aname = m_name.group(1) if m_name.group(1) is not None else m_name.group(2)
        pnames = {
            "head": m_pnames.group(1) if m_pnames.group(1) is not None else m_pnames.group(2),
            "torso": m_pnames.group(3) if m_pnames.group(3) is not None else m_pnames.group(4),
            "arms": m_pnames.group(5) if m_pnames.group(5) is not None else m_pnames.group(6),
            "legs": m_pnames.group(7) if m_pnames.group(7) is not None else m_pnames.group(8),
        }
        heroes[aid] = {
            "raceSlug": m_rslug.group(1),
            "archetypeName": aname,
            "stars": int(m_stars.group(1)),
            "partNames": pnames,
        }
    return heroes


def main() -> None:
    with open(CATALOG_TS, "r", encoding="utf-8") as f:
        heroes = parse_catalog_ts(f.read())
    assert len(heroes) == 36, f"Expected 36 heroes in partCatalog.ts, parsed {len(heroes)}: {sorted(heroes.keys())}"

    with open(SPIELSTAND_JSON, "r", encoding="utf-8") as f:
        doc = json.load(f)

    part_files = doc.get("partFiles", {})
    updated = 0
    for pid, entry in part_files.items():
        m = re.match(r"^part_([a-z0-9]+)_(head|torso|arms|legs)_([a-z0-9]+)$", pid)
        if not m:
            continue
        rslug, zone, aid = m.group(1), m.group(2), m.group(3)
        if aid not in heroes:
            continue
        h = heroes[aid]
        entry["archetypeName"] = h["archetypeName"]
        entry["partName"] = h["partNames"][zone]
        entry["stars"] = h["stars"]
        # Ensure .webp extension
        if entry.get("file", "").endswith(".png"):
            entry["file"] = entry["file"][:-4] + ".webp"
        updated += 1

    with open(SPIELSTAND_JSON, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"[SYNC OK] Synchronized {updated}/144 part entries across 36 heroes in spielstand-daten.json")


if __name__ == "__main__":
    main()
