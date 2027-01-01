#!/usr/bin/env python3
"""
ASHFALL Modular 3x2 (5-Layer 3/4-Right) Sprite Kit Slicer, Gray-Studio De-Spiller,
Universal Dynamic Socket-to-Socket Calibrator (Rig v4.2) & Slim RGBA Compressor.

Slices 1536x1024 (3x2 square 512x512 cells) sprite sheets generated on flat #C8D0D8
into canonical 512x512 RGBA PNGs in `public/assets/parts/`:
  - `part_<race>_head_<arch>.png`       (Cell 0,0 -> Layer 4)
  - `part_<race>_torso_<arch>.png`      (Cell 1,0 -> Layer 3)
  - `part_<race>_arm_back_<arch>.png`   (Cell 2,0 -> Layer 1)
  - `part_<race>_arm_front_<arch>.png`  (Cell 0,1 -> Layer 5)
  - `part_<race>_lower_body_<arch>.png` (Cell 1,1 -> Layer 2)

Key Universal Rig v4.2 Capabilities:
- Heals accidental pinholes on white fur / marble / silver chrome while cleanly punching
  enclosed #C8D0D8 studio-gray & cool-slate floor-shadow loops inside comic-ink borders.
- Strips artificial dark-iron cylindrical mounting pegs & lateral dummy hip spheres
  while preserving natural beards, trunks, tentacles, feathers, and comic-ink outlines.
- Normalizes `3_torso` by its anatomical core spine (`neckCollarSocket` -> `waistPlug`),
  immune to tall wings, dorsal syringes, fins, or low-hanging capes.
- Normalizes `4_head` by flood-filled inscribed cranium ball + morphological core mass
  for consistent heroic Dark-Fantasy proportions (no Bobbleheads).
- Normalizes `1_arm_back` & `5_arm_front` by spherical shoulder-ball radius + blade-stripped
  limb reach (so long swords/rapiers never shrink the arm!) and updates
  `src/fusion/rigSockets34Config.json` for dynamic socket-to-socket docking.
"""

from __future__ import annotations

import glob
import json
import math
import os
from typing import Any, Dict, List, Optional, Set, Tuple

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/fe93d8df-8cf0-4c58-93fc-6117598b184a"
OUT_PARTS = "public/assets/parts"
OUT_CREATURES = "public/assets/creatures"
SOCKETS_JSON_PATH = "src/fusion/rigSockets34Config.json"
RAW_CACHE_DIR = os.path.join(ARTIFACT_DIR, "scratch", "raw_cutouts_512")
MANIFEST_CACHE_PATH = os.path.join(ARTIFACT_DIR, "scratch", "sliced_5layer_v4_cache.json")

CANONICAL_COLLAR_STAGE_X = 256.0
CANONICAL_COLLAR_STAGE_Y = 174.0
CANONICAL_SPINE_STAGE_H = 160.0
CANONICAL_CHEST_STAGE_W = 108.0
TARGET_STAGE_CRANIUM_METRIC = 55.5
TARGET_STAGE_ARM_BALL_R = 18.8
BASE_STAGE_WAIST_W = 90.0

LOCOMOTION_PARAMS: Dict[str, Tuple[float, float, bool]] = {
    "biped_34": (1.02, 1.16, False),
    "tracked_crawler_34": (1.34, 1.24, False),
    "quadruped_centaur_34": (1.35, 1.26, False),
    "serpentine_naga_34": (1.28, 1.22, False),
    "root_canopy_34": (1.32, 1.24, False),
    "arachnid_walker_34": (1.34, 1.26, False),
    "tentacle_mantle_34": (1.30, 1.24, False),
    "hover_rings_smoke_34": (1.14, 1.16, True),
}


