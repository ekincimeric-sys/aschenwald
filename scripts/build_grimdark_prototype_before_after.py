#!/usr/bin/env python3
"""
Slices ONLY the 1 reworked Grimdark Hero-First prototype set (`Sternenhirsch Aurelion` Grimdark v2)
into `ART/scratch/grimdark_proto/` (leaving `public/assets/parts/` untouched prior to user sign-off)
and renders the 6-panel Vorher/Nachher comparison board on pure `#000000` black.
"""

import json
import os
import sys
from typing import Any, Dict

import numpy as np
from PIL import Image, ImageDraw
from rembg import new_session

REPO_ROOT = "/home/antigravity/ekincimeric-sys/aschenwald"
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

import rig_v7_crisp_webp as rv7
import fix_rig_v71_sockets_and_defringe as fix71

ART_DIR = fix71.ART_DIR
PROTO_DIR = os.path.join(ART_DIR, "scratch/grimdark_proto")
OLD_SHEET = os.path.join(ART_DIR, "hero34_himmlisch_aurelion_1798845982966.jpg")
NEW_SHEET = os.path.join(ART_DIR, "proto_grimdark_aurelion_1798870100303.jpg")
OUT_BOARD = os.path.join(ART_DIR, "rig_v71_grimdark_1set_before_after.png")


def measure_proto_stag_stump(arr_lb_1024: np.ndarray):
    a = arr_lb_1024[:, :, 3]
    r512 = (a[0::2, :] > 32) | (a[1::2, :] > 32)
    r512 = r512[:, 0::2] | r512[:, 1::2]
    ys = np.where(np.any(r512, axis=1))[0]
    y_top = int(ys[0])
    print(f"[PROTO STAG] lower_body y_top512={y_top}, y_bot512={int(ys[-1])}")
    for dy in range(6, 96, 10):
        yy = min(511, y_top + dy)
        xs = np.where(r512[yy, :])[0]
        if len(xs) > 0:
            # Find rightmost continuous run (front stag neck)
            runs = []
            s = xs[0]
            prev = xs[0]
            for x in xs[1:]:
                if x > prev + 2:
                    runs.append((s, prev))
                    s = x
                prev = x
            runs.append((s, prev))
            r_str = " ".join([f"[{a0}..{b0} m={(a0+b0)/2:.0f} w={b0-a0+1}]" for a0, b0 in runs if b0 - a0 >= 5])
            print(f"   y={yy:3d}: {r_str}")


