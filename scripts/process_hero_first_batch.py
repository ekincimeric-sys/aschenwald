#!/usr/bin/env python3
"""
ASHFALL: FALLEN SANCTUM — Stage C Batch Processor (Rig-v7 / Rig-v7.1)
Drives `rig_v7_crisp_webp.py` and `fix_rig_v71_sockets_and_defringe.py` for True Hero-First batches:
1. Exports Stage A full-body Master Heroes -> `public/assets/master_heroes/master_{archetypeId}.webp`
2. Slices Stage B 5-part deconstruction sheets (`#C8D0D8`) -> `1024x1024` HiDPI WebP + `160x160` `_thumb.webp`
3. Applies enclosed-island purging, upper-waist-ring stump darkening (`0` bright caps), and `1.5px-2px` `#08090C`
   Grimdark outer-ink color-decontamination (`0px` gray/white halo on `#0A0C10` pure black altar)
4. Updates `src/fusion/rigSockets34Config.json` (true upper waist ring `hipSocketX/Y`, `cupOuterWidth`)
5. Renders `#0A0C10` Pureblood + 5-Part Audit Board and 4-Faction Cross-Rig Stress-Test Board.
"""

import json
import math
import os
import sys
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw
from rembg import new_session

REPO_ROOT = "/home/antigravity/ekincimeric-sys/aschenwald"
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

import rig_v7_crisp_webp as rv7
import fix_rig_v71_sockets_and_defringe as fix71

MASTER_DIR = os.path.join(REPO_ROOT, "public/assets/master_heroes")
PARTS_DIR = os.path.join(REPO_ROOT, "public/assets/parts")
SOCKETS_PATH = os.path.join(REPO_ROOT, "src/fusion/rigSockets34Config.json")


def save_master_hero_webp(src_img_path: str, archetype_id: str) -> str:
    os.makedirs(MASTER_DIR, exist_ok=True)
    im = Image.open(src_img_path).convert("RGB")
    out_path = os.path.join(MASTER_DIR, f"master_{archetype_id}.webp")
    im.save(out_path, format="WEBP", quality=93, method=4)
    return out_path


def segment_5_islands_with_optional_boxes(
    sheet_rgba: np.ndarray,
    archetype_id: str,
    zone_boxes_frac: Optional[Dict[str, Tuple[float, float, float, float]]] = None,
    zone_polys_frac: Optional[Dict[str, List[Tuple[float, float]]]] = None,
) -> Dict[str, np.ndarray]:
    """
    Uses `rv7.segment_5_islands_hidpi_1024` by default, or explicit fractional bounding boxes / polygons
    when a multi-piece floating ring/ornament or touching contour needs explicit region grouping.
    """
    if not zone_boxes_frac and not zone_polys_frac:
        return rv7.segment_5_islands_hidpi_1024(sheet_rgba, archetype_id)

    H, W = sheet_rgba.shape[:2]
    framed_1024: Dict[str, np.ndarray] = {}
    all_zones = ("head", "torso", "arm_back", "arm_front", "lower_body")
    for z in all_zones:
        if zone_polys_frac and z in zone_polys_frac:
            pts = np.array(
                [[int(round(px * W)), int(round(py * H))] for px, py in zone_polys_frac[z]],
                dtype=np.int32,
            )
            pmask = np.zeros((H, W), dtype=np.uint8)
            cv2.fillPoly(pmask, [pts], 255)
            sub = sheet_rgba.copy()
            sub[pmask == 0] = 0
        elif zone_boxes_frac and z in zone_boxes_frac:
            fx0, fy0, fx1, fy1 = zone_boxes_frac[z]
            bx0 = max(0, int(round(fx0 * W)))
            by0 = max(0, int(round(fy0 * H)))
            bx1 = min(W, int(round(fx1 * W)))
            by1 = min(H, int(round(fy1 * H)))
            sub = sheet_rgba[by0:by1, bx0:bx1].copy()
        else:
            raise ValueError(f"[{archetype_id}] Missing zone specification for {z}!")

        ys, xs = np.where(sub[:, :, 3] > 14)
        assert len(ys) > 0, f"[{archetype_id}] Empty explicit zone region for {z}!"
        crop = sub[int(ys.min()) : int(ys.max()) + 1, int(xs.min()) : int(xs.max()) + 1].copy()
        ch, cw = crop.shape[:2]
        s = min(float(rv7.HIDPI_MAX_CONTENT) / float(max(1, max(cw, ch))), 1.85)
        if abs(s - 1.0) > 0.005:
            nw = max(1, int(round(cw * s)))
            nh = max(1, int(round(ch * s)))
            crop = np.array(Image.fromarray(crop, mode="RGBA").resize((nw, nh), Image.LANCZOS))
            ch, cw = crop.shape[:2]
        canvas = np.zeros((rv7.HIDPI_SPRITE_SIZE, rv7.HIDPI_SPRITE_SIZE, 4), dtype=np.uint8)
        ox = (rv7.HIDPI_SPRITE_SIZE - cw) // 2
        oy = (rv7.HIDPI_SPRITE_SIZE - ch) // 2
        canvas[oy : oy + ch, ox : ox + cw] = crop
        canvas = rv7.purge_enclosed_gray_ring_holes_hidpi(canvas)
        canvas = rv7.crisp_interior_sharpen_rgba(canvas)
        framed_1024[z] = canvas
    return framed_1024