def extract_clean_alpha_from_studio_gray(
    quad_rgb: np.ndarray, bg_color: np.ndarray, session
) -> np.ndarray:
    """Combines `rembg` (IS-Net) with exact #C8D0D8 studio-gray matting & edge de-spill."""
    h, w = quad_rgb.shape[:2]
    rgb_f = quad_rgb.astype(np.float32)

    diff = np.linalg.norm(rgb_f - bg_color[None, None, :], axis=2)
    isnet_rgba = np.array(
        remove(Image.fromarray(quad_rgb, mode="RGB"), session=session)
    )
    isnet_a = isnet_rgba[:, :, 3].astype(np.float32) / 255.0

    is_bg_seed = (diff < 38.0) & (isnet_a < 0.10)
    _, labels = cv2.connectedComponents(is_bg_seed.astype(np.uint8), connectivity=8)
    border_labels = set(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_labels.discard(0)
    exterior_bg = np.isin(labels, list(border_labels))

    lap = np.abs(
        cv2.Laplacian(cv2.cvtColor(quad_rgb, cv2.COLOR_RGB2GRAY), cv2.CV_32F)
    )
    flat_gray_hole = (diff < 11.0) & (lap < 4.5)

    fg_solid = (~exterior_bg) & (~flat_gray_hole) & (
        (isnet_a >= 0.12) | (diff >= 58.0)
    )

    num_fg, fg_labels, stats, _ = cv2.connectedComponentsWithStats(
        fg_solid.astype(np.uint8), connectivity=8
    )
    clean_fg = np.zeros_like(fg_solid)
    for i in range(1, num_fg):
        if stats[i, cv2.CC_STAT_AREA] >= 220:
            clean_fg |= fg_labels == i

    inv = (~clean_fg) & (~flat_gray_hole)
    num_bg, bg_labels, bg_stats, _ = cv2.connectedComponentsWithStats(
        inv.astype(np.uint8), connectivity=8
    )
    for i in range(1, num_bg):
        if bg_stats[i, cv2.CC_STAT_AREA] < 32:
            clean_fg |= bg_labels == i

    eroded = (
        cv2.erode(clean_fg.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
        > 0
    )
    dilated = (
        cv2.dilate(clean_fg.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
        > 0
    )
    rim = dilated & (~eroded)

    alpha = np.zeros((h, w), dtype=np.float32)
    alpha[eroded] = 1.0
    rim_alpha = np.clip((diff - 10.0) / 38.0, 0.0, 1.0)
    alpha[rim] = rim_alpha[rim]
    alpha[alpha < 0.05] = 0.0

    edge = (alpha > 0.0) & (alpha < 0.99)
    a_safe = np.maximum(alpha[edge], 0.14)[:, None]
    unmixed = (rgb_f[edge] - (1.0 - alpha[edge][:, None]) * bg_color[None, :]) / a_safe
    rgb_out = rgb_f.copy()
    rgb_out[edge] = np.clip(unmixed, 0.0, 255.0)

    outer_fringe = (alpha > 0.0) & (alpha < 0.68)
    dark_ink = np.array([16.0, 12.0, 10.0], dtype=np.float32)
    rgb_out[outer_fringe] = np.minimum(rgb_out[outer_fringe], dark_ink[None, :] * 1.5)

    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[:, :, :3] = np.clip(np.round(rgb_out), 0, 255).astype(np.uint8)
    out[:, :, 3] = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)
    out[out[:, :, 3] == 0, :3] = 0
    return out


def save_slim_rgba_png(rgba: np.ndarray, out_path: str) -> None:
    """Saves 512x512 RGBA as an optimized 8-bit paletted RGBA PNG (~22-42 KB)."""
    rgba_clean = rgba.copy()
    rgba_clean[rgba_clean[:, :, 3] < 6] = 0
    pil_im = Image.fromarray(rgba_clean, mode="RGBA")
    quant = pil_im.quantize(
        colors=256,
        method=Image.Quantize.FASTOCTREE,
        dither=Image.Dither.FLOYDSTEINBERG,
    )
    quant.save(out_path, format="PNG", optimize=True, compress_level=9)


def warp_rgba_to_512(
    src_rgba: np.ndarray, scale_x: float, scale_y: float, tx: float, ty: float
) -> np.ndarray:
    """High-quality premultiplied-alpha Cubic affine warp onto 512x512 RGBA."""
    src_f = src_rgba.astype(np.float32)
    a = src_f[:, :, 3:4] / 255.0
    premult = np.concatenate([src_f[:, :, :3] * a, src_f[:, :, 3:4]], axis=2)

    M = np.array([[scale_x, 0.0, tx], [0.0, scale_y, ty]], dtype=np.float32)
    warped = cv2.warpAffine(
        premult,
        M,
        (512, 512),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(0, 0, 0, 0),
    )

    wa = np.clip(warped[:, :, 3:4], 0.0, 255.0)
    wa_norm = np.maximum(wa / 255.0, 1e-4)
    rgb = np.clip(warped[:, :, :3] / wa_norm, 0.0, 255.0)

    out = np.zeros((512, 512, 4), dtype=np.uint8)
    mask = wa[:, :, 0] >= 4.0
    out[mask, :3] = np.round(rgb[mask]).astype(np.uint8)
    out[mask, 3] = np.round(wa[mask, 0]).astype(np.uint8)
    return out


def heal_pinholes_and_punch_ink_enclosed_bg(
    raw_rgba: np.ndarray, orig_rgb: np.ndarray, bg_med: np.ndarray
) -> np.ndarray:
    rgba = raw_rgba.copy()
    fg = (rgba[:, :, 3] >= 180).astype(np.uint8)
    inv = (1 - fg).astype(np.uint8)
    nl, labels, stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=8)
    border_ids = set(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_ids.discard(0)

    orig_f = orig_rgb.astype(np.float32)
    orig_luma = 0.299 * orig_f[:, :, 0] + 0.587 * orig_f[:, :, 1] + 0.114 * orig_f[:, :, 2]
    orig_diff = np.linalg.norm(orig_f - bg_med[None, None, :], axis=2)
    kernel3 = np.ones((3, 3), np.uint8)

    for cid in range(1, nl):
        if cid in border_ids:
            continue
        hole = labels == cid
        area = int(stats[cid, cv2.CC_STAT_AREA])
        dil = (cv2.dilate(hole.astype(np.uint8), kernel3, iterations=2) > 0) & (~hole) & (fg > 0)
        if dil.sum() == 0:
            continue
        med_border_luma = float(np.median(orig_luma[dil]))
        med_hole_diff = float(np.median(orig_diff[hole]))
        if med_border_luma >= 78.0 or med_hole_diff >= 16.5 or area < 65:
            rgba[hole, :3] = orig_rgb[hole]
            rgba[hole, 3] = 255

    r = rgba[:, :, 0].astype(np.float32)
    g = rgba[:, :, 1].astype(np.float32)
    b = rgba[:, :, 2].astype(np.float32)
    a = rgba[:, :, 3]
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    is_cool_slate = (orig_f[:, :, 2] >= orig_f[:, :, 0] + 2.0) & (chroma < 15.0)
    lap = np.abs(cv2.Laplacian(cv2.cvtColor(orig_rgb, cv2.COLOR_RGB2GRAY), cv2.CV_32F))
    cand_bg = (
        (a > 60)
        & (orig_diff < 56.0)
        & (orig_luma > 132.0)
        & (chroma < 14.5)
        & (lap < 4.8)
    )
    nl2, lab2, st2, _ = cv2.connectedComponentsWithStats(cand_bg.astype(np.uint8), connectivity=8)
    for cid in range(1, nl2):
        area = int(st2[cid, cv2.CC_STAT_AREA])
        if area < 95:
            continue
        isl = lab2 == cid
        ring = (cv2.dilate(isl.astype(np.uint8), kernel3, iterations=2) > 0) & (~isl) & (a > 120)
        if ring.sum() < 12:
            continue
        med_d = float(np.median(orig_diff[isl]))
        ink_ratio = float((orig_luma[ring] < 78.0).mean())
        cool_ratio = float(is_cool_slate[isl].mean())
        if (
            (med_d < 14.5 and ink_ratio >= 0.60)
            or (med_d < 55.0 and cool_ratio >= 0.75 and ink_ratio >= 0.72 and area >= 135)
        ):
            rgba[isl] = 0

    return rgba


def clean_disconnected_islands(
    rgba: np.ndarray, keep_near_px: int = 28, min_sub_area: int = 95
) -> np.ndarray:
    out = rgba.copy()
    mask = (out[:, :, 3] > 24).astype(np.uint8)
    nl, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if nl <= 1:
        return out
    areas = stats[1:, cv2.CC_STAT_AREA]
    main_id = 1 + int(np.argmax(areas))
    main_mask = (labels == main_id).astype(np.uint8)
    near_zone = (
        cv2.dilate(
            main_mask,
            cv2.getStructuringElement(
                cv2.MORPH_ELLIPSE, (keep_near_px * 2 + 1, keep_near_px * 2 + 1)
            ),
        )
        > 0
    )

    keep = main_mask > 0
    for cid in range(1, nl):
        if cid == main_id:
            continue
        area = int(stats[cid, cv2.CC_STAT_AREA])
        comp = labels == cid
        if area >= min_sub_area and np.any(comp & near_zone):
            keep |= comp
        elif area >= int(areas.max() * 0.14):
            keep |= comp

    out[~keep] = 0
    return out


def flood_filled_solid_mask(alpha_mask: np.ndarray) -> np.ndarray:
    h, w = alpha_mask.shape
    padded = np.zeros((h + 2, w + 2), dtype=np.uint8)
    padded[1:-1, 1:-1] = (alpha_mask > 0).astype(np.uint8) * 255
    inv = 255 - padded
    ff_mask = np.zeros((h + 4, w + 4), dtype=np.uint8)
    cv2.floodFill(inv, ff_mask, (0, 0), 128)
    solid = (inv != 128)[1:-1, 1:-1]
    return solid.astype(np.uint8)


def bevel_cut_edge_to_dark_ink(rgba: np.ndarray, erased_mask: np.ndarray) -> None:
    if not np.any(erased_mask):
        return
    k3 = np.ones((3, 3), np.uint8)
    seam = (cv2.dilate(erased_mask.astype(np.uint8), k3, iterations=2) > 0) & (
        rgba[:, :, 3] > 60
    )
    rgba[seam, 0] = (rgba[seam, 0].astype(np.float32) * 0.28).astype(np.uint8)
    rgba[seam, 1] = (rgba[seam, 1].astype(np.float32) * 0.25).astype(np.uint8)
    rgba[seam, 2] = (rgba[seam, 2].astype(np.float32) * 0.25).astype(np.uint8)


def contiguous_segment_containing_x(
    row_mask: np.ndarray, target_x: float
) -> Optional[Tuple[int, int]]:
    padded = np.concatenate([[0], row_mask.astype(np.uint8), [0]])
    starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
    ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
    if len(starts) == 0:
        return None
    for s, e in zip(starts, ends):
        if s - 6 <= target_x <= e + 6:
            return (int(s), int(e))
    best = min(zip(starts, ends), key=lambda se: abs(0.5 * (se[0] + se[1]) - target_x))
    return (int(best[0]), int(best[1]))


TARGET_GOLDILOCKS_CRANIUM = 69.5
ARTIST_NATURAL_HEAD_SCALE = 0.385
MAX_BARE_SKULL_BALL_STAGE = 68.5


def measure_true_collar_mount(torso_rgba: np.ndarray, waist_x: float) -> Tuple[Dict[str, float], bool]:
    fg = torso_rgba[:, :, 3] > 80
    ys, _ = np.where(fg)
    y_min_all, y_max_all = int(ys.min()), int(ys.max())

    r = torso_rgba[:, :, 0].astype(np.float32)
    g = torso_rgba[:, :, 1].astype(np.float32)
    b = torso_rgba[:, :, 2].astype(np.float32)
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))

    interior_fg = (
        cv2.erode(fg.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) > 0
    )

    k19 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    eroded = cv2.erode(fg.astype(np.uint8), k19)
    mid_y0 = int(y_min_all + 0.25 * (y_max_all - y_min_all))
    mid_y1 = int(y_min_all + 0.62 * (y_max_all - y_min_all))
    _, mxs = np.where(eroded[mid_y0:mid_y1, :] > 0)
    chest_cx = float(0.5 * (np.percentile(mxs, 15) + np.percentile(mxs, 85))) if len(mxs) > 40 else waist_x
    spine_cx = 0.55 * chest_cx + 0.45 * waist_x

    col_tops: List[int] = []
    for x in range(max(0, int(spine_cx - 16)), min(512, int(spine_cx + 17))):
        cys = np.where(fg[:, x])[0]
        if len(cys) > 0:
            col_tops.append(int(cys.min()))
    y_throat_top = float(np.percentile(col_tops, 85)) if col_tops else float(y_min_all)

    outer_mids: List[float] = []
    outer_ws: List[float] = []
    for dy in range(5, 22, 2):
        yy = min(511, int(round(y_throat_top + dy)))
        seg = contiguous_segment_containing_x(fg[yy], spine_cx)
        if seg:
            sw = seg[1] - seg[0] + 1
            if 52 <= sw <= 148:
                outer_mids.append(0.5 * (seg[0] + seg[1]))
                outer_ws.append(float(sw))

    outer_cx = float(np.median(outer_mids)) if outer_mids else None
    outer_w = float(np.median(outer_ws)) if outer_ws else None

    ref_cx = outer_cx if outer_cx is not None else spine_cx
    search_half_w = 58 if outer_w is None else int(min(66, 0.50 * outer_w))
    sx0 = max(0, int(round(ref_cx - search_half_w)))
    sx1 = min(512, int(round(ref_cx + search_half_w)) + 1)
    sy0 = max(0, int(round(y_throat_top - 6)))
    sy1 = min(512, int(round(y_throat_top + 86)))

    sub_int = interior_fg[sy0:sy1, sx0:sx1]
    sub_luma = luma[sy0:sy1, sx0:sx1]
    sub_chroma = chroma[sy0:sy1, sx0:sx1]

    seed_raw = sub_int & (sub_luma < 58.0) & (sub_chroma < 54.0)
    seed_clean = cv2.morphologyEx(
        seed_raw.astype(np.uint8),
        cv2.MORPH_OPEN,
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)),
    )
    nl_s, lab_s, st_s, _ = cv2.connectedComponentsWithStats(seed_clean, connectivity=8)
    best_seed = None
    best_sc = -1e9
    local_ref_x = ref_cx - sx0
    for cid in range(1, nl_s):
        area = int(st_s[cid, cv2.CC_STAT_AREA])
        cw = int(st_s[cid, cv2.CC_STAT_WIDTH])
        ch = int(st_s[cid, cv2.CC_STAT_HEIGHT])
        cx_l = float(st_s[cid, cv2.CC_STAT_LEFT]) + 0.5 * cw
        cy_l = float(st_s[cid, cv2.CC_STAT_TOP]) + 0.5 * ch
        if area >= 24 and cw >= 10 and ch >= 4:
            sc = min(area, 650) - 7.5 * abs(cx_l - local_ref_x) - 4.0 * abs(cy_l - 22.0)
            if sc > best_sc:
                best_sc = sc
                best_seed = lab_s == cid

    used_fallback = False
    if best_seed is not None:
        sys_s, _ = np.where(best_seed)
        seed_l_med = float(np.median(sub_luma[best_seed]))
        l_cap = min(96.0, max(68.0, seed_l_med + 56.0))
        y_cap = min(sub_int.shape[0], int(sys_s.max()) + 10)
        grow_allow = np.zeros_like(sub_int)
        grow_allow[:y_cap, :] = (
            sub_int[:y_cap, :] & (sub_luma[:y_cap, :] < l_cap) & (sub_chroma[:y_cap, :] < 44.0)
        )
        grow_clean = cv2.morphologyEx(
            grow_allow.astype(np.uint8),
            cv2.MORPH_OPEN,
            cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)),
        )
        nl_g, lab_g, st_g, _ = cv2.connectedComponentsWithStats(grow_clean, connectivity=8)
        comp = best_seed
        for cid in range(1, nl_g):
            c_g = lab_g == cid
            if np.any(c_g & best_seed):
                if st_g[cid, cv2.CC_STAT_HEIGHT] <= 78 and st_g[cid, cv2.CC_STAT_WIDTH] <= 104:
                    comp = c_g
                break

        bys, bxs = np.where(comp)
        hole_xl = float(sx0 + np.percentile(bxs, 2))
        hole_xr = float(sx0 + np.percentile(bxs, 98))
        hole_cx = 0.5 * (hole_xl + hole_xr)
        hole_w = max(38.0, hole_xr - hole_xl + 4.0)
        back_rim_y = float(sy0 + np.percentile(bys, 4))
        front_lip_y = float(sy0 + np.percentile(bys, 98)) + 2.5
        hole_cy = 0.5 * (back_rim_y + front_lip_y)
    else:
        used_fallback = True
        hole_cx = ref_cx
        hole_w = (0.68 * outer_w) if outer_w is not None else 60.0
        back_rim_y = y_throat_top + 5.0
        front_lip_y = y_throat_top + 24.0
        hole_cy = 0.5 * (back_rim_y + front_lip_y)

    outer_is_pure_collar = (
        outer_cx is not None
        and outer_w is not None
        and outer_w <= 116.0
        and len(outer_mids) >= 3
        and float(np.std(outer_mids)) <= 3.2
    )

    if not used_fallback and (not outer_is_pure_collar or hole_w >= 46.0):
        if outer_is_pure_collar and abs(hole_cx - outer_cx) <= 10.0:
            final_cx = 0.72 * hole_cx + 0.28 * outer_cx
            rim_w = outer_w
        else:
            final_cx = hole_cx
            rim_w = max(hole_w + 14.0, outer_w if (outer_is_pure_collar and outer_w) else hole_w + 16.0)
    elif outer_is_pure_collar:
        final_cx = outer_cx
        rim_w = outer_w
        hole_w = min(rim_w - 10.0, max(hole_w, 0.70 * rim_w))
    else:
        final_cx = hole_cx
        rim_w = hole_w + 16.0

    hole_w = min(hole_w, rim_w - 8.0)
    front_lip_y = max(front_lip_y, hole_cy + 8.0)
    return {
        "x": round(final_cx, 1),
        "y": round(hole_cy, 1),
        "backRimY": round(back_rim_y, 1),
        "frontLipY": round(front_lip_y, 1),
        "holeWidth": round(hole_w, 1),
        "rimWidth": round(rim_w, 1),
    }, used_fallback