def main() -> None:
    os.makedirs(PROTO_DIR, exist_ok=True)
    with open(fix71.SOCKETS_JSON_PATH, "r", encoding="utf-8") as f:
        sockets_doc = json.load(f)
    active_map: Dict[str, Any] = sockets_doc["active5LayerArchetypes"]

    session = new_session("isnet-general-use")
    proto_hero = {
        "heroName": "Sternenhirsch Aurelion (Grimdark v2)",
        "raceSlug": "himmlisch",
        "archetypeId": "lichthirsch",
        "locomotion": "quadruped_centaur_34",
        "massMultiplier": 1.38,
        "sheet": NEW_SHEET,
    }
    proto_cfg = rv7.process_hero_entry_v7(proto_hero, session, parts_dir=PROTO_DIR, force_reslice=True)

    # Inspect exact neck runs of the new Grimdark stag centaur lower_body
    lb_webp = os.path.join(PROTO_DIR, "part_himmlisch_lower_body_lichthirsch.webp")
    lb_arr_raw = np.array(Image.open(lb_webp).convert("RGBA"))
    measure_proto_stag_stump(lb_arr_raw)

    # Self-check refined front withers socket: seat torso directly into the bronze chest-gorget (wy=92, cap_top=60)
    wx, wy, ww = 376.0, 92.0, 112.0
    cap_top = 60.0
    cmin, cmax = 312.0, 448.0
    print(f"[PROTO STAG SOCKET] wx={wx}, wy={wy}, ww={ww}, cap_top={cap_top}, col=[{cmin}..{cmax}]")

    # Apply +14° clockwise rotation around arm_front's shoulder socket so the curved Falchion projects
    # cleanly forward-right into free space without crossing over the chest emblem or the Eclipse shield!
    af_wp = os.path.join(PROTO_DIR, "part_himmlisch_arm_front_lichthirsch.webp")
    af_im = Image.open(af_wp).convert("RGBA")
    piv_x = proto_cfg["arm_front"]["shoulderSocketX"] * 2.0
    piv_y = proto_cfg["arm_front"]["shoulderSocketY"] * 2.0
    # PIL rotate is counter-clockwise, so -14 degrees = 14 degrees clockwise (lowering sword forward-right)
    af_im_rot = af_im.rotate(-14.0, resample=Image.BICUBIC, center=(piv_x, piv_y))
    af_im_rot.save(af_wp, format="WEBP", quality=94, method=4)

    # Apply Grimdark stump recess + outer-contour defringe to all 5 prototype layers
    for lid in ("head", "torso", "arm_front", "arm_back", "lower_body"):
        wp = os.path.join(PROTO_DIR, f"part_himmlisch_{lid}_lichthirsch.webp")
        arr = np.array(Image.open(wp).convert("RGBA"))
        if lid == "lower_body":
            arr = fix71.recess_and_darken_stump_cap_hidpi(arr, wx, wy, ww, cap_top, cmin, cmax)
        arr = fix71.apply_grimdark_ink_defringe_hidpi(arr)
        Image.fromarray(arr, mode="RGBA").save(wp, format="WEBP", quality=94, method=4)
        proto_cfg[lid]["opaqueBounds512"] = fix71.measure_opaque_bounds_512_from_hidpi(arr)

    # Seat arm_back shoulder ball cleanly inside right shoulder socket & open shield slightly outward-right
    proto_cfg["arm_back"]["shoulderSocketX"] = 172.0
    proto_cfg["arm_back"]["shoulderSocketY"] = 58.0
    proto_cfg["arm_front"]["shoulderSocketX"] = 124.0
    proto_cfg["arm_front"]["shoulderSocketY"] = 118.0

    # Check shoulder sockets on prototype arm_front & arm_back
    print("Proto arm_front cfg:", proto_cfg["arm_front"])
    print("Proto arm_back  cfg:", proto_cfg["arm_back"])
    print("Proto torso     cfg:", proto_cfg["torso"])
    print("Proto head      cfg:", proto_cfg["head"])

    ob_lb = proto_cfg["lower_body"]["opaqueBounds512"]
    ly1 = float(ob_lb["sy"] + ob_lb["sh"])
    proto_cfg["lower_body"].update(
        {
            "waistSocketX": wx,
            "waistSocketY": wy,
            "waistSocketWidth": ww,
            "hipSocketX": wx,
            "hipSocketY": wy,
            "cupOuterWidth": ww,
            "legHeightBelowHip": round(max(95.0, ly1 - wy), 1),
            "naturalHipStageWidth": round(float(np.clip(ww * 0.86, 82.0, 98.0)), 1),
            "massMultiplier": 1.38,
        }
    )
    proto_cfg["_customPartsDir"] = PROTO_DIR

    # Register isolated prototype key `lichthirsch_grimdark` in in-memory map for Before/After rendering
    # (note: load_webp uses archetype key as suffix, so let's also symlink/copy under `_lichthirsch_grimdark.webp`)
    for lid in ("head", "torso", "arm_front", "arm_back", "lower_body"):
        src_p = os.path.join(PROTO_DIR, f"part_himmlisch_{lid}_lichthirsch.webp")
        dst_p = os.path.join(PROTO_DIR, f"part_himmlisch_{lid}_lichthirsch_grimdark.webp")
        Image.open(src_p).save(dst_p, format="WEBP", quality=94, method=4)

    test_map = dict(active_map)
    test_map["lichthirsch_grimdark"] = proto_cfg

    # Build 2x3 Vorher/Nachher Comparison Board on Pure #000000 Black!
    W_CELL = 760
    H_CELL = 660
    COLS = 3
    ROWS = 2
    board = Image.new("RGB", (COLS * W_CELL, ROWS * (H_CELL + 54) + 76), (0, 0, 0))
    draw = ImageDraw.Draw(board)
    f_title = fix71._load_font(22)
    f_lbl = fix71._load_font(15)
    f_sub = fix71._load_font(13)

    draw.text(
        (26, 22),
        "TEIL 2 PROTOTYP-VERGLEICH (VORHER vs. NACHHER) — STERNENHIRSCH AURELION IM ASHFALL GRIMDARK-TUSCHESTIL",
        fill=(242, 209, 132),
        font=f_title,
    )

    def fit_sheet_card(sheet_path: str) -> Image.Image:
        im = Image.open(sheet_path).convert("RGB")
        tw = W_CELL - 32
        th = round(tw * (2.0 / 3.0))
        im_r = im.resize((tw, th), Image.LANCZOS)
        card = Image.new("RGB", (W_CELL - 32, H_CELL - 32), (8, 9, 12))
        card.paste(im_r, (0, (H_CELL - 32 - th) // 2))
        return card

    cells = [
        (
            0, 0,
            "VORHER 1A: Alter Rohbogen (Weicher Pastell-Look)",
            "45°-Einheits-Speer + hängende Lyra-Laterne + leerer blauer Reitsattel",
            fit_sheet_card(OLD_SHEET),
            (150, 86, 86),
        ),
        (
            0, 1,
            "VORHER 1B: Altes Set auf #000000 Reinschwarz",
            "Heller High-Fantasy-Look, Hänge-Lyra & Reitsattel hinter Zentauren-Rücken",
            fix71.compose_hidpi_1024_stage_v71_fixed(
                test_map, "lichthirsch", "lichthirsch", "lichthirsch", "lichthirsch", bg_mode="pure_black"
            ).resize((H_CELL - 32, H_CELL - 32), Image.LANCZOS),
            (150, 86, 86),
        ),
        (
            0, 2,
            "VORHER 1C: Alter Cross-Mix (Barnaby + Aurelion-Arme/Beine)",
            "Stilbruch zwischen rauem Barnaby-Mantel und hellem Pastell-Hirsch",
            fix71.compose_hidpi_1024_stage_v71_fixed(
                test_map, "elektrohirnexperiment", "tiefseeanglerfisch", "lichthirsch", "lichthirsch", bg_mode="pure_black"
            ).resize((H_CELL - 32, H_CELL - 32), Image.LANCZOS),
            (150, 86, 86),
        ),
        (
            1, 0,
            "NACHHER 2A: Neuer ASHFALL Grimdark-Tusche-Rohbogen",
            "Kräftige Ink-Lines, Chiaroscuro, Runen-Falchion + Rundschild, 0 Sattel, 0 Laterne",
            fit_sheet_card(NEW_SHEET),
            (196, 158, 84),
        ),
        (
            1, 1,
            "NACHHER 2B: Neues Grimdark-Set auf #000000 (200%-Check)",
            "Verwittertes Elfenbein/Bronze, dorsaler Schwertgriff, Rundschild, 0 Graurand",
            fix71.compose_hidpi_1024_stage_v71_fixed(
                test_map, "lichthirsch_grimdark", "lichthirsch_grimdark", "lichthirsch_grimdark", "lichthirsch_grimdark", bg_mode="pure_black"
            ).resize((H_CELL - 32, H_CELL - 32), Image.LANCZOS),
            (196, 158, 84),
        ),
        (
            1, 2,
            "NACHHER 2C: Grimdark Cross-Mix (Cortex + Barnaby + Aurelion v2)",
            "100 % einheitlicher ASHFALL-Tuschestil mit Barnaby & Cortex auf #000000",
            fix71.compose_hidpi_1024_stage_v71_fixed(
                test_map, "elektrohirnexperiment", "tiefseeanglerfisch", "lichthirsch_grimdark", "lichthirsch_grimdark", bg_mode="pure_black"
            ).resize((H_CELL - 32, H_CELL - 32), Image.LANCZOS),
            (196, 158, 84),
        ),
    ]

    for r, c, title_txt, sub_txt, img_card, border_col in cells:
        ox = c * W_CELL + 16
        oy = r * (H_CELL + 54) + 72
        panel_bg = Image.new("RGB", (W_CELL - 32, H_CELL - 32), (0, 0, 0))
        if img_card.size[0] < W_CELL - 32:
            panel_bg.paste(img_card.convert("RGB"), ((W_CELL - 32 - img_card.size[0]) // 2, 0))
        else:
            panel_bg = img_card.convert("RGB")
        board.paste(panel_bg, (ox, oy + 44))
        draw.rectangle([ox, oy + 44, ox + W_CELL - 32, oy + 44 + H_CELL - 32], outline=border_col, width=2)
        draw.text((ox + 4, oy + 2), title_txt, fill=(240, 228, 198), font=f_lbl)
        draw.text((ox + 4, oy + 22), sub_txt, fill=(176, 170, 156), font=f_sub)

    board.save(OUT_BOARD, format="PNG", optimize=True)
    print(f"Saved Vorher/Nachher prototype comparison board: {OUT_BOARD}")


if __name__ == "__main__":
    main()