def process_single_hero_stage_c(
    entry: Dict[str, Any],
    session: Any,
) -> Dict[str, Any]:
    """
    Executes full Stage C for one hero:
    - Saves `master_{archetypeId}.webp`
    - Slices Stage B sheet into 5 `1024x1024` RGBA layers
    - Computes Rig-v7.1 sockets (and applies any fine-tune socket overrides)
    - Applies upper-waist-ring stump flattening/darkening + `#08090C` outer-ink defringing
    - Exports `1024x1024` `.webp` + `160x160` `_thumb.webp`
    """
    aid = entry["archetypeId"]
    rslug = entry["raceSlug"]
    locomotion = entry["locomotion"]
    mass_mult = float(entry.get("massMultiplier", 1.16))

    if entry.get("masterImage"):
        m_out = save_master_hero_webp(entry["masterImage"], aid)
        print(f"[STAGE A] Saved {m_out}")

    sheet_im = Image.open(entry["partsSheet"]).convert("RGB")
    sw, sh = sheet_im.size
    target_w, target_h = 1872, 1248
    if abs((sw / float(sh)) - (target_w / float(target_h))) > 0.04:
        # Preserve exact 1:1 pixel aspect ratio by padding horizontally/vertically with sheet corner gray
        arr_rgb = np.array(sheet_im)
        bg_col = tuple(int(x) for x in np.median(arr_rgb[:24, :24], axis=(0, 1)))
        if (sw / float(sh)) < (target_w / float(target_h)):
            new_w = int(round(sh * (target_w / float(target_h))))
            padded = Image.new("RGB", (new_w, sh), bg_col)
            padded.paste(sheet_im, ((new_w - sw) // 2, 0))
            sheet_im = padded
        else:
            new_h = int(round(sw * (target_h / float(target_w))))
            padded = Image.new("RGB", (sw, new_h), bg_col)
            padded.paste(sheet_im, (0, (new_h - sh) // 2))
            sheet_im = padded
    if sheet_im.size != (target_w, target_h):
        sheet_im = sheet_im.resize((target_w, target_h), Image.LANCZOS)

    sheet_rgba = rv7.extract_full_sheet_clean_rgba_v7(np.array(sheet_im), session)
    sprites_1024 = segment_5_islands_with_optional_boxes(
        sheet_rgba, aid, entry.get("zoneBoxesFrac"), entry.get("zonePolysFrac")
    )

    # Temporarily apply head scale override if provided in entry
    if "headScaleOverride" in entry:
        rv7.HEAD_CORE_SCALE_OVERRIDES[aid] = tuple(entry["headScaleOverride"])
    elif aid in rv7.HEAD_CORE_SCALE_OVERRIDES:
        # Remove stale old-art override so fresh Stage B proportions are measured cleanly
        del rv7.HEAD_CORE_SCALE_OVERRIDES[aid]

    if "torsoCollarYOverride" in entry:
        rv7.TORSO_COLLAR_Y_OVERRIDES[aid] = float(entry["torsoCollarYOverride"])
    elif aid in rv7.TORSO_COLLAR_Y_OVERRIDES:
        del rv7.TORSO_COLLAR_Y_OVERRIDES[aid]

    cfg = rv7.compute_hero_sockets_v7(sprites_1024, aid, locomotion, mass_mult)
    cfg["raceSlug"] = rslug

    # Apply optional socket fine-tune overrides
    overrides = entry.get("socketOverrides", {})
    for layer_key, ov_dict in overrides.items():
        if layer_key in cfg and isinstance(cfg[layer_key], dict):
            for k, v in ov_dict.items():
                if isinstance(v, dict) and isinstance(cfg[layer_key].get(k), dict):
                    cfg[layer_key][k].update(v)
                else:
                    cfg[layer_key][k] = v

    lb = cfg["lower_body"]
    wx = float(lb["waistSocketX"])
    wy = float(lb["waistSocketY"])
    ww = float(lb["waistSocketWidth"])
    cap_top = float(overrides.get("lower_body", {}).get("rimTopY", lb["rimTopY"] + 3.0))
    cmin = float(overrides.get("lower_body", {}).get("colMinX512", max(8.0, wx - 0.56 * ww)))
    cmax = float(overrides.get("lower_body", {}).get("colMaxX512", min(504.0, wx + 0.56 * ww)))

    os.makedirs(PARTS_DIR, exist_ok=True)
    for lid in ("head", "torso", "arm_front", "arm_back", "lower_body"):
        arr = sprites_1024[lid].copy()
        arr = fix71.purge_enclosed_gray_ring_holes_hidpi(arr)
        if lid == "lower_body":
            arr = fix71.recess_and_darken_stump_cap_hidpi(arr, wx, wy, ww, cap_top, cmin, cmax)
        arr = fix71.apply_grimdark_ink_defringe_hidpi(arr)

        webp_path = os.path.join(PARTS_DIR, f"part_{rslug}_{lid}_{aid}.webp")
        thumb_path = os.path.join(PARTS_DIR, f"part_{rslug}_{lid}_{aid}_thumb.webp")
        Image.fromarray(arr, mode="RGBA").save(
            webp_path, format="WEBP", quality=94, alpha_quality=96, method=4
        )
        rv7.build_160_thumbnail_rgba(arr).save(
            thumb_path, format="WEBP", quality=86, alpha_quality=92, method=4
        )
        cfg[lid]["opaqueBounds512"] = fix71.measure_opaque_bounds_512_from_hidpi(arr)

    # Recompute legHeightBelowHip and synchronize hipSocket/waistSocket keys
    ob_lb = cfg["lower_body"]["opaqueBounds512"]
    ly1 = float(ob_lb["sy"] + ob_lb["sh"])
    lb["hipSocketX"] = round(wx, 1)
    lb["hipSocketY"] = round(wy, 1)
    lb["cupOuterWidth"] = round(ww, 1)
    lb["waistSocketX"] = round(wx, 1)
    lb["waistSocketY"] = round(wy, 1)
    lb["waistSocketWidth"] = round(ww, 1)
    lb["rimTopY"] = round(cap_top, 1)
    lb["bowlBottomY"] = round(wy + 6.0, 1)
    lb["legHeightBelowHip"] = round(max(95.0, ly1 - wy), 1)

    print(
        f"[STAGE C OK] {entry['heroName']} ({aid}, {locomotion}): "
        f"waist=({wx:.1f},{wy:.1f}, w={ww:.1f}), mass={lb['massMultiplier']:.2f}, "
        f"headScale={cfg['head']['stageScale']:.3f}, torsoScale={cfg['torso']['stageScale']:.3f}"
    )
    return cfg


def render_batch_audit_board(
    active_map: Dict[str, Any],
    batch_entries: List[Dict[str, Any]],
    title: str,
    out_path: str,
) -> None:
    """
    Renders each hero in the batch on `#0A0C10` Reinschwarz alongside its 5 isolated WebP cutouts
    with socket markers so we can visually verify:
    - 0px gray/white halo on `#0A0C10`
    - 0 torso holes behind arm_front, 0 sleeve stumps
    - 0 bright waist stump caps on lower_body
    - 0 lanterns (except tiefseeanglerfisch) & 0 quadrupeds/arachnids
    """
    n = len(batch_entries)
    cols = 2
    rows = math.ceil(n / cols)
    cell_w = 980
    cell_h = 520
    board = Image.new("RGB", (cols * cell_w, rows * cell_h + 64), (10, 12, 16))
    draw = ImageDraw.Draw(board)
    f_title = fix71._load_font(20)
    f_lbl = fix71._load_font(14)
    f_sm = fix71._load_font(11)
    draw.text((20, 18), title, fill=(242, 209, 132), font=f_title)

    for idx, ent in enumerate(batch_entries):
        aid = ent["archetypeId"]
        rslug = ent["raceSlug"]
        cfg = active_map[aid]
        r, c = divmod(idx, cols)
        ox = c * cell_w + 12
        oy = r * cell_h + 60

        draw.rectangle([ox, oy, ox + cell_w - 24, oy + cell_h - 14], outline=(140, 110, 62), width=2)
        draw.text(
            (ox + 10, oy + 6),
            f"{idx+1}. {ent['heroName']} ({aid} · {cfg['lower_body']['locomotion']})",
            fill=(238, 228, 204),
            font=f_lbl,
        )

        # Left half: assembled pureblood hero on #0A0C10 Reinschwarz (460x460)
        assembled = fix71.compose_hidpi_1024_stage_v71_fixed(
            active_map, aid, aid, aid, aid, parts_dir=PARTS_DIR, bg_mode="pure_black"
        ).resize((464, 464), Image.LANCZOS)
        board.paste(assembled.convert("RGB"), (ox + 10, oy + 34))

        # Right half: 5 isolated cutouts on #0A0C10 (3 top + 2 bottom, 150x150 each) with socket crosshairs
        mini_specs = [
            ("head", 0, 0, cfg["head"]["neckPlugX"], cfg["head"]["neckPlugY"]),
            ("torso", 1, 0, cfg["torso"]["waistPlug"]["x"], cfg["torso"]["waistPlug"]["seatY"]),
            ("arm_back", 2, 0, cfg["arm_back"]["shoulderSocketX"], cfg["arm_back"]["shoulderSocketY"]),
            ("arm_front", 0, 1, cfg["arm_front"]["shoulderSocketX"], cfg["arm_front"]["shoulderSocketY"]),
            ("lower_body", 1, 1, cfg["lower_body"]["waistSocketX"], cfg["lower_body"]["waistSocketY"]),
        ]
        for lid, mc, mr, sx512, sy512 in mini_specs:
            mx = ox + 486 + mc * 156
            my = oy + 42 + mr * 226
            p_im = Image.open(os.path.join(PARTS_DIR, f"part_{rslug}_{lid}_{aid}.webp")).convert("RGBA")
            p_mini = p_im.resize((148, 148), Image.LANCZOS)
            tile = Image.new("RGBA", (148, 148), (10, 12, 16, 255))
            tile.alpha_composite(p_mini)
            board.paste(tile.convert("RGB"), (mx, my + 18))
            draw.rectangle([mx, my + 18, mx + 148, my + 166], outline=(70, 76, 90), width=1)
            draw.text((mx + 2, my), lid, fill=(190, 198, 212), font=f_sm)
            px = mx + sx512 * (148.0 / 512.0)
            py = my + 18 + sy512 * (148.0 / 512.0)
            draw.ellipse([px - 3, py - 3, px + 3, py + 3], fill=(0, 255, 150))

        # Also show Stage A master thumbnail in bottom-right slot (mc=2, mr=1)
        m_path = os.path.join(MASTER_DIR, f"master_{aid}.webp")
        if os.path.exists(m_path):
            mx = ox + 486 + 2 * 156
            my = oy + 42 + 1 * 226
            m_im = Image.open(m_path).convert("RGB")
            m_im.thumbnail((148, 196), Image.LANCZOS)
            board.paste(m_im, (mx + (148 - m_im.width) // 2, my + 18))
            draw.text((mx + 2, my), "master_A", fill=(230, 195, 110), font=f_sm)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    board.save(out_path, format="PNG", optimize=True)
    print(f"[AUDIT BOARD] Saved {out_path}")


def render_cross_rig_stresstest_board(
    active_map: Dict[str, Any],
    panels: List[Tuple[str, str, str, str, str]],
    title: str,
    out_path: str,
) -> None:
    cols = 4
    cell = 640
    rows = math.ceil(len(panels) / cols)
    board = Image.new("RGB", (cols * cell, rows * (cell + 46) + 68), (10, 12, 16))
    draw = ImageDraw.Draw(board)
    f_title = fix71._load_font(20)
    f_lbl = fix71._load_font(13)
    draw.text((24, 20), title, fill=(242, 209, 132), font=f_title)

    for idx, (lbl, ha, ta, aa, la) in enumerate(panels):
        r, c = divmod(idx, cols)
        ox = c * cell + 14
        oy = r * (cell + 46) + 62
        st = fix71.compose_hidpi_1024_stage_v71_fixed(
            active_map, ha, ta, aa, la, parts_dir=PARTS_DIR, bg_mode="pure_black"
        ).resize((cell - 28, cell - 28), Image.LANCZOS)
        board.paste(st.convert("RGB"), (ox, oy + 24))
        draw.rectangle([ox, oy + 24, ox + cell - 28, oy + 24 + cell - 28], outline=(176, 138, 72), width=2)
        draw.text((ox + 4, oy + 4), lbl, fill=(234, 224, 202), font=f_lbl)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    board.save(out_path, format="PNG", optimize=True)
    print(f"[CROSS-RIG STRESS TEST] Saved {out_path}")


def run_batch_from_manifest(manifest_json_path: str) -> None:
    with open(manifest_json_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    with open(SOCKETS_PATH, "r", encoding="utf-8") as f:
        sockets_doc = json.load(f)

    active_map: Dict[str, Any] = sockets_doc["active5LayerArchetypes"]
    session = new_session("isnet-general-use")

    for ent in manifest["heroes"]:
        aid = ent["archetypeId"]
        active_map[aid] = process_single_hero_stage_c(ent, session)

    sockets_doc["version"] = manifest.get("rigVersion", "ashfall-rig-v7.1-true-hero-first")
    with open(SOCKETS_PATH, "w", encoding="utf-8") as f:
        json.dump(sockets_doc, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"[SOCKETS UPDATED] {SOCKETS_PATH} ({len(active_map)} archetypes)")

    if manifest.get("auditBoardOut"):
        render_batch_audit_board(
            active_map,
            manifest["heroes"],
            manifest.get("auditTitle", "ASHFALL BATCH AUDIT ON #0A0C10"),
            manifest["auditBoardOut"],
        )

    if manifest.get("stressBoardOut") and manifest.get("stressPanels"):
        render_cross_rig_stresstest_board(
            active_map,
            [tuple(p) for p in manifest["stressPanels"]],
            manifest.get("stressTitle", "ASHFALL CROSS-RIG HÄRTETEST AUF #0A0C10"),
            manifest["stressBoardOut"],
        )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/process_hero_first_batch.py <batch_manifest.json>")
        sys.exit(1)
    run_batch_from_manifest(sys.argv[1])