def extrude_material_matched_neck_plug(
    rgba: np.ndarray,
    y_src: int,
    neck_xl: int,
    neck_xr: int,
    plug_depth: int = 34,
    only_fill_transparent: bool = False,
) -> float:
    w_src = neck_xr - neck_xl + 1
    if w_src < 14 or y_src < 4 or y_src >= 500:
        return float(max(76, w_src))

    rows_rgb = []
    for yy in range(max(0, y_src - 6), y_src + 1):
        seg_a = rgba[yy, neck_xl : neck_xr + 1, 3]
        if (seg_a > 120).mean() >= 0.65:
            row_c = rgba[yy, neck_xl : neck_xr + 1, :3].astype(np.float32)
            row_l = float(np.median(0.299 * row_c[:, 0] + 0.587 * row_c[:, 1] + 0.114 * row_c[:, 2]))
            if row_l >= 38.0:
                rows_rgb.append(row_c)
    if not rows_rgb:
        for yy in range(max(0, y_src - 3), y_src + 1):
            seg_a = rgba[yy, neck_xl : neck_xr + 1, 3]
            if (seg_a > 120).mean() >= 0.65:
                rows_rgb.append(rgba[yy, neck_xl : neck_xr + 1, :3].astype(np.float32))
    if not rows_rgb:
        return float(w_src)
    strip_rgb = np.median(np.stack(rows_rgb, axis=0), axis=0)

    ink_col = np.array([18.0, 14.0, 12.0], dtype=np.float32)
    strip_rgb[:2] = np.minimum(strip_rgb[:2], ink_col * 1.35)
    strip_rgb[-2:] = np.minimum(strip_rgb[-2:], ink_col * 1.35)

    cx = 0.5 * (neck_xl + neck_xr)
    target_base_w = min(142.0, max(float(w_src) * 1.22, 124.0))
    curve_lift = min(8.0, 0.35 * plug_depth)

    for dy in range(1, plug_depth + 1):
        yy = y_src + dy
        if yy >= 511:
            break
        v = dy / float(plug_depth)
        flare_w = float(w_src) + (target_base_w - float(w_src)) * (v ** 0.85)
        half_w = 0.5 * flare_w
        x0 = max(2, int(round(cx - half_w)))
        x1 = min(509, int(round(cx + half_w)))
        if x1 <= x0 + 4:
            continue

        xs_row = np.arange(x0, x1 + 1, dtype=np.float32)
        u_norm = (xs_row - cx) / max(1.0, half_w)
        max_dy_at_x = (plug_depth - curve_lift) + curve_lift * np.sqrt(
            np.maximum(0.0, 1.0 - u_norm * u_norm)
        )
        inside_curve = dy <= max_dy_at_x
        if not np.any(inside_curve):
            continue

        src_idx = np.clip(np.round((u_norm * 0.5 + 0.5) * (w_src - 1)).astype(np.int32), 0, w_src - 1)
        sampled = strip_rgb[src_idx].copy()

        shade = 0.97 - 0.30 * (v ** 1.15)
        sampled[:, 0] *= shade
        sampled[:, 1] *= shade * 0.98
        sampled[:, 2] *= shade * 0.95

        bottom_ink = inside_curve & (dy >= max_dy_at_x - 2.0)
        sampled[bottom_ink] = np.minimum(sampled[bottom_ink], ink_col * 1.25)

        for idx_i, xx in enumerate(range(x0, x1 + 1)):
            if not inside_curve[idx_i]:
                continue
            if only_fill_transparent and rgba[yy, xx, 3] > 140:
                continue
            rgba[yy, xx, :3] = np.clip(np.round(sampled[idx_i]), 0, 255).astype(np.uint8)
            rgba[yy, xx, 3] = 255

    return target_base_w


def process_head_layer(
    raw_rgba: np.ndarray,
    orig_rgb: np.ndarray,
    bg_med: np.ndarray,
    arch_id: str,
    head_mode: str,
) -> Tuple[np.ndarray, Dict[str, Any]]:
    rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
    rgba = clean_disconnected_islands(rgba, keep_near_px=34, min_sub_area=80)

    fg = rgba[:, :, 3] > 80
    ys, xs = np.where(fg)
    if len(ys) == 0:
        return rgba, {
            "neckPlugX": 256.0,
            "neckPlugY": 388.0,
            "neckBaseWidth": 110.0,
            "stageScale": 0.365,
            "isFloating": False,
            "drapingFront": False,
        }

    y_min, y_max = int(ys.min()), int(ys.max())
    span_h = max(1, y_max - y_min)
    is_floating = arch_id == "ophanimseraph"

    r = rgba[:, :, 0].astype(np.float32)
    g = rgba[:, :, 1].astype(np.float32)
    b = rgba[:, :, 2].astype(np.float32)
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    erased = np.zeros(fg.shape, dtype=bool)
    mid_x_all = float(np.median(xs))
    neck_pivot_x = float(0.5 * (np.percentile(xs, 15) + np.percentile(xs, 85)))
    neck_pivot_y = float(y_max - 14)
    neck_base_w = 112.0
    skull_bottom_y = y_max
    has_draping_features = head_mode == "draping_front"

    seg_rows: Dict[int, Tuple[int, int, int, float, float]] = {}
    for y in range(int(y_min + 0.34 * span_h), y_max + 1):
        seg = contiguous_segment_containing_x(fg[y], mid_x_all)
        if not seg:
            continue
        s0, s1 = seg
        rw = s1 - s0 + 1
        if rw < 6:
            continue
        rc = float(np.median(chroma[y, s0 : s1 + 1]))
        rl = float(np.median(luma[y, s0 : s1 + 1]))
        seg_rows[y] = (s0, s1, rw, rc, rl)

    bot_sample_ys = [y for y in range(max(y_min, y_max - 17), max(y_min, y_max - 3)) if y in seg_rows]
    found_contiguous_peg = False
    if head_mode != "draping_front" and len(bot_sample_ys) >= 5:
        bot_ws = [seg_rows[y][2] for y in bot_sample_ys]
        w_peg = float(np.median(bot_ws))
        c_peg = float(np.median([seg_rows[y][3] for y in bot_sample_ys]))
        l_peg = float(np.median([seg_rows[y][4] for y in bot_sample_ys]))
        cx_peg = float(np.median([0.5 * (seg_rows[y][0] + seg_rows[y][1]) for y in bot_sample_ys]))
        w_spread = float(np.percentile(bot_ws, 90) - np.percentile(bot_ws, 10))

        if 20.0 <= w_peg <= 88.0 and c_peg < 41.0 and l_peg < 145.0 and w_spread <= 22.0:
            y_junction = y_max - 10
            for y in range(y_max - 6, int(y_min + 0.36 * span_h), -1):
                seg_p = contiguous_segment_containing_x(fg[y], cx_peg)
                if not seg_p:
                    break
                x0, x1 = seg_p
                rw = x1 - x0 + 1
                rc = float(np.median(chroma[y, x0 : x1 + 1]))
                rl = float(np.median(luma[y, x0 : x1 + 1]))
                rcx = 0.5 * (x0 + x1)
                if (
                    rw > max(w_peg * 1.22 + 6.0, w_peg + 13.0)
                    or rc > 42.0
                    or rl > 152.0
                    or abs(rcx - cx_peg) > 18.0
                ):
                    y_junction = y
                    break
                y_junction = y

            if y_max - y_junction >= 9:
                found_contiguous_peg = True
                skull_bottom_y = y_junction

                side_pixels_preserved = 0
                for y in range(y_junction + 1, y_max + 1):
                    seg_p = contiguous_segment_containing_x(fg[y], cx_peg)
                    if seg_p:
                        p0, p1 = seg_p
                        if (p1 - p0 + 1) <= w_peg * 1.35 + 10:
                            erased[y, max(0, p0 - 2) : min(512, p1 + 3)] |= fg[
                                y, max(0, p0 - 2) : min(512, p1 + 3)
                            ]
                        else:
                            c0 = max(0, int(round(cx_peg - 0.56 * w_peg)))
                            c1 = min(512, int(round(cx_peg + 0.56 * w_peg)) + 1)
                            erased[y, c0:c1] |= fg[y, c0:c1]
                    rem_row = fg[y] & (~erased[y])
                    side_pixels_preserved += int(rem_row.sum())

                if side_pixels_preserved >= 80:
                    has_draping_features = True

                rgba[erased] = 0
                bevel_cut_edge_to_dark_ink(rgba, erased)

                y_src = max(y_min + 12, y_junction - 2)
                real_seg = contiguous_segment_containing_x(rgba[y_src, :, 3] > 100, cx_peg)
                y_upper = max(y_min + 12, y_junction - 9)
                upper_seg = contiguous_segment_containing_x(rgba[y_upper, :, 3] > 100, cx_peg)

                if real_seg:
                    n_xl, n_xr = real_seg
                    real_w = float(n_xr - n_xl + 1)
                    real_mid = 0.5 * (n_xl + n_xr)
                else:
                    real_w = w_peg * 1.45
                    real_mid = cx_peg
                    n_xl = int(round(real_mid - 0.5 * real_w))
                    n_xr = int(round(real_mid + 0.5 * real_w))

                if upper_seg and (upper_seg[1] - upper_seg[0] + 1) <= 136:
                    upper_mid = 0.5 * (upper_seg[0] + upper_seg[1])
                    neck_pivot_x = 0.55 * real_mid + 0.45 * upper_mid
                else:
                    neck_pivot_x = real_mid

                if is_floating:
                    neck_pivot_y = float(y_junction)
                    neck_base_w = round(real_w, 1)
                elif arch_id == "glockenwaechter":
                    neck_pivot_y = float(y_junction - 5)
                    neck_base_w = round(real_w, 1)
                else:
                    if real_w > 128.0:
                        target_nw = min(real_w, max(88.0, w_peg * 1.58))
                        ex_xl = int(round(neck_pivot_x - 0.5 * target_nw))
                        ex_xr = int(round(neck_pivot_x + 0.5 * target_nw))
                    elif real_w < 72.0:
                        target_nw = min(84.0, max(real_w * 1.18, w_peg * 1.36))
                        ex_xl = max(2, int(round(neck_pivot_x - 0.5 * target_nw)))
                        ex_xr = min(509, int(round(neck_pivot_x + 0.5 * target_nw)))
                    else:
                        ex_xl, ex_xr = n_xl, n_xr

                    plug_d = 17 if has_draping_features else 34
                    plug_base_w = extrude_material_matched_neck_plug(
                        rgba,
                        y_src,
                        ex_xl,
                        ex_xr,
                        plug_depth=plug_d,
                        only_fill_transparent=has_draping_features,
                    )
                    neck_base_w = round(plug_base_w, 1)

                    if upper_seg and (upper_seg[1] - upper_seg[0] + 1) < w_peg * 1.70:
                        neck_pivot_y = float(y_junction - 5)
                    else:
                        neck_pivot_y = float(y_junction + 1)

    if not found_contiguous_peg:
        has_draping_features = True
        y_search_top = int(y_min + 0.46 * span_h)
        peg_runs: List[Tuple[int, int, int]] = []
        for y in range(y_search_top, y_max + 1):
            row_fg = fg[y]
            if not np.any(row_fg):
                continue
            is_gray_cyl = row_fg & (chroma[y] < 29.0) & (luma[y] < 142.0)
            padded = np.concatenate([[0], is_gray_cyl.astype(np.uint8), [0]])
            starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
            ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
            for s, e in zip(starts, ends):
                rw = e - s + 1
                if 18 <= rw <= 78:
                    peg_runs.append((y, int(s), int(e)))

        if len(peg_runs) >= 10:
            cxs = np.array([0.5 * (s + e) for (_, s, e) in peg_runs])
            med_cx = float(np.median(cxs))
            col_runs = [(y, s, e) for (y, s, e) in peg_runs if abs(0.5 * (s + e) - med_cx) <= 26.0]
            if len(col_runs) >= 8:
                ys_col = [r0[0] for r0 in col_runs]
                y_peg_top = int(min(ys_col))
                y_peg_bot = int(max(ys_col))
                x0_med = int(np.percentile([r0[1] for r0 in col_runs], 10)) - 4
                x1_med = int(np.percentile([r0[2] for r0 in col_runs], 90)) + 4

                for y in range(y_peg_top, min(512, y_peg_bot + 5)):
                    sl = slice(max(0, x0_med), min(512, x1_med + 1))
                    kill = fg[y, sl] & (chroma[y, sl] < 32.0) & (luma[y, sl] < 148.0)
                    kill_dil = (
                        cv2.dilate(kill[None, :].astype(np.uint8), np.ones((1, 7), np.uint8)).ravel()
                        > 0
                    )
                    erased[y, sl] |= kill_dil & fg[y, sl] & (chroma[y, sl] < 35.0)
                rgba[erased] = 0
                bevel_cut_edge_to_dark_ink(rgba, erased)

                y_src = max(y_min + 20, y_peg_top - 2)
                seg_above = contiguous_segment_containing_x(
                    rgba[y_src, :, 3] > 100, 0.5 * (x0_med + x1_med)
                )
                if seg_above:
                    ex_xl = max(seg_above[0], x0_med - 10)
                    ex_xr = min(seg_above[1], x1_med + 26)
                    if ex_xr - ex_xl >= 26:
                        extrude_material_matched_neck_plug(
                            rgba, y_src, ex_xl, ex_xr, plug_depth=28, only_fill_transparent=True
                        )
                    skull_seg = contiguous_segment_containing_x(
                        rgba[max(y_min + 15, y_peg_top - 24), :, 3] > 100, 0.5 * (x0_med + x1_med)
                    )
                    if skull_seg:
                        skull_mid = 0.5 * (skull_seg[0] + skull_seg[1])
                        peg_mid = 0.5 * (x0_med + x1_med)
                        neck_pivot_x = 0.52 * peg_mid + 0.48 * skull_mid
                    else:
                        neck_pivot_x = 0.5 * (x0_med + x1_med) + 6.0
                else:
                    neck_pivot_x = 0.5 * (x0_med + x1_med) + 6.0

                neck_pivot_y = float(y_peg_top + 2)
                neck_base_w = 122.0
                skull_bottom_y = y_peg_top + 2

    fg_clean = (rgba[:, :, 3] > 80).astype(np.uint8)
    skull_region = fg_clean.copy()
    skull_region[min(511, int(skull_bottom_y + 2)) :, :] = 0

    solid_skull = flood_filled_solid_mask(skull_region)
    dist_map = cv2.distanceTransform(solid_skull, cv2.DIST_L2, 5)
    d_ball = 2.0 * float(dist_map.max())

    k23 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))
    opened = cv2.morphologyEx(solid_skull, cv2.MORPH_OPEN, k23)
    oys, oxs = np.where(opened > 0)
    if len(oxs) < 50:
        oys, oxs = np.where(solid_skull > 0)

    if len(oxs) > 20:
        core_w = float(np.percentile(oxs, 96) - np.percentile(oxs, 4))
        core_h = float(np.percentile(oys, 96) - np.percentile(oys, 4))
    else:
        core_w, core_h = max(90.0, d_ball), max(90.0, d_ball)

    cranium_metric = 0.54 * d_ball + 0.30 * core_w + 0.16 * core_h
    s_cranium = TARGET_GOLDILOCKS_CRANIUM / max(105.0, cranium_metric)
    stage_scale = 0.62 * s_cranium + 0.38 * ARTIST_NATURAL_HEAD_SCALE

    sys_sk, sxs_sk = np.where(skull_region > 0)
    cys, cxs = np.where(fg_clean > 0)
    if len(sxs_sk) > 20:
        full_w = float(sxs_sk.max() - sxs_sk.min() + 1)
        above_neck_h = float(max(50.0, neck_pivot_y - float(sys_sk.min())))

        ornament_ratio = full_w / max(60.0, d_ball)
        if ornament_ratio < 1.38 and arch_id not in ("sporenpilz", "wuestenkaktus", "glockenwaechter"):
            stage_scale = min(stage_scale, MAX_BARE_SKULL_BALL_STAGE / max(80.0, d_ball))

        stage_scale = min(stage_scale, 168.0 / full_w, 160.0 / above_neck_h)

        if full_w * 0.348 <= 176.0 and above_neck_h * 0.348 <= 168.0:
            stage_scale = max(stage_scale, 0.348)

    stage_scale = float(np.clip(stage_scale, 0.325, 0.425))

    if len(cxs) > 0:
        pad_scale = min(
            1.0,
            458.0 / max(100.0, float(max(cxs.max() - cxs.min() + 1, cys.max() - cys.min() + 1))),
        )
    else:
        pad_scale = 1.0
    tx = 256.0 - neck_pivot_x * pad_scale
    ty = 384.0 - neck_pivot_y * pad_scale
    if len(cxs) > 0:
        if cys.min() * pad_scale + ty < 10:
            ty = 10.0 - cys.min() * pad_scale
        if cys.max() * pad_scale + ty > 502:
            ty = 502.0 - cys.max() * pad_scale
        if cxs.min() * pad_scale + tx < 10:
            tx = 10.0 - cxs.min() * pad_scale
        if cxs.max() * pad_scale + tx > 502:
            tx = 502.0 - cxs.max() * pad_scale

    warped = warp_rgba_to_512(rgba, pad_scale, pad_scale, tx, ty)
    final_pivot_x = round(neck_pivot_x * pad_scale + tx, 1)
    final_pivot_y = round(neck_pivot_y * pad_scale + ty, 1)
    final_neck_w = round(neck_base_w * pad_scale, 1)
    final_stage_scale = round(stage_scale / pad_scale, 4)

    h_dw = round(512.0 * final_stage_scale)
    seat_off = 5.0 if is_floating else 8.5

    return warped, {
        "neckPlugX": final_pivot_x,
        "neckPlugY": final_pivot_y,
        "neckBaseWidth": final_neck_w,
        "stageScale": final_stage_scale,
        "stageBox": {
            "dx": round(CANONICAL_COLLAR_STAGE_X - final_pivot_x * final_stage_scale),
            "dy": round((CANONICAL_COLLAR_STAGE_Y + seat_off) - final_pivot_y * final_stage_scale),
            "dw": h_dw,
            "dh": h_dw,
        },
        "isFloating": is_floating,
        "drapingFront": has_draping_features,
    }


def process_torso_layer(
    raw_rgba: np.ndarray, orig_rgb: np.ndarray, bg_med: np.ndarray
) -> Tuple[np.ndarray, Dict[str, Any]]:
    rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
    rgba = clean_disconnected_islands(rgba, keep_near_px=24, min_sub_area=120)

    fg = rgba[:, :, 3] > 80
    ys, xs = np.where(fg)
    if len(ys) == 0:
        return rgba, {}

    y_min_all, y_max_all = int(ys.min()), int(ys.max())
    r = rgba[:, :, 0].astype(np.float32)
    g = rgba[:, :, 1].astype(np.float32)
    b = rgba[:, :, 2].astype(np.float32)
    chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    mid_y0 = int(y_min_all + 0.25 * (y_max_all - y_min_all))
    mid_y1 = int(y_min_all + 0.65 * (y_max_all - y_min_all))
    k19 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    eroded_mid = cv2.erode(fg.astype(np.uint8), k19)
    _, mxs = np.where(eroded_mid[mid_y0:mid_y1, :] > 0)
    if len(mxs) > 40:
        core_cx = float(0.5 * (np.percentile(mxs, 15) + np.percentile(mxs, 85)))
    else:
        core_cx = float(0.5 * (np.percentile(xs, 20) + np.percentile(xs, 80)))

    throat_top_ys: List[int] = []
    for x in range(max(0, int(core_cx - 32)), min(512, int(core_cx + 33))):
        col_ys = np.where(fg[:, x])[0]
        if len(col_ys) > 0:
            throat_top_ys.append(int(col_ys.min()))
    y_throat_rim = float(np.percentile(throat_top_ys, 65)) if throat_top_ys else float(y_min_all)

    c_y0 = max(0, int(y_throat_rim - 8))
    c_y1 = min(512, int(y_throat_rim + 66))
    c_x0 = max(0, int(core_cx - 62))
    c_x1 = min(512, int(core_cx + 63))
    dark_collar = np.zeros_like(fg, dtype=np.uint8)
    dark_collar[c_y0:c_y1, c_x0:c_x1] = (
        fg[c_y0:c_y1, c_x0:c_x1]
        & (luma[c_y0:c_y1, c_x0:c_x1] < 64.0)
        & (chroma[c_y0:c_y1, c_x0:c_x1] < 45.0)
    ).astype(np.uint8)
    dark_collar = cv2.morphologyEx(
        dark_collar, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    )

    nl_c, _lab_c, st_c, cent_c = cv2.connectedComponentsWithStats(dark_collar, connectivity=8)
    best_collar = None
    best_score = -1e9
    for cid in range(1, nl_c):
        area = int(st_c[cid, cv2.CC_STAT_AREA])
        cw = int(st_c[cid, cv2.CC_STAT_WIDTH])
        ch = int(st_c[cid, cv2.CC_STAT_HEIGHT])
        ccx, ccy = float(cent_c[cid, 0]), float(cent_c[cid, 1])
        if 70 <= area <= 4200 and 22 <= cw <= 122 and 7 <= ch <= 56:
            score = area - 8.0 * abs(ccx - core_cx) - 4.0 * abs(ccy - (y_throat_rim + 18.0))
            if score > best_score:
                best_score = score
                best_collar = (ccx, ccy, float(cw))

    if best_collar is not None:
        collar_x, collar_y, collar_hole_w = best_collar
    else:
        collar_x = core_cx
        collar_y = y_throat_rim + 16.0
        collar_hole_w = 64.0

    w_x0 = max(0, int(collar_x - 48))
    w_x1 = min(512, int(collar_x + 49))
    central_ys, _ = np.where(fg[:, w_x0:w_x1])
    waist_raw_bot = int(central_ys.max()) if len(central_ys) > 0 else y_max_all

    erased_waist = np.zeros_like(fg, dtype=bool)
    bot_widths: List[Tuple[int, int, int, float]] = []
    for y in range(max(int(collar_y + 120), waist_raw_bot - 52), waist_raw_bot + 1):
        seg = contiguous_segment_containing_x(fg[y], collar_x)
        if seg:
            s0, e0 = seg
            med_c = float(np.median(chroma[y, s0 : e0 + 1]))
            bot_widths.append((y, s0, e0, med_c))

    if len(bot_widths) >= 12:
        last_ws = [e0 - s0 + 1 for (_, s0, e0, _) in bot_widths[-8:]]
        last_cs = [mc for (_, _, _, mc) in bot_widths[-8:]]
        w_tip_med = float(np.median(last_ws))
        if w_tip_med <= 58.0 and float(np.median(last_cs)) < 26.0:
            for y, s0, e0, mc in reversed(bot_widths[:-5]):
                rw = e0 - s0 + 1
                if rw > w_tip_med * 1.32 + 10.0 or mc > 30.0:
                    if 12 <= (waist_raw_bot - y) <= 46:
                        for yy in range(y + 4, waist_raw_bot + 1):
                            seg2 = contiguous_segment_containing_x(fg[yy], collar_x)
                            if seg2 and (seg2[1] - seg2[0] + 1) <= 68:
                                erased_waist[yy, seg2[0] : seg2[1] + 1] = True
                    break

    if np.any(erased_waist):
        rgba[erased_waist] = 0
        bevel_cut_edge_to_dark_ink(rgba, erased_waist)
        fg = rgba[:, :, 3] > 80
        central_ys, _ = np.where(fg[:, w_x0:w_x1])
        waist_raw_bot = int(central_ys.max()) if len(central_ys) > 0 else y_max_all

    waist_tip_y = float(waist_raw_bot)
    spine_h = max(140.0, waist_tip_y - collar_y)

    y_belt = int(round(waist_tip_y - 0.22 * spine_h))
    belt_seg = contiguous_segment_containing_x(fg[min(511, max(0, y_belt))], collar_x)
    if belt_seg:
        belt_xl, belt_xr = float(belt_seg[0]), float(belt_seg[1])
    else:
        belt_xl, belt_xr = collar_x - 68.0, collar_x + 68.0
    waist_x = 0.5 * (belt_xl + belt_xr)
    waist_w = max(84.0, min(225.0, belt_xr - belt_xl + 1.0))

    erased_balls = np.zeros_like(fg, dtype=bool)
    tip_half_w = max(24.0, 0.22 * waist_w)
    for y in range(y_belt + 2, int(waist_tip_y) + 1):
        t = (y - y_belt) / max(1.0, waist_tip_y - y_belt)
        allow_xl = waist_x - ((waist_x - belt_xl) * (1.0 - 0.72 * (t ** 0.85)) + 3.0)
        allow_xr = waist_x + ((belt_xr - waist_x) * (1.0 - 0.72 * (t ** 0.85)) + 3.0)
        allow_xl = min(allow_xl, waist_x - tip_half_w)
        allow_xr = max(allow_xr, waist_x + tip_half_w)
        seg = contiguous_segment_containing_x(fg[y], waist_x)
        if not seg:
            continue
        for x in range(seg[0], seg[1] + 1):
            if x < allow_xl or x > allow_xr:
                if chroma[y, x] < 27.0 and luma[y, x] < 134.0:
                    erased_balls[y, x] = True

    if int(erased_balls.sum()) >= 28:
        erased_balls = (
            cv2.dilate(erased_balls.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
            > 0
        )
        for y in range(y_belt + 2, int(waist_tip_y) + 1):
            t = (y - y_belt) / max(1.0, waist_tip_y - y_belt)
            axl = min(waist_x - tip_half_w, waist_x - ((waist_x - belt_xl) * (1.0 - 0.70 * (t ** 0.85))))
            axr = max(waist_x + tip_half_w, waist_x + ((belt_xr - waist_x) * (1.0 - 0.70 * (t ** 0.85))))
            erased_balls[y, int(axl) : int(axr) + 1] = False
        rgba[erased_balls] = 0
        bevel_cut_edge_to_dark_ink(rgba, erased_balls)
        rgba = clean_disconnected_islands(rgba, keep_near_px=12, min_sub_area=120)
        fg = rgba[:, :, 3] > 80

    y_sh_band = int(round(collar_y + 0.27 * spine_h))
    chest_seg = contiguous_segment_containing_x(eroded_mid[min(511, max(0, y_sh_band))], collar_x)
    if chest_seg:
        chest_left_core = float(chest_seg[0]) - 9.5
        chest_right_core = float(chest_seg[1]) + 9.5
        raw_chest_w = chest_right_core - chest_left_core + 1.0
    else:
        raw_chest_w = max(148.0, waist_w * 1.34)
        chest_left_core = collar_x - 0.52 * raw_chest_w
    chest_core_w = float(np.clip(min(raw_chest_w, waist_w * 1.54), 138.0, 232.0))
    chest_left_core = max(chest_left_core, collar_x - 0.56 * chest_core_w)

    expected_sh_x = max(chest_left_core + 14.0, collar_x - 0.50 * chest_core_w)
    expected_sh_y = collar_y + 0.27 * spine_h

    s_x0 = max(0, int(collar_x - 0.62 * chest_core_w))
    s_x1 = max(s_x0 + 12, int(collar_x - 0.32 * chest_core_w))
    s_y0 = max(0, int(collar_y + 0.08 * spine_h))
    s_y1 = min(512, int(collar_y + 0.43 * spine_h))
    dark_sh = np.zeros_like(fg, dtype=np.uint8)
    dark_sh[s_y0:s_y1, s_x0:s_x1] = (
        fg[s_y0:s_y1, s_x0:s_x1]
        & (luma[s_y0:s_y1, s_x0:s_x1] < 64.0)
        & (chroma[s_y0:s_y1, s_x0:s_x1] < 28.0)
    ).astype(np.uint8)
    dark_sh = cv2.morphologyEx(
        dark_sh, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    )

    nl_s, _lab_s, st_s, cent_s = cv2.connectedComponentsWithStats(dark_sh, connectivity=8)
    best_sh = None
    best_sh_score = -1e9
    for cid in range(1, nl_s):
        area = int(st_s[cid, cv2.CC_STAT_AREA])
        sw = int(st_s[cid, cv2.CC_STAT_WIDTH])
        sh = int(st_s[cid, cv2.CC_STAT_HEIGHT])
        scx, scy = float(cent_s[cid, 0]), float(cent_s[cid, 1])
        if 45 <= area <= 2600 and 7 <= sw <= 54 and 14 <= sh <= 96 and sh >= 0.90 * sw:
            dist_pen = 6.0 * abs(scx - expected_sh_x) + 4.0 * abs(scy - expected_sh_y)
            score = min(area, 700) - dist_pen - 2.0 * scx
            if score > best_sh_score:
                best_sh_score = score
                best_sh = (scx - 4.0, scy, 0.5 * float(max(sw + 12, sh)))

    if best_sh is not None:
        front_sh_x, front_sh_y, front_sh_r = best_sh
    else:
        front_sh_x = expected_sh_x - 3.0
        front_sh_y = expected_sh_y
        front_sh_r = 34.0

    front_sh_x = float(
        np.clip(front_sh_x, collar_x - 0.58 * chest_core_w, collar_x - 0.44 * chest_core_w)
    )

    full_chest_seg = contiguous_segment_containing_x(
        fg[min(511, max(0, int(front_sh_y)))], collar_x
    )
    if full_chest_seg:
        right_reach = min(float(full_chest_seg[1]) - collar_x, 0.52 * chest_core_w)
    else:
        right_reach = 0.45 * chest_core_w
    back_sh_x = collar_x + max(36.0, right_reach - 16.0)
    back_sh_y = front_sh_y - 8.0
    waist_seat_y = waist_tip_y - 0.185 * spine_h

    fys, fxs = np.where(fg)
    full_w = float(fxs.max() - fxs.min() + 1)
    full_h = float(fys.max() - fys.min() + 1)
    pad_s = min(1.0, 476.0 / max(120.0, full_w), 476.0 / max(120.0, full_h))
    mid_all_x = 0.5 * float(fxs.min() + fxs.max())
    mid_all_y = 0.5 * float(fys.min() + fys.max())
    tx = 256.0 - mid_all_x * pad_s
    ty = 256.0 - mid_all_y * pad_s

    warped = warp_rgba_to_512(rgba, pad_s, pad_s, tx, ty)

    def tr_pt(px: float, py: float) -> Tuple[float, float]:
        return (round(px * pad_s + tx, 1), round(py * pad_s + ty, 1))

    w_collar_x, w_collar_y = tr_pt(collar_x, collar_y)
    w_front_x, w_front_y = tr_pt(front_sh_x, front_sh_y)
    w_back_x, w_back_y = tr_pt(back_sh_x, back_sh_y)
    w_waist_x, w_waist_seat_y = tr_pt(waist_x, waist_seat_y)
    _, w_waist_tip_y = tr_pt(waist_x, waist_tip_y)
    w_spine_h = max(90.0, w_waist_tip_y - w_collar_y)
    w_chest_w = chest_core_w * pad_s
    w_waist_w = round(waist_w * pad_s, 1)

    s_spine = CANONICAL_SPINE_STAGE_H / w_spine_h
    s_chest = CANONICAL_CHEST_STAGE_W / max(80.0, w_chest_w)
    torso_stage_scale = float(np.clip(0.74 * s_spine + 0.26 * s_chest, 0.38, 0.76))

    dw = round(512.0 * torso_stage_scale)
    dx = round(CANONICAL_COLLAR_STAGE_X - w_collar_x * torso_stage_scale)
    dy = round(CANONICAL_COLLAR_STAGE_Y - w_collar_y * torso_stage_scale)

    return warped, {
        "stageScale": round(torso_stage_scale, 4),
        "stageBox": {"dx": dx, "dy": dy, "dw": dw, "dh": dw},
        "neckCollarSocket": {
            "x": w_collar_x,
            "y": w_collar_y,
            "width": round(collar_hole_w * pad_s, 1),
        },
        "headMountSocket": measure_true_collar_mount(warped, w_waist_x)[0],
        "frontShoulderSocket": {
            "x": w_front_x,
            "y": w_front_y,
            "radius": round(front_sh_r * pad_s, 1),
        },
        "backShoulderSocket": {"x": w_back_x, "y": w_back_y},
        "waistPlug": {
            "x": w_waist_x,
            "seatY": w_waist_seat_y,
            "tipY": w_waist_tip_y,
            "width": w_waist_w,
        },
    }


def process_arm_pair(
    raw_back: np.ndarray,
    orig_back: np.ndarray,
    raw_front: np.ndarray,
    orig_front: np.ndarray,
    bg_med: np.ndarray,
) -> Tuple[np.ndarray, Dict[str, Any], np.ndarray, Dict[str, Any]]:
    results = []
    ball_radii = []
    limb_spans = []

    for layer, raw_rgba, orig_rgb in [
        ("arm_back", raw_back, orig_back),
        ("arm_front", raw_front, orig_front),
    ]:
        rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
        rgba = clean_disconnected_islands(rgba, keep_near_px=24, min_sub_area=95)

        fg = (rgba[:, :, 3] > 80).astype(np.uint8)
        ys, xs = np.where(fg > 0)
        if len(ys) == 0:
            results.append((rgba, 200.0, 144.0, 38.0, 260.0))
            ball_radii.append(38.0)
            limb_spans.append(260.0)
            continue

        y_min, y_max = int(ys.min()), int(ys.max())
        solid = flood_filled_solid_mask(fg)
        dist = cv2.distanceTransform(solid, cv2.DIST_L2, 5)

        y_sh_limit = min(512, y_min + max(95, int(0.44 * (y_max - y_min))))
        upper_dist = np.zeros_like(dist)
        upper_dist[y_min:y_sh_limit, :] = dist[y_min:y_sh_limit, :]
        by_idx, bx_idx = np.unravel_index(int(np.argmax(upper_dist)), upper_dist.shape)
        ball_cx, ball_cy = float(bx_idx), float(by_idx)
        r_ball = float(max(24.0, upper_dist[by_idx, bx_idx]))

        r = rgba[:, :, 0].astype(np.float32)
        g = rgba[:, :, 1].astype(np.float32)
        b = rgba[:, :, 2].astype(np.float32)
        chroma = np.maximum(np.maximum(np.abs(r - g), np.abs(g - b)), np.abs(r - b))
        luma = 0.299 * r + 0.587 * g + 0.114 * b

        yy, xx = np.ogrid[:512, :512]
        rad_sq = (xx - ball_cx) ** 2 + (yy - ball_cy) ** 2
        erased_peg = np.zeros(fg.shape, dtype=bool)
        if layer == "arm_back":
            cand = (
                (fg > 0)
                & (xx < ball_cx - 0.55 * r_ball)
                & (yy < ball_cy + 0.95 * r_ball)
                & (rad_sq > (0.98 * r_ball) ** 2)
                & ((dist < 0.68 * r_ball) | ((chroma < 28.0) & (luma < 148.0)))
                & (chroma < 34.0)
            )
            erased_peg |= cand
        else:
            cand = (
                (fg > 0)
                & (xx > ball_cx + 0.55 * r_ball)
                & (yy < ball_cy + 0.88 * r_ball)
                & (rad_sq > (1.02 * r_ball) ** 2)
                & (dist < 0.62 * r_ball)
                & (chroma < 32.0)
                & (luma < 152.0)
            )
            erased_peg |= cand

        if int(erased_peg.sum()) >= 20:
            rgba[erased_peg] = 0
            bevel_cut_edge_to_dark_ink(rgba, erased_peg)
            rgba = clean_disconnected_islands(rgba, keep_near_px=10, min_sub_area=110)
            fg = (rgba[:, :, 3] > 80).astype(np.uint8)
            solid = flood_filled_solid_mask(fg)
            dist = cv2.distanceTransform(solid, cv2.DIST_L2, 5)

        thick_ys, thick_xs = np.where(dist >= min(12.5, 0.36 * r_ball))
        if len(thick_ys) > 30:
            limb_h = float(np.percentile(thick_ys, 98) - ball_cy) + 14.0
            limb_dx = float(np.percentile(np.abs(thick_xs - ball_cx), 96))
            limb_span = max(165.0, math.hypot(0.55 * limb_dx, max(120.0, limb_h)))
        else:
            limb_span = max(175.0, float(y_max - ball_cy))

        fys, fxs = np.where(fg > 0)
        pad_s = min(
            1.0,
            476.0 / max(100.0, float(fxs.max() - fxs.min() + 1)),
            476.0 / max(100.0, float(fys.max() - fys.min() + 1)),
        )
        mid_x = 0.5 * float(fxs.min() + fxs.max())
        mid_y = 0.5 * float(fys.min() + fys.max())
        tx = 256.0 - mid_x * pad_s
        ty = 256.0 - mid_y * pad_s
        warped = warp_rgba_to_512(rgba, pad_s, pad_s, tx, ty)

        piv_off_x = (0.26 * r_ball) if layer == "arm_front" else (-0.08 * r_ball)
        piv_x = round((ball_cx + piv_off_x) * pad_s + tx, 1)
        piv_y = round((ball_cy + 0.04 * r_ball) * pad_s + ty, 1)

        results.append((warped, piv_x, piv_y, r_ball * pad_s, limb_span * pad_s))
        ball_radii.append(r_ball * pad_s)
        limb_spans.append(limb_span * pad_s)

    scales = []
    for rb, ls in zip(ball_radii, limb_spans):
        s_ball = TARGET_STAGE_ARM_BALL_R / max(24.0, rb)
        s_limb = 112.0 / max(155.0, ls)
        scales.append(0.50 * s_ball + 0.50 * s_limb)

    front_scale = float(np.clip(0.62 * scales[1] + 0.38 * scales[0], 0.34, 0.52))
    ratio_raw = scales[0] / max(0.1, scales[1])
    back_scale = float(np.clip(front_scale * 0.94 * np.clip(ratio_raw, 0.86, 1.14), 0.32, 0.50))

    w_back, bx, by, _, _ = results[0]
    w_front, fx, fy, _, _ = results[1]
    return (
        w_back,
        {"shoulderSocketX": bx, "shoulderSocketY": by, "stageScale": round(back_scale, 4)},
        w_front,
        {"shoulderSocketX": fx, "shoulderSocketY": fy, "stageScale": round(front_scale, 4)},
    )


def process_lower_body_layer(
    raw_rgba: np.ndarray, orig_rgb: np.ndarray, bg_med: np.ndarray, locomotion: str
) -> Tuple[np.ndarray, Dict[str, Any]]:
    rgba = heal_pinholes_and_punch_ink_enclosed_bg(raw_rgba, orig_rgb, bg_med)
    rgba = clean_disconnected_islands(rgba, keep_near_px=26, min_sub_area=120)

    fg = (rgba[:, :, 3] > 80).astype(np.uint8)
    ys, xs = np.where(fg > 0)
    if len(ys) == 0:
        return rgba, {}

    full_w = float(xs.max() - xs.min() + 1)
    full_h = float(ys.max() - ys.min() + 1)
    pad_s = min(1.0, 476.0 / max(120.0, full_w), 476.0 / max(120.0, full_h))
    mid_x = 0.5 * float(xs.min() + xs.max())
    mid_y = 0.5 * float(ys.min() + ys.max())
    tx = 256.0 - mid_x * pad_s
    ty = 256.0 - mid_y * pad_s
    warped = warp_rgba_to_512(rgba, pad_s, pad_s, tx, ty)

    alpha = (warped[:, :, 3] > 110).astype(np.uint8)
    probe_x = 308 if locomotion == "quadruped_centaur_34" else 256
    alt_probes = [probe_x, probe_x - 20, probe_x + 20, 256, 282, 328, 232]

    y_rim = None
    rim_xl, rim_xr = 190.0, 322.0
    for y in range(12, 310):
        row = alpha[y]
        if row.sum() < 48:
            continue
        padded = np.concatenate([[0], row, [0]])
        starts = np.where((padded[1:] == 1) & (padded[:-1] == 0))[0]
        ends = np.where((padded[1:] == 0) & (padded[:-1] == 1))[0] - 1
        for s, e in zip(starts, ends):
            w = e - s + 1
            if 58 <= w <= 248 and any(s + 6 <= px <= e - 6 for px in alt_probes):
                sub = alpha[min(511, y + 12)]
                if sub[s : e + 1].sum() >= 46:
                    y_rim = y
                    y_m = min(511, y + 13)
                    seg_m = contiguous_segment_containing_x(alpha[y_m] > 0, 0.5 * (s + e))
                    if seg_m and 58 <= (seg_m[1] - seg_m[0] + 1) <= 252:
                        rim_xl, rim_xr = float(seg_m[0]), float(seg_m[1])
                    else:
                        rim_xl, rim_xr = float(s), float(e)
                    break
        if y_rim is not None:
            break

    if y_rim is None:
        wys, _ = np.where(alpha > 0)
        y_rim = int(wys.min()) if len(wys) > 0 else 80

    cup_w = float(np.clip(rim_xr - rim_xl + 1.0, 82.0, 244.0))
    hip_x = 0.5 * (rim_xl + rim_xr)

    wr = warped[:, :, 0].astype(np.float32)
    wg = warped[:, :, 1].astype(np.float32)
    wb = warped[:, :, 2].astype(np.float32)
    wluma = 0.299 * wr + 0.587 * wg + 0.114 * wb
    wchroma = np.maximum(np.maximum(np.abs(wr - wg), np.abs(wg - wb)), np.abs(wr - wb))

    bx0 = max(0, int(hip_x - 0.42 * cup_w))
    bx1 = min(512, int(hip_x + 0.42 * cup_w) + 1)
    by0 = max(0, int(y_rim))
    by1 = min(512, int(y_rim + min(92.0, 0.65 * cup_w)))
    bowl_dark = (
        (alpha[by0:by1, bx0:bx1] > 0)
        & (wluma[by0:by1, bx0:bx1] < 62.0)
        & (wchroma[by0:by1, bx0:bx1] < 44.0)
    )
    dys, _ = np.where(bowl_dark)
    if len(dys) >= 25:
        bowl_bot_y = float(by0 + np.percentile(dys, 96))
    else:
        bowl_bot_y = float(y_rim) + 0.28 * cup_w

    hip_y = max(float(y_rim) + min(46.0, max(24.0, 0.24 * cup_w)), bowl_bot_y - 14.0)
    hip_y = min(hip_y, float(y_rim) + 56.0)
    mass_mult, collar_taper, is_hover = LOCOMOTION_PARAMS[locomotion]

    if locomotion == "biped_34":
        wys_all, _ = np.where(alpha > 0)
        leg_h512 = float(wys_all.max()) - hip_y if len(wys_all) > 0 else 340.0
        raw_leg_stage_scale = (BASE_STAGE_WAIST_W / cup_w) * mass_mult
        proj_leg_stage_h = leg_h512 * raw_leg_stage_scale
        if proj_leg_stage_h < 142.0:
            cup_w = cup_w * (proj_leg_stage_h / 142.0)
        elif proj_leg_stage_h > 176.0:
            cup_w = cup_w * (proj_leg_stage_h / 176.0)

    return warped, {
        "locomotion": locomotion,
        "rimTopY": round(float(y_rim), 1),
        "bowlBottomY": round(bowl_bot_y, 1),
        "hipSocketX": round(hip_x, 1),
        "hipSocketY": round(hip_y, 1),
        "cupOuterWidth": round(cup_w, 1),
        "massMultiplier": mass_mult,
        "collarTaper": collar_taper,
        "isHovering": is_hover,
    }


def slice_and_rig_5layer_34_kit(
    sheet_path: str,
    race_slug: str,
    archetype_id: str,
    out_dir: str,
    session,
    head_mode: str = "standard",
    locomotion: str = "biped_34",
) -> Tuple[Dict[str, str], Dict[str, Any]]:
    im = Image.open(sheet_path).convert("RGB")
    if im.size != (1536, 1024):
        im = im.resize((1536, 1024), Image.LANCZOS)
    arr = np.array(im)

    empty_cell = arr[540:990, 1060:1500].reshape(-1, 3)
    border = np.concatenate(
        [arr[10:500, 10], arr[10:500, 1525], empty_cell[::16]],
        axis=0,
    )
    bg_med = np.median(border, axis=0).astype(np.float32)
    bg_u8 = np.clip(np.round(bg_med), 0, 255).astype(np.uint8)

    orig_cells = {
        "head": arr[:512, :512].copy(),
        "torso": arr[:512, 512:1024].copy(),
        "arm_back": arr[:512, 1024:1536].copy(),
        "arm_front": arr[512:1024, :512].copy(),
        "lower_body": arr[512:1024, 512:1024].copy(),
    }

    raw_layers: Dict[str, np.ndarray] = {}
    os.makedirs(RAW_CACHE_DIR, exist_ok=True)
    for layer, cell_rgb in orig_cells.items():
        cache_p = os.path.join(RAW_CACHE_DIR, f"raw_{race_slug}_{layer}_{archetype_id}.png")
        if os.path.exists(cache_p):
            raw_layers[layer] = np.array(Image.open(cache_p).convert("RGBA"))
        else:
            if session is None:
                session = new_session("isnet-general-use")
            c_in = cell_rgb.copy()
            c_in[:2, :] = bg_u8
            c_in[-2:, :] = bg_u8
            c_in[:, :2] = bg_u8
            c_in[:, -2:] = bg_u8
            cut = extract_clean_alpha_from_studio_gray(c_in, bg_med, session)
            Image.fromarray(cut, mode="RGBA").save(cache_p, format="PNG", compress_level=1)
            raw_layers[layer] = cut

    w_head, head_cfg = process_head_layer(
        raw_layers["head"], orig_cells["head"], bg_med, archetype_id, head_mode
    )
    w_torso, torso_cfg = process_torso_layer(
        raw_layers["torso"], orig_cells["torso"], bg_med
    )
    w_ab, ab_cfg, w_af, af_cfg = process_arm_pair(
        raw_layers["arm_back"],
        orig_cells["arm_back"],
        raw_layers["arm_front"],
        orig_cells["arm_front"],
        bg_med,
    )
    w_lb, lb_cfg = process_lower_body_layer(
        raw_layers["lower_body"], orig_cells["lower_body"], bg_med, locomotion
    )

    os.makedirs(out_dir, exist_ok=True)
    saved: Dict[str, str] = {}
    for layer, out_arr in [
        ("head", w_head),
        ("torso", w_torso),
        ("arm_back", w_ab),
        ("arm_front", w_af),
        ("lower_body", w_lb),
    ]:
        out_p = os.path.join(out_dir, f"part_{race_slug}_{layer}_{archetype_id}.png")
        save_slim_rgba_png(out_arr, out_p)
        saved[layer] = out_p

    socket_entry: Dict[str, Any] = {
        "raceSlug": race_slug,
        "locomotion": locomotion,
        "head": head_cfg,
        "torso": torso_cfg,
        "arm_back": ab_cfg,
        "arm_front": af_cfg,
        "lower_body": lb_cfg,
    }
    return saved, socket_entry


# ============================================================================
# ACTIVE ASHFALL 5-LAYER 3/4-RIGHT REGISTRY — ALL 10 FACTIONS (80/80 KITS)
# ============================================================================
ASHFALL_5LAYER_34_KITS: List[Tuple[str, str, str, str, str]] = [
    # --- 1. Natürlich (8/8) ---
    ("natuerlich", "fuchs", "kit34_natuerlich_fuchs_", "standard", "biped_34"),
    ("natuerlich", "zebra", "kit34_natuerlich_zebra_", "standard", "quadruped_centaur_34"),
    ("natuerlich", "giraffe", "kit34_natuerlich_giraffe_", "standard", "quadruped_centaur_34"),
    ("natuerlich", "schlange", "kit34_natuerlich_schlange_", "standard", "serpentine_naga_34"),
    ("natuerlich", "nashorn", "kit34_natuerlich_nashorn_", "standard", "biped_34"),
    ("natuerlich", "gorilla", "kit34_natuerlich_gorilla_", "standard", "biped_34"),
    ("natuerlich", "loewe", "kit34_natuerlich_loewe_", "standard", "biped_34"),
    ("natuerlich", "elefant", "kit34_natuerlich_elefant_", "draping_front", "quadruped_centaur_34"),
    # --- 2. Pflanzlich (8/8) ---
    ("pflanzlich", "sporenpilz", "kit34_pflanzlich_sporenpilz_", "standard", "biped_34"),
    ("pflanzlich", "wuestenkaktus", "kit34_pflanzlich_wuestenkaktus_", "standard", "biped_34"),
    ("pflanzlich", "wurzeldorn", "kit34_pflanzlich_wurzeldorn_", "standard", "biped_34"),
    ("pflanzlich", "trauerweide", "kit34_pflanzlich_trauerweide_", "standard", "root_canopy_34"),
    ("pflanzlich", "lianenwuerger", "kit34_pflanzlich_lianenwuerger_", "standard", "biped_34"),
    ("pflanzlich", "blutrose", "kit34_pflanzlich_blutrose_", "standard", "biped_34"),
    ("pflanzlich", "venusfliegenfalle", "kit34_pflanzlich_venusfliegenfalle_", "standard", "root_canopy_34"),
    ("pflanzlich", "dorneneiche", "kit34_pflanzlich_dorneneiche_", "draping_front", "biped_34"),
    # --- 3. Mechanisch (8/8) ---
    ("mechanisch", "kettenpanzerlaeufer", "kit34_mechanisch_salvagebot_1798724579268.jpg", "standard", "tracked_crawler_34"),
    ("mechanisch", "schweissbrennerdrohne", "kit34_mechanisch_schweissbrennerdrohne_", "standard", "arachnid_walker_34"),
    ("mechanisch", "uhrwerkassassine", "kit34_mechanisch_uhrwerkassassine_", "standard", "biped_34"),
    ("mechanisch", "kreissaegenautomaton", "kit34_mechanisch_kreissaegenautomaton_", "standard", "biped_34"),
    ("mechanisch", "geschuetzzenturio", "kit34_mechanisch_geschuetzzenturio_", "standard", "biped_34"),
    ("mechanisch", "lichtbogenwaechter", "kit34_mechanisch_lichtbogenwaechter_", "standard", "biped_34"),
    ("mechanisch", "dampfkolbenkoloss", "kit34_mechanisch_dampfkolbenkoloss_", "standard", "biped_34"),
    ("mechanisch", "hochofengolem", "kit34_mechanisch_hochofengolem_", "standard", "biped_34"),
    # --- 4. Insekt (8/8) ---
    ("insekt", "nachtmotte", "kit34_insekt_nachtmotte_", "standard", "biped_34"),
    ("insekt", "ameisenloewe", "kit34_insekt_ameisenloewe_", "standard", "arachnid_walker_34"),
    ("insekt", "tausendfuessler", "kit34_insekt_tausendfuessler_", "standard", "serpentine_naga_34"),
    ("insekt", "hornisse", "kit34_insekt_hornisse_", "standard", "hover_rings_smoke_34"),
    ("insekt", "hirschkaefer", "kit34_insekt_hirschkaefer_", "standard", "arachnid_walker_34"),
    ("insekt", "vogelspinne", "kit34_insekt_vogelspinne_", "standard", "arachnid_walker_34"),
    ("insekt", "gottesanbeterin", "kit34_insekt_gottesanbeterin_", "standard", "arachnid_walker_34"),
    ("insekt", "skorpion", "kit34_insekt_skorpion_", "standard", "arachnid_walker_34"),
    # --- 5. Aquatisch (8/8) ---
    ("aquatisch", "muraene", "kit34_aquatisch_muraene_", "standard", "serpentine_naga_34"),
    ("aquatisch", "koenigskrabbe", "kit34_aquatisch_koenigskrabbe_", "standard", "arachnid_walker_34"),
    ("aquatisch", "panzerschildkroete", "kit34_aquatisch_panzerschildkroete_", "standard", "biped_34"),
    ("aquatisch", "hammerhai", "kit34_aquatisch_hammerhai_", "standard", "biped_34"),
    ("aquatisch", "tiefseeanglerfisch", "kit34_aquatisch_tiefseeanglerfisch_", "standard", "biped_34"),
    ("aquatisch", "krokodil", "kit34_aquatisch_krokodil_", "standard", "biped_34"),
    ("aquatisch", "riesenkrake", "kit34_aquatisch_riesenkrake_", "draping_front", "tentacle_mantle_34"),
    ("aquatisch", "weisserhai", "kit34_aquatisch_weisserhai_", "standard", "biped_34"),
    # --- 6. Drakonisch (8/8) ---
    ("drakonisch", "greifadler", "kit34_drakonisch_greifadler_", "standard", "quadruped_centaur_34"),
    ("drakonisch", "sturmkondor", "kit34_drakonisch_sturmkondor_", "standard", "biped_34"),
    ("drakonisch", "nachteule", "kit34_drakonisch_nachteule_", "standard", "biped_34"),
    ("drakonisch", "wyverndrache", "kit34_drakonisch_wyverndrache_", "standard", "biped_34"),
    ("drakonisch", "basilisk", "kit34_drakonisch_basilisk_", "standard", "serpentine_naga_34"),
    ("drakonisch", "vampirfledermaus", "kit34_drakonisch_vampirfledermaus_", "standard", "biped_34"),
    ("drakonisch", "schattenrabe", "kit34_drakonisch_schattenrabe_", "standard", "biped_34"),
    ("drakonisch", "knochengeier", "kit34_drakonisch_knochengeier_", "standard", "biped_34"),
    # --- 7. Biohacked (8/8) ---
    ("biohacked", "seuchentanktraeger", "kit34_biohacked_seuchentanktraeger_", "standard", "biped_34"),
    ("biohacked", "elektrohirnexperiment", "kit34_biohacked_elektrohirnexperiment_", "standard", "hover_rings_smoke_34"),
    ("biohacked", "vielaugenhomunkulus", "kit34_biohacked_vielaugenhomunkulus_", "standard", "biped_34"),
    ("biohacked", "aetzgiftmutant", "kit34_biohacked_aetzgiftmutant_", "standard", "tentacle_mantle_34"),
    ("biohacked", "fleischamalgam", "kit34_biohacked_fleischamalgam_", "standard", "biped_34"),
    ("biohacked", "saeurebluthybride", "kit34_biohacked_saeurebluthybride_", "standard", "biped_34"),
    ("biohacked", "knochenklingensubjekt", "kit34_biohacked_knochenklingensubjekt_", "standard", "biped_34"),
    ("biohacked", "stimmberserker", "kit34_biohacked_stimmberserker_", "standard", "biped_34"),
    # --- 8. Untot (8/8) ---
    ("untot", "vampirfuerst", "kit34_untot_vampirfuerst_", "standard", "biped_34"),
    ("untot", "gruftklingenritter", "kit34_untot_gruftklingenritter_", "standard", "biped_34"),
    ("untot", "bansheegeist", "kit34_untot_bansheegeist_", "standard", "hover_rings_smoke_34"),
    ("untot", "phylakteriumlich", "kit34_untot_phylakteriumlich_", "standard", "hover_rings_smoke_34"),
    ("untot", "mumienpriester", "kit34_untot_mumienpriester_", "standard", "biped_34"),
    ("untot", "henkerwiedergaenger", "kit34_untot_henkerwiedergaenger_", "standard", "biped_34"),
    ("untot", "knochenkoloss", "kit34_untot_knochenkoloss_", "standard", "biped_34"),
    ("untot", "seuchenghul", "kit34_untot_seuchenghul_", "standard", "biped_34"),
    # --- 9. Himmlisch (8/8) ---
    ("himmlisch", "glockenwaechter", "kit34_himmlisch_glockenwaechter_", "standard", "hover_rings_smoke_34"),
    ("himmlisch", "lichthirsch", "kit34_himmlisch_lichthirsch_", "standard", "quadruped_centaur_34"),
    ("himmlisch", "porzellaneule", "kit34_himmlisch_porzellaneule_", "standard", "biped_34"),
    ("himmlisch", "marmorkoloss", "kit34_himmlisch_marmorkoloss_", "standard", "biped_34"),
    ("himmlisch", "sonnenphoenix", "kit34_himmlisch_sonnenphoenix_", "standard", "hover_rings_smoke_34"),
    ("himmlisch", "alabastereinhorn", "kit34_himmlisch_alabastereinhorn_", "standard", "quadruped_centaur_34"),
    ("himmlisch", "ophanimseraph", "kit34_himmlisch_ophanimseraph_", "standard", "hover_rings_smoke_34"),
    ("himmlisch", "erzengelmonarch", "kit34_himmlisch_erzengelmonarch_", "standard", "biped_34"),
    # --- 10. Dämonisch (8/8) ---
    ("daemonisch", "spiegelimp", "kit34_daemonisch_spiegelimp_", "standard", "biped_34"),
    ("daemonisch", "samtspinne", "kit34_daemonisch_samtspinne_", "standard", "arachnid_walker_34"),
    ("daemonisch", "rauchthurifer", "kit34_daemonisch_rauchthurifer_", "standard", "hover_rings_smoke_34"),
    ("daemonisch", "klingenhetzer", "kit34_daemonisch_klingenhetzer_", "standard", "biped_34"),
    ("daemonisch", "schlundfuerst", "kit34_daemonisch_schlundfuerst_", "standard", "biped_34"),
    ("daemonisch", "abgrundviper", "kit34_daemonisch_abgrundviper_", "standard", "serpentine_naga_34"),
    ("daemonisch", "scharlachmarquis", "kit34_daemonisch_scharlachmarquis_", "standard", "biped_34"),
    ("daemonisch", "finsternistyrann", "kit34_daemonisch_finsternistyrann_", "standard", "biped_34"),
]


def resolve_sheet_file(prefix_or_name: str) -> str:
    direct = os.path.join(ARTIFACT_DIR, prefix_or_name)
    if os.path.exists(direct):
        return direct
    matches = sorted(glob.glob(os.path.join(ARTIFACT_DIR, f"{prefix_or_name}*.jpg")))
    assert matches, f"No artifact sheet matching {prefix_or_name} in {ARTIFACT_DIR}"
    return matches[-1]


def main() -> None:
    with open(SOCKETS_JSON_PATH, "r", encoding="utf-8") as f:
        sockets_doc = json.load(f)

    session = None
    valid_paths: Set[str] = set()
    active_map: Dict[str, Any] = {}

    for race_slug, arch_id, sheet_ref, h_mode, loco in ASHFALL_5LAYER_34_KITS:
        sheet_path = resolve_sheet_file(sheet_ref)
        print(f"[RIG v4.2] {race_slug}/{arch_id} ({loco}, head={h_mode})")
        saved, socket_entry = slice_and_rig_5layer_34_kit(
            sheet_path,
            race_slug,
            arch_id,
            OUT_PARTS,
            session,
            head_mode=h_mode,
            locomotion=loco,
        )
        active_map[arch_id] = socket_entry
        for p in saved.values():
            valid_paths.add(os.path.abspath(p))

    sockets_doc["schemaVersion"] = "ashfall-5layer-34-v4-dynamic-sockets"
    sockets_doc["stageReceivers34"]["neckCollar"] = {
        "x": int(CANONICAL_COLLAR_STAGE_X),
        "y": int(CANONICAL_COLLAR_STAGE_Y),
    }
    sockets_doc["active5LayerArchetypes"] = active_map
    with open(SOCKETS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(sockets_doc, f, indent=2, ensure_ascii=False)
        f.write("\n")

    for existing in glob.glob(os.path.join(OUT_PARTS, "*.png")):
        if os.path.abspath(existing) not in valid_paths:
            os.remove(existing)

    for old_c in glob.glob(os.path.join(OUT_CREATURES, "*.png")):
        os.remove(old_c)

    total_kb = sum(os.path.getsize(p) for p in valid_paths) // 1024
    print(
        f"\nDONE! Active Ashfall 5-Layer 3/4 v4.2 sprites: {len(valid_paths)} "
        f"({len(active_map)} archetypes, {total_kb} KB total, avg {total_kb // max(1, len(valid_paths))} KB/layer)."
    )


if __name__ == "__main__":
    main()
